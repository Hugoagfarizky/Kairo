import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import * as fsSync from 'node:fs';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

// Ensure consistent %APPDATA%\Kairo folder in both dev and packaged builds
app.setName('Kairo');

interface AppDataPayload {
  version: number;
  items: unknown[];
  settings: {
    theme: 'light' | 'dark';
    displayName: string;
  };
}

const DATA_FILENAME = 'data.json';

function getDataFilePath(): string {
  return path.join(app.getPath('userData'), DATA_FILENAME);
}

function getLegacyDataFilePath(): string {
  return path.join(app.getPath('appData'), 'RepoChecklist', DATA_FILENAME);
}

async function migrateLegacyDataIfNeeded(): Promise<void> {
  const targetPath = getDataFilePath();
  if (fsSync.existsSync(targetPath)) return;
  const legacyPath = getLegacyDataFilePath();
  if (!fsSync.existsSync(legacyPath)) return;
  try {
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.copyFile(legacyPath, targetPath);
  } catch (err) {
    console.error('Legacy data migration warning:', err);
  }
}

function getDefaultAppData(): AppDataPayload {
  return {
    version: 1,
    items: [],
    settings: {
      theme: 'light',
      displayName: 'Developer',
    },
  };
}

async function readAppData(): Promise<AppDataPayload> {
  const filePath = getDataFilePath();
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AppDataPayload>;
    if (!parsed || !Array.isArray(parsed.items)) {
      return getDefaultAppData();
    }
    return {
      version: 1,
      items: parsed.items,
      settings: {
        theme: parsed.settings?.theme === 'dark' ? 'dark' : 'light',
        displayName:
          typeof parsed.settings?.displayName === 'string' && parsed.settings.displayName.trim()
            ? parsed.settings.displayName.trim()
            : 'Developer',
      },
    };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      return getDefaultAppData();
    }
    console.error('Failed to read app data:', err);
    return getDefaultAppData();
  }
}

let lastSelfWriteAt = 0;

async function writeAppDataAtomic(data: AppDataPayload): Promise<void> {
  const filePath = getDataFilePath();
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });

  lastSelfWriteAt = Date.now();
  const tmpPath = `${filePath}.${Date.now()}.tmp`;
  const serialized = JSON.stringify(data, null, 2);
  await fs.writeFile(tmpPath, serialized, 'utf-8');
  await fs.rename(tmpPath, filePath);
  lastSelfWriteAt = Date.now();
}

let mainWindow: BrowserWindow | null = null;
let dataWatcher: fsSync.FSWatcher | null = null;

function startExternalDataWatcher(): void {
  const filePath = getDataFilePath();
  const dir = path.dirname(filePath);
  fsSync.mkdirSync(dir, { recursive: true });

  let debounceTimer: NodeJS.Timeout | null = null;
  try {
    dataWatcher = fsSync.watch(dir, (_eventType, filename) => {
      if (filename && filename.toLowerCase() !== DATA_FILENAME.toLowerCase()) return;
      if (Date.now() - lastSelfWriteAt < 450) return;

      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(async () => {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        const fresh = await readAppData();
        mainWindow.webContents.send('repo:data-changed', fresh);
      }, 160);
    });
  } catch (err) {
    console.error('Failed to watch data directory for external updates:', err);
  }
}

function createWindow(): void {
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, '..', 'build', 'icon.png')
    : path.join(__dirname, '..', 'build', 'icon.png');

  mainWindow = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 960,
    minHeight: 640,
    title: 'Kairo',
    backgroundColor: '#ECEEF0',
    autoHideMenuBar: true,
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  // Prevent arbitrary navigation inside Electron window
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers(): void {
  ipcMain.handle('repo:load', async () => {
    return readAppData();
  });

  ipcMain.handle('repo:save', async (_event, payload: AppDataPayload) => {
    try {
      await writeAppDataAtomic(payload);
      return { ok: true };
    } catch (err) {
      console.error('Failed to save data:', err);
      return { ok: false, error: err instanceof Error ? err.message : 'Gagal menyimpan data' };
    }
  });

  ipcMain.handle('repo:open-external', async (_event, rawUrl: string) => {
    if (typeof rawUrl !== 'string') return { ok: false };
    const trimmed = rawUrl.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      return { ok: false, error: 'URL harus diawali http:// atau https://' };
    }
    await shell.openExternal(trimmed);
    return { ok: true };
  });

  ipcMain.handle('repo:export-backup', async (_event, payload: AppDataPayload) => {
    const stamp = new Date().toISOString().slice(0, 10);
    const result = await dialog.showSaveDialog({
      title: 'Export Backup Kairo',
      defaultPath: `kairo-backup-${stamp}.json`,
      filters: [{ name: 'JSON Backup', extensions: ['json'] }],
    });

    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }

    await fs.writeFile(result.filePath, JSON.stringify(payload, null, 2), 'utf-8');
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle('repo:import-backup', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Import Backup Kairo',
      properties: ['openFile'],
      filters: [{ name: 'JSON Backup', extensions: ['json'] }],
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true };
    }

    try {
      const content = await fs.readFile(result.filePaths[0], 'utf-8');
      const parsed = JSON.parse(content) as unknown;
      return { canceled: false, data: parsed };
    } catch (err) {
      return {
        canceled: false,
        error: err instanceof Error ? err.message : 'File backup tidak valid',
      };
    }
  });

  ipcMain.handle('repo:get-data-path', async () => {
    return getDataFilePath();
  });
}

// Single instance lock so clicking desktop icon brings existing window forward
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  void app.whenReady().then(async () => {
    await migrateLegacyDataIfNeeded();
    registerIpcHandlers();
    createWindow();
    startExternalDataWatcher();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on('before-quit', () => {
    dataWatcher?.close();
    dataWatcher = null;
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
