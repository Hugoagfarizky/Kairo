import type { AppData } from '../types/repo';
import { createDefaultAppData, validateAndSanitizeBackup } from './repoStore';

const LOCAL_STORAGE_KEY = 'repochecklist.data.v1';

export async function loadAppData(): Promise<AppData> {
  if (window.repoApi) {
    const raw = await window.repoApi.loadData();
    return validateAndSanitizeBackup(raw) ?? createDefaultAppData();
  }
  try {
    const stored = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!stored) return createDefaultAppData();
    return validateAndSanitizeBackup(JSON.parse(stored)) ?? createDefaultAppData();
  } catch {
    return createDefaultAppData();
  }
}

export async function saveAppData(data: AppData): Promise<boolean> {
  if (window.repoApi) {
    const res = await window.repoApi.saveData(data);
    return res.ok;
  }
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export async function openExternalUrl(url: string): Promise<void> {
  if (window.repoApi) {
    await window.repoApi.openExternal(url);
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function exportBackupData(
  data: AppData
): Promise<{ canceled: boolean; filePath?: string }> {
  if (window.repoApi) {
    return window.repoApi.exportBackup(data);
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kairo-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  return { canceled: false, filePath: a.download };
}

export async function importBackupData(): Promise<{
  canceled: boolean;
  data?: AppData;
  error?: string;
}> {
  if (window.repoApi) {
    const res = await window.repoApi.importBackup();
    if (res.canceled) return { canceled: true };
    if (res.error) return { canceled: false, error: res.error };
    const sanitized = validateAndSanitizeBackup(res.data);
    if (!sanitized) {
      return { canceled: false, error: 'Format file backup tidak valid.' };
    }
    return { canceled: false, data: sanitized };
  }
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve({ canceled: true });
        return;
      }
      try {
        const text = await file.text();
        const sanitized = validateAndSanitizeBackup(JSON.parse(text));
        if (!sanitized) {
          resolve({ canceled: false, error: 'Format file backup tidak valid.' });
          return;
        }
        resolve({ canceled: false, data: sanitized });
      } catch {
        resolve({ canceled: false, error: 'File JSON tidak dapat dibaca.' });
      }
    };
    input.oncancel = () => resolve({ canceled: true });
    input.click();
  });
}

export async function getStoragePath(): Promise<string> {
  if (window.repoApi) {
    return window.repoApi.getDataPath();
  }
  return 'Browser localStorage';
}

export function subscribeExternalDataChanges(callback: (data: AppData) => void): () => void {
  if (!window.repoApi?.onDataChanged) {
    return () => {};
  }
  return window.repoApi.onDataChanged((raw) => {
    const sanitized = validateAndSanitizeBackup(raw);
    if (sanitized) {
      callback(sanitized);
    }
  });
}
