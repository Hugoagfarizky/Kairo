import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import type { AppData } from '../types/repo';
import { createDefaultAppData, validateAndSanitizeBackup } from './repoStore';

const LOCAL_STORAGE_KEY = 'repochecklist.data.v1';

export async function loadAppData(): Promise<AppData> {
  if (isTauri()) {
    const raw = await invoke<unknown>('load_data');
    return validateAndSanitizeBackup(raw) ?? createDefaultAppData();
  }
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
  if (isTauri()) {
    const res = await invoke<{ ok: boolean }>('save_data', { data });
    return Boolean(res?.ok);
  }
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
  if (isTauri()) {
    await invoke('open_external', { url });
    return;
  }
  if (window.repoApi) {
    await window.repoApi.openExternal(url);
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function exportBackupData(
  data: AppData
): Promise<{ canceled: boolean; filePath?: string }> {
  if (isTauri()) {
    return invoke<{ canceled: boolean; filePath?: string }>('export_backup', { data });
  }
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
  if (isTauri()) {
    const res = await invoke<{ canceled: boolean; data?: unknown; error?: string }>(
      'import_backup'
    );
    if (res.canceled) return { canceled: true };
    if (res.error) return { canceled: false, error: res.error };
    const sanitized = validateAndSanitizeBackup(res.data);
    if (!sanitized) {
      return { canceled: false, error: 'Format file backup tidak valid.' };
    }
    return { canceled: false, data: sanitized };
  }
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
  if (isTauri()) {
    return invoke<string>('get_data_path');
  }
  if (window.repoApi) {
    return window.repoApi.getDataPath();
  }
  return 'Browser localStorage';
}

export function subscribeExternalDataChanges(callback: (data: AppData) => void): () => void {
  if (isTauri()) {
    let disposed = false;
    let unlistenFn: (() => void) | null = null;
    void listen<unknown>('kairo:data-changed', (event) => {
      if (disposed) return;
      const sanitized = validateAndSanitizeBackup(event.payload);
      if (sanitized) {
        callback(sanitized);
      }
    }).then((unlisten) => {
      if (disposed) {
        unlisten();
      } else {
        unlistenFn = unlisten;
      }
    });
    return () => {
      disposed = true;
      unlistenFn?.();
    };
  }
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
