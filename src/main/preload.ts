import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  getWorkspace: () => ipcRenderer.invoke('get-workspace'),
  saveWorkspace: (workspace: any) => ipcRenderer.invoke('save-workspace', workspace),
  restoreBackup: () => ipcRenderer.invoke('restore-backup'),
  setDesktopMode: (mode: 'background' | 'workerw' | 'floating') =>
    ipcRenderer.invoke('set-desktop-mode', mode),
  attachWorkerW: () => ipcRenderer.invoke('attach-workerw'),
  detachWorkerW: () => ipcRenderer.invoke('detach-workerw'),
  getSystemApps: () => ipcRenderer.invoke('get-system-apps'),
  getAppIcon: (targetPath: string) => ipcRenderer.invoke('get-app-icon', targetPath),
  listUserDirectory: (dirPath?: string) => ipcRenderer.invoke('list-user-directory', dirPath),
  getRunningWindows: () => ipcRenderer.invoke('get-running-windows'),
  getSystemMedia: () => ipcRenderer.invoke('get-system-media'),
  sendMediaCommand: (action: 'TOGGLE' | 'NEXT' | 'PREV') =>
    ipcRenderer.invoke('send-media-command', action),
  selectMediaSource: (rawSource: string) => ipcRenderer.invoke('select-media-source', rawSource),
  getQuickSystemStatus: (refresh?: boolean) => ipcRenderer.invoke('get-quick-system-status', refresh),
  setSystemVolume: (percent: number) => ipcRenderer.invoke('set-system-volume', percent),
  toggleSystemMute: () => ipcRenderer.invoke('toggle-system-mute'),
  setSystemBrightness: (percent: number) => ipcRenderer.invoke('set-system-brightness', percent),
  setTaskbarPopupOpen: (open: boolean, popupHeight?: number) =>
    ipcRenderer.send('set-taskbar-popup-open', open, popupHeight),
  requestOpenStudio: () => ipcRenderer.send('request-open-studio'),
  requestAddNote: () => ipcRenderer.send('request-add-note'),
  getWindowPreview: (hwnd: number, title: string) =>
    ipcRenderer.invoke('get-window-preview', hwnd, title),
  launchSystemTarget: (targetPath: string) => ipcRenderer.invoke('launch-system-target', targetPath),
  focusRunningWindow: (hwnd: number) => ipcRenderer.invoke('focus-running-window', hwnd),
  minimizeRunningWindow: (hwnd: number) => ipcRenderer.invoke('minimize-running-window', hwnd),
  maximizeRunningWindow: (hwnd: number) => ipcRenderer.invoke('maximize-running-window', hwnd),
  closeRunningWindow: (hwnd: number) => ipcRenderer.invoke('close-running-window', hwnd),
  minimizeAllWindows: () => ipcRenderer.invoke('minimize-all-windows'),
  restoreWindows: (hwnds: number[]) => ipcRenderer.invoke('restore-windows', hwnds),
  setOpenAtLogin: (enabled: boolean) => ipcRenderer.invoke('set-open-at-login', enabled),
  setIgnoreMouseEvents: (ignore: boolean, forward = true) =>
    ipcRenderer.send('set-ignore-mouse-events', ignore, forward),
  getDiagnostics: () => ipcRenderer.invoke('get-diagnostics'),
  getDisplayInfo: () => ipcRenderer.invoke('get-display-info'),
  clearCaches: () => ipcRenderer.invoke('clear-caches'),
  checkUpdates: () => ipcRenderer.invoke('check-updates'),
  notifySystem: (title: string, body: string) => ipcRenderer.invoke('notify-system', title, body),
  exportNotes: (format: 'markdown' | 'txt' | 'json') => ipcRenderer.invoke('export-notes', format),
  openFileDialog: (kind?: 'media' | 'font' | 'audio') => ipcRenderer.invoke('open-file-dialog', kind),
  loadCustomFontFile: () => ipcRenderer.invoke('load-custom-font-file'),
  captureLockScreenPreview: () => ipcRenderer.invoke('capture-lock-screen'),
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  toggleMaximize: () => ipcRenderer.send('window-toggle-maximize'),
  closeApp: () => ipcRenderer.send('app-close'),
  onOpenStudio: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('open-studio', handler);
    return () => ipcRenderer.removeListener('open-studio', handler);
  },
  onWallpaperPaused: (callback: (paused: boolean) => void) => {
    const handler = (_event: any, paused: boolean) => callback(paused);
    ipcRenderer.on('wallpaper-paused', handler);
    return () => ipcRenderer.removeListener('wallpaper-paused', handler);
  },
  onThemeChanged: (callback: (isDark: boolean) => void) => {
    const handler = (_event: any, isDark: boolean) => callback(isDark);
    ipcRenderer.on('os-theme-changed', handler);
    return () => ipcRenderer.removeListener('os-theme-changed', handler);
  },
  onPowerChanged: (callback: (onBattery: boolean) => void) => {
    const handler = (_event: any, onBattery: boolean) => callback(onBattery);
    ipcRenderer.on('power-status-changed', handler);
    return () => ipcRenderer.removeListener('power-status-changed', handler);
  },
  onDisplayInfoChanged: (callback: (info: any) => void) => {
    const handler = (_event: any, info: any) => callback(info);
    ipcRenderer.on('display-info-changed', handler);
    return () => ipcRenderer.removeListener('display-info-changed', handler);
  },
  onWindowFocusChanged: (callback: (focused: boolean) => void) => {
    const handler = (_event: any, focused: boolean) => callback(focused);
    ipcRenderer.on('window-focus-changed', handler);
    return () => ipcRenderer.removeListener('window-focus-changed', handler);
  },
  onWorkspaceUpdated: (callback: (ws: any) => void) => {
    const handler = (_event: any, ws: any) => callback(ws);
    ipcRenderer.on('workspace-updated', handler);
    return () => ipcRenderer.removeListener('workspace-updated', handler);
  },
  onTriggerAddNote: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('trigger-add-note', handler);
    return () => ipcRenderer.removeListener('trigger-add-note', handler);
  }
});
