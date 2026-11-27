import type { AppData } from './repo';

export interface RepoElectronApi {
  loadData: () => Promise<AppData>;
  saveData: (data: AppData) => Promise<{ ok: boolean; error?: string }>;
  openExternal: (url: string) => Promise<{ ok: boolean; error?: string }>;
  exportBackup: (data: AppData) => Promise<{ canceled: boolean; filePath?: string }>;
  importBackup: () => Promise<{ canceled: boolean; data?: unknown; error?: string }>;
  getDataPath: () => Promise<string>;
  onDataChanged?: (callback: (data: AppData) => void) => () => void;
}

declare global {
  interface Window {
    repoApi?: RepoElectronApi;
  }
}

export {};
