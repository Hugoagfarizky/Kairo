import { contextBridge, ipcRenderer } from 'electron';

const repoApi = {
  loadData: () => ipcRenderer.invoke('repo:load'),
  saveData: (data: unknown) => ipcRenderer.invoke('repo:save', data),
  openExternal: (url: string) => ipcRenderer.invoke('repo:open-external', url),
  exportBackup: (data: unknown) => ipcRenderer.invoke('repo:export-backup', data),
  importBackup: () => ipcRenderer.invoke('repo:import-backup'),
  getDataPath: () => ipcRenderer.invoke('repo:get-data-path'),
  onDataChanged: (callback: (data: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: unknown) => {
      callback(payload);
    };
    ipcRenderer.on('repo:data-changed', listener);
    return () => {
      ipcRenderer.removeListener('repo:data-changed', listener);
    };
  },
};

contextBridge.exposeInMainWorld('repoApi', repoApi);
