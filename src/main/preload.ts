import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  getWorkspace: () => ipcRenderer.invoke('get-workspace'),
  saveWorkspace: (workspace: any) => ipcRenderer.invoke('save-workspace', workspace),
  setDesktopMode: (mode: 'background' | 'workerw' | 'floating') =>
    ipcRenderer.invoke('set-desktop-mode', mode),
  attachWorkerW: () => ipcRenderer.invoke('attach-workerw'),
  detachWorkerW: () => ipcRenderer.invoke('detach-workerw'),
  getSystemApps: () => ipcRenderer.invoke('get-system-apps'),
  getRunningWindows: () => ipcRenderer.invoke('get-running-windows'),
  launchSystemTarget: (targetPath: string) => ipcRenderer.invoke('launch-system-target', targetPath),
  focusRunningWindow: (hwnd: number) => ipcRenderer.invoke('focus-running-window', hwnd),
  exportNotes: (format: 'markdown' | 'txt' | 'json') => ipcRenderer.invoke('export-notes', format),
  openFileDialog: (kind?: 'media' | 'font' | 'audio') => ipcRenderer.invoke('open-file-dialog', kind),
  loadCustomFontFile: () => ipcRenderer.invoke('load-custom-font-file'),
  captureLockScreenPreview: () => ipcRenderer.invoke('capture-lock-screen'),
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  toggleMaximize: () => ipcRenderer.send('window-toggle-maximize'),
  closeApp: () => ipcRenderer.send('app-close')
});
