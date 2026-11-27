import * as crypto from 'node:crypto';
import * as fsSync from 'node:fs';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';

export type ItemKind = 'project' | 'plan';
export type ProjectStatus = 'unfinished' | 'completed';

export interface ChecklistItem {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface RepoEntry {
  id: string;
  kind: ItemKind;
  name: string;
  repoUrl?: string;
  description: string;
  status: ProjectStatus;
  pinned?: boolean;
  checklist: ChecklistItem[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface AppData {
  version: 1;
  items: RepoEntry[];
  settings: {
    theme: 'light' | 'dark';
    displayName: string;
  };
}

function resolveAppDir(appName: string): string {
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    return path.join(appData, appName);
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', appName);
  }
  const xdg = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  return path.join(xdg, appName);
}

export function resolveDataFilePath(): string {
  if (process.env.KAIRO_DATA_PATH) {
    return path.resolve(process.env.KAIRO_DATA_PATH);
  }
  if (process.env.REPOCHECKLIST_DATA_PATH) {
    return path.resolve(process.env.REPOCHECKLIST_DATA_PATH);
  }
  const primary = path.join(resolveAppDir('Kairo'), 'data.json');
  if (!fsSync.existsSync(primary)) {
    const legacy = path.join(resolveAppDir('RepoChecklist'), 'data.json');
    if (fsSync.existsSync(legacy)) {
      try {
        fsSync.mkdirSync(path.dirname(primary), { recursive: true });
        fsSync.copyFileSync(legacy, primary);
      } catch {
        return legacy;
      }
    }
  }
  return primary;
}

export function createDefaultData(): AppData {
  return {
    version: 1,
    items: [],
    settings: {
      theme: 'light',
      displayName: 'Developer',
    },
  };
}

export function normalizeUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(www\.)?github\.com\//i.test(trimmed)) return `https://${trimmed}`;
  return `https://${trimmed}`;
}

export async function readStore(filePath = resolveDataFilePath()): Promise<AppData> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!parsed || !Array.isArray(parsed.items)) {
      return createDefaultData();
    }
    return {
      version: 1,
      items: parsed.items as RepoEntry[],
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
      return createDefaultData();
    }
    throw err;
  }
}

export async function writeStoreAtomic(
  data: AppData,
  filePath = resolveDataFilePath()
): Promise<void> {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tmpPath, filePath);
}

export function findRepo(
  items: RepoEntry[],
  identifier: { id?: string; name?: string }
): { repo?: RepoEntry; error?: string } {
  if (identifier.id) {
    const exact = items.find((i) => i.id === identifier.id);
    if (exact) return { repo: exact };
    return { error: `Repo dengan id "${identifier.id}" tidak ditemukan.` };
  }
  if (identifier.name) {
    const q = identifier.name.trim().toLowerCase();
    const exactName = items.find((i) => i.name.toLowerCase() === q);
    if (exactName) return { repo: exactName };
    const partialMatches = items.filter((i) => i.name.toLowerCase().includes(q));
    if (partialMatches.length === 1) return { repo: partialMatches[0] };
    if (partialMatches.length > 1) {
      return {
        error: `Nama "${identifier.name}" cocok dengan lebih dari satu repo: ${partialMatches
          .map((m) => `${m.name} (${m.id})`)
          .join(', ')}. Gunakan nama lebih spesifik atau id.`,
      };
    }
    return { error: `Repo dengan nama "${identifier.name}" tidak ditemukan.` };
  }
  return { error: 'Harap berikan id atau name repo.' };
}

export function findChecklistItem(
  repo: RepoEntry,
  identifier: { itemId?: string; itemTitle?: string }
): { item?: ChecklistItem; error?: string } {
  if (identifier.itemId) {
    const exact = repo.checklist.find((c) => c.id === identifier.itemId);
    if (exact) return { item: exact };
    return { error: `Sub-task dengan id "${identifier.itemId}" tidak ditemukan di "${repo.name}".` };
  }
  if (identifier.itemTitle) {
    const q = identifier.itemTitle.trim().toLowerCase();
    const exact = repo.checklist.find((c) => c.title.toLowerCase() === q);
    if (exact) return { item: exact };
    const partial = repo.checklist.filter((c) => c.title.toLowerCase().includes(q));
    if (partial.length === 1) return { item: partial[0] };
    if (partial.length > 1) {
      return {
        error: `Sub-task "${identifier.itemTitle}" cocok dengan beberapa item: ${partial
          .map((c) => `${c.title} (${c.id})`)
          .join(', ')}.`,
      };
    }
    return { error: `Sub-task "${identifier.itemTitle}" tidak ditemukan di "${repo.name}".` };
  }
  return { error: 'Harap berikan itemId atau itemTitle.' };
}

export function summarizeRepo(repo: RepoEntry) {
  const total = repo.checklist.length;
  const completed = repo.checklist.filter((c) => c.completed).length;
  const percent =
    total === 0
      ? repo.kind === 'project' && repo.status === 'completed'
        ? 100
        : 0
      : Math.round((completed / total) * 100);
  return {
    id: repo.id,
    kind: repo.kind,
    name: repo.name,
    status: repo.kind === 'plan' ? 'plan' : repo.status,
    pinned: Boolean(repo.pinned),
    repoUrl: repo.repoUrl ?? null,
    description: repo.description,
    checklistProgress: `${completed}/${total} (${percent}%)`,
    remainingTasks: repo.checklist.filter((c) => !c.completed).map((c) => c.title),
    updatedAt: repo.updatedAt,
  };
}

export function createEntryRecord(params: {
  kind: ItemKind;
  name: string;
  repoUrl?: string;
  description?: string;
  status?: ProjectStatus;
  checklist?: string[];
}): RepoEntry {
  const now = new Date().toISOString();
  const status: ProjectStatus = params.kind === 'plan' ? 'unfinished' : params.status ?? 'unfinished';
  const checklist: ChecklistItem[] = (params.checklist ?? [])
    .map((t) => t.trim())
    .filter(Boolean)
    .map((title) => ({
      id: crypto.randomUUID(),
      title,
      completed: false,
      createdAt: now,
    }));

  return {
    id: crypto.randomUUID(),
    kind: params.kind,
    name: params.name.trim(),
    repoUrl: normalizeUrl(params.repoUrl),
    description: (params.description ?? '').trim(),
    status,
    pinned: false,
    checklist,
    createdAt: now,
    updatedAt: now,
    completedAt: status === 'completed' ? now : undefined,
  };
}
