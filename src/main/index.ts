import {
  app,
  BrowserWindow,
  ipcMain,
  Tray,
  Menu,
  dialog,
  screen,
  nativeImage,
  nativeTheme,
  powerMonitor,
  Notification,
  protocol,
  session,
  net,
  desktopCapturer
} from 'electron';
import path from 'path';
import fs from 'fs';
import zlib from 'zlib';
import { pathToFileURL } from 'url';
import { StorageEngine, PersistedWorkspace } from './storage';
import { writeLog, readRecentLogs, getWindowsBuildInfo, getLogFilePath } from './logger';
import {
  attachToDesktopWorkerW,
  detachFromDesktopWorkerW,
  sendToDesktopBottom,
  bringWindowNormal,
  setToolWindowStyle,
  listRunningWindows,
  focusRunningWindow,
  minimizeRunningWindow,
  maximizeOrRestoreWindow,
  closeRunningWindow,
  minimizeAllWindows,
  isForegroundFullscreen,
  setWindowsTaskbarVisible
} from './win32-workerw';
import {
  getSystemAppsCached,
  launchSystemTarget,
  resolveAppIcon,
  clearSystemCaches,
  listUserDirectory
} from './system-integration';
import {
  getSystemMediaState,
  sendSystemMediaCommand,
  selectSystemMediaSource,
  shutdownMediaMonitor
} from './media-control';
import {
  getQuickSystemStatus,
  setSystemVolume,
  toggleSystemMute,
  setSystemBrightness,
  shutdownQuickControls
} from './system-quick-controls';

// Register safe custom protocol for local video/audio files while keeping webSecurity: true
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'deskmedia',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
  }
]);

const ALLOWED_MEDIA_EXTS = new Set(['.mp4', '.webm', '.ogg', '.gif', '.mp3', '.wav', '.flac', '.m4a']);
const VALID_DESKTOP_MODES = new Set(['background', 'workerw', 'floating']);
const VALID_EXPORT_FORMATS = new Set(['markdown', 'txt', 'json']);

let mainWindow: BrowserWindow | null = null;
let taskbarWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
const storage = new StorageEngine();
let currentDesktopMode: 'background' | 'workerw' | 'floating' = 'background';
let wasAttachedToWorkerW = false;
let didHideWindowsTaskbar = false;
let taskbarPopupExpanded = false;
let taskbarPopupHeight = 620;
let lastFullscreenPaused = false;
let isSystemSuspendedOrLocked = false;
let fullscreenMonitorTimer: NodeJS.Timeout | null = null;

function restoreWindowsTaskbarOnExit() {
  if (didHideWindowsTaskbar) {
    setWindowsTaskbarVisible(true);
    didHideWindowsTaskbar = false;
  }
}

process.on('SIGINT', () => {
  restoreWindowsTaskbarOnExit();
  app.quit();
});

process.on('SIGTERM', () => {
  restoreWindowsTaskbarOnExit();
  app.quit();
});

// Global process-level reliability guards (Principle 6: Handle failures without crashing)
process.on('uncaughtException', err => {
  writeLog('ERROR', 'Process', 'Uncaught exception in main process', err);
});

process.on('unhandledRejection', reason => {
  writeLog('ERROR', 'Process', 'Unhandled promise rejection in main process', reason);
});

function createAppIcon() {
  const iconPath = path.join(__dirname, '../../resources/icon.png');
  if (fs.existsSync(iconPath)) {
    return nativeImage.createFromPath(iconPath);
  }
  const width = 32;
  const height = 32;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < width; x++) {
      const idx = rowStart + 1 + x * 4;
      const dx = Math.abs(x - 15.5);
      const dy = Math.abs(y - 15.5);
      const inBox = dx <= 14 && dy <= 14 && (dx <= 10 || dy <= 10 || Math.hypot(dx - 10, dy - 10) <= 4);
      const diamond = dx + dy;
      if (inBox) {
        if (diamond <= 7.5) {
          raw[idx] = 250;
          raw[idx + 1] = 242;
          raw[idx + 2] = 255;
          raw[idx + 3] = 255;
        } else {
          raw[idx] = Math.round(120 + (y / height) * 55);
          raw[idx + 1] = Math.round(58 + (x / width) * 42);
          raw[idx + 2] = 218;
          raw[idx + 3] = 255;
        }
      } else {
        raw[idx + 3] = 0;
      }
    }
  }
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf: Buffer) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crcBuf]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  return nativeImage.createFromBuffer(png);
}

function showSafeNotification(title: string, body: string) {
  try {
    if (Notification.isSupported()) {
      new Notification({ title, body, silent: true }).show();
    }
  } catch (err) {
    writeLog('WARN', 'Notification', 'Failed displaying OS notification', err);
  }
}

const TASKBAR_HEIGHT = 44;
const TASKBAR_POPUP_HEIGHT = 620;

function updateTaskbarWindowBounds() {
  if (!taskbarWindow || taskbarWindow.isDestroyed()) return;
  const b = screen.getPrimaryDisplay().bounds;
  const h = taskbarPopupExpanded
    ? Math.max(TASKBAR_HEIGHT, Math.min(640, taskbarPopupHeight))
    : TASKBAR_HEIGHT;
  taskbarWindow.setBounds({
    x: b.x,
    y: b.y + b.height - h,
    width: b.width,
    height: h
  });
}

function createTaskbarWindow() {
  if (taskbarWindow && !taskbarWindow.isDestroyed()) {
    updateTaskbarWindowBounds();
    taskbarWindow.showInactive();
    return;
  }
  const b = screen.getPrimaryDisplay().bounds;
  taskbarWindow = new BrowserWindow({
    x: b.x,
    y: b.y + b.height - TASKBAR_HEIGHT,
    width: b.width,
    height: TASKBAR_HEIGHT,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
      allowRunningInsecureContent: false
    }
  });
  taskbarWindow.setAlwaysOnTop(true, 'pop-up-menu');
  taskbarWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });

  const localDistPath = path.join(__dirname, '../../dist/renderer/index.html');
  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (devServerUrl) {
    taskbarWindow.loadURL(`${devServerUrl}?view=taskbar`);
  } else if (fs.existsSync(localDistPath)) {
    taskbarWindow.loadFile(localDistPath, { query: { view: 'taskbar' } });
  } else {
    taskbarWindow.loadURL('http://localhost:5173?view=taskbar');
  }

  taskbarWindow.on('closed', () => {
    taskbarWindow = null;
  });
}

function destroyTaskbarWindow() {
  if (taskbarWindow && !taskbarWindow.isDestroyed()) {
    taskbarWindow.close();
  }
  taskbarWindow = null;
  taskbarPopupExpanded = false;
}

function syncWindowsTaskbarAndStandaloneBar() {
  const ws = storage.readWorkspace();
  const wantsStandaloneBar =
    Boolean(ws.settings.hideWindowsTaskbar) &&
    ws.settings.taskbarMode !== 'hidden' &&
    ws.widgets.taskbar?.visible !== false;

  if (wantsStandaloneBar) {
    if (!didHideWindowsTaskbar) {
      didHideWindowsTaskbar = setWindowsTaskbarVisible(false);
    }
    createTaskbarWindow();
  } else {
    destroyTaskbarWindow();
    if (didHideWindowsTaskbar) {
      setWindowsTaskbarVisible(true);
      didHideWindowsTaskbar = false;
    }
  }
}

function applyDesktopMode(mode: 'background' | 'workerw' | 'floating') {
  currentDesktopMode = mode;
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const handle = mainWindow.getNativeWindowHandle();
  const primaryDisplay = screen.getPrimaryDisplay();
  const ws = storage.readWorkspace();
  const targetRect = ws.settings.hideWindowsTaskbar ? primaryDisplay.bounds : primaryDisplay.workArea;

  if (mode === 'workerw') {
    mainWindow.setBounds(primaryDisplay.bounds);
    mainWindow.setSkipTaskbar(false);
    setToolWindowStyle(handle, false);
    wasAttachedToWorkerW = attachToDesktopWorkerW(handle);
  } else if (mode === 'background') {
    if (wasAttachedToWorkerW) {
      detachFromDesktopWorkerW(handle);
      wasAttachedToWorkerW = false;
    }
    mainWindow.setBounds(targetRect);
    mainWindow.setSkipTaskbar(false);
    setToolWindowStyle(handle, false);
    sendToDesktopBottom(handle);
  } else {
    if (wasAttachedToWorkerW) {
      detachFromDesktopWorkerW(handle);
      wasAttachedToWorkerW = false;
    }
    mainWindow.setBounds(targetRect);
    mainWindow.setSkipTaskbar(false);
    setToolWindowStyle(handle, false);
    bringWindowNormal(handle);
  }
  syncWindowsTaskbarAndStandaloneBar();
}

function updatePauseState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const ws = storage.readWorkspace();
  const minimizedOrHidden = mainWindow.isMinimized() || !mainWindow.isVisible();
  const fullscreenPaused = ws.settings.pauseFullscreen
    ? isForegroundFullscreen(
        screen.getPrimaryDisplay().bounds.width,
        screen.getPrimaryDisplay().bounds.height,
        process.pid
      )
    : false;
  const shouldPause = isSystemSuspendedOrLocked || minimizedOrHidden || fullscreenPaused;
  if (shouldPause !== lastFullscreenPaused) {
    lastFullscreenPaused = shouldPause;
    mainWindow.webContents.send('wallpaper-paused', shouldPause);
  }
  if (taskbarWindow && !taskbarWindow.isDestroyed()) {
    if (fullscreenPaused && taskbarWindow.isVisible()) {
      taskbarWindow.hide();
    } else if (!fullscreenPaused && !taskbarWindow.isVisible()) {
      taskbarWindow.showInactive();
    }
  }
}

function createWindow() {
  const workspace = storage.readWorkspace();
  const savedMode = workspace.settings.desktopMode;
  currentDesktopMode =
    savedMode === 'workerw' || savedMode === 'floating' ? savedMode : 'background';

  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height, x, y } = workspace.settings.hideWindowsTaskbar
    ? primaryDisplay.bounds
    : primaryDisplay.workArea;
  const appIcon = createAppIcon();

  mainWindow = new BrowserWindow({
    width,
    height,
    x,
    y,
    icon: appIcon,
    show: true,
    frame: false,
    transparent: false,
    backgroundColor: '#0e0b2b',
    hasShadow: false,
    resizable: true,
    maximizable: false,
    fullscreenable: true,
    skipTaskbar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
      allowRunningInsecureContent: false
    }
  });

  mainWindow.setMenuBarVisibility(false);

  // Least-privilege navigation & popup blocking
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const isLocalFile = url.startsWith('file://');
    const isLocalDev = url.startsWith('http://localhost:5173');
    if (!isLocalFile && !isLocalDev) {
      event.preventDefault();
      writeLog('WARN', 'Security', 'Blocked unexpected navigation', url);
    }
  });

  // Crash recovery if renderer process terminates unexpectedly
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    writeLog('ERROR', 'Renderer', 'Render process gone; reloading cleanly', details);
    if (mainWindow && !mainWindow.isDestroyed()) {
      setTimeout(() => mainWindow?.reload(), 400);
    }
  });

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow) return;
    mainWindow.show();
    applyDesktopMode(currentDesktopMode);
    writeLog('INFO', 'Lifecycle', `Ready in mode: ${currentDesktopMode}`);
  });

  mainWindow.on('blur', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window-focus-changed', false);
      if (currentDesktopMode === 'background') {
        sendToDesktopBottom(mainWindow.getNativeWindowHandle());
      }
    }
  });

  mainWindow.on('focus', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window-focus-changed', true);
    }
  });

  mainWindow.on('minimize', () => updatePauseState());
  mainWindow.on('restore', () => updatePauseState());
  mainWindow.on('hide', () => updatePauseState());
  mainWindow.on('show', () => updatePauseState());

  const localDistPath = path.join(__dirname, '../../dist/renderer/index.html');
  const devServerUrl = process.env.VITE_DEV_SERVER_URL;

  if (devServerUrl) {
    mainWindow.loadURL(devServerUrl);
  } else if (fs.existsSync(localDistPath)) {
    mainWindow.loadFile(localDistPath);
  } else {
    mainWindow.loadURL('http://localhost:5173');
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray() {
  tray = new Tray(createAppIcon());
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open Widget Engine · Studio v2.0',
      click: () => {
        if (mainWindow) {
          bringWindowNormal(mainWindow.getNativeWindowHandle());
          mainWindow.webContents.send('open-studio');
        }
      }
    },
    {
      label: 'Bring Desktop Layer to Front',
      click: () => {
        if (mainWindow) {
          bringWindowNormal(mainWindow.getNativeWindowHandle());
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Mode: Background Desktop Layer (Behind Apps)',
      click: () => applyDesktopMode('background')
    },
    {
      label: 'Mode: Pin to Windows WorkerW (Behind Icons)',
      click: () => applyDesktopMode('workerw')
    },
    {
      label: 'Mode: Standard Window',
      click: () => applyDesktopMode('floating')
    },
    {
      label: 'Toggle Hide Windows Taskbar',
      click: () => {
        const ws = storage.readWorkspace();
        ws.settings.hideWindowsTaskbar = !ws.settings.hideWindowsTaskbar;
        storage.saveWorkspace(ws);
        applyDesktopMode(currentDesktopMode);
        mainWindow?.webContents.send('workspace-updated', ws);
        taskbarWindow?.webContents.send('workspace-updated', ws);
      }
    },
    { type: 'separator' },
    {
      label: 'Exit DeskCanvas',
      click: () => app.quit()
    }
  ]);
  tray.setToolTip('DeskCanvas · Live Wallpaper & Workspace Studio');
  tray.setContextMenu(contextMenu);
  tray.on('click', () => {
    if (mainWindow) {
      bringWindowNormal(mainWindow.getNativeWindowHandle());
    }
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      bringWindowNormal(mainWindow.getNativeWindowHandle());
      mainWindow.webContents.send('open-studio');
    }
  });
}

function getDisplayTaskbarInfo() {
  const primary = screen.getPrimaryDisplay();
  const b = primary.bounds;
  const w = primary.workArea;
  const topInset = Math.max(0, w.y - b.y);
  const leftInset = Math.max(0, w.x - b.x);
  const bottomInset = Math.max(0, b.y + b.height - (w.y + w.height));
  const rightInset = Math.max(0, b.x + b.width - (w.x + w.width));

  let taskbarEdge: 'bottom' | 'top' | 'left' | 'right' | 'none' = 'none';
  if (bottomInset > 0) taskbarEdge = 'bottom';
  else if (topInset > 0) taskbarEdge = 'top';
  else if (leftInset > 0) taskbarEdge = 'left';
  else if (rightInset > 0) taskbarEdge = 'right';

  return {
    taskbarEdge,
    taskbarAutoHidden: taskbarEdge === 'none',
    workArea: w,
    bounds: b
  };
}

function startSystemMonitors() {
  if (fullscreenMonitorTimer) clearInterval(fullscreenMonitorTimer);
  fullscreenMonitorTimer = setInterval(updatePauseState, 2500);

  const syncBounds = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const primary = screen.getPrimaryDisplay();
    const ws = storage.readWorkspace();
    const useFullBounds = currentDesktopMode === 'workerw' || Boolean(ws.settings.hideWindowsTaskbar);
    mainWindow.setBounds(useFullBounds ? primary.bounds : primary.workArea);
    updateTaskbarWindowBounds();
    mainWindow.webContents.send('display-info-changed', getDisplayTaskbarInfo());
    taskbarWindow?.webContents.send('display-info-changed', getDisplayTaskbarInfo());
  };
  screen.on('display-metrics-changed', syncBounds);
  screen.on('display-added', () => {
    writeLog('INFO', 'Display', 'Display added');
    syncBounds();
  });
  screen.on('display-removed', () => {
    writeLog('INFO', 'Display', 'Display removed');
    syncBounds();
  });

  nativeTheme.on('updated', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('os-theme-changed', nativeTheme.shouldUseDarkColors);
    }
  });

  powerMonitor.on('suspend', () => {
    isSystemSuspendedOrLocked = true;
    updatePauseState();
  });
  powerMonitor.on('resume', () => {
    isSystemSuspendedOrLocked = false;
    updatePauseState();
  });
  powerMonitor.on('lock-screen', () => {
    isSystemSuspendedOrLocked = true;
    updatePauseState();
  });
  powerMonitor.on('unlock-screen', () => {
    isSystemSuspendedOrLocked = false;
    updatePauseState();
  });
  powerMonitor.on('on-battery', () => {
    mainWindow?.webContents.send('power-status-changed', true);
  });
  powerMonitor.on('on-ac', () => {
    mainWindow?.webContents.send('power-status-changed', false);
  });
}

app.whenReady().then(() => {
  if (!gotSingleInstanceLock) return;

  // Register safe local media stream handler
  protocol.handle('deskmedia', request => {
    try {
      const parsed = new URL(request.url);
      const filePath = parsed.searchParams.get('file');
      if (!filePath || !path.isAbsolute(filePath)) {
        return new Response('Invalid path', { status: 400 });
      }
      const ext = path.extname(filePath).toLowerCase();
      if (!ALLOWED_MEDIA_EXTS.has(ext) || !fs.existsSync(filePath)) {
        return new Response('Unsupported or missing file', { status: 404 });
      }
      return net.fetch(pathToFileURL(filePath).toString());
    } catch {
      return new Response('Bad request', { status: 400 });
    }
  });

  createWindow();
  startSystemMonitors();
  try {
    createTray();
  } catch (e) {
    writeLog('WARN', 'Tray', 'Tray setup warning', e);
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Principle 7: Restore modified window/system states cleanly on exit
app.on('before-quit', () => {
  restoreWindowsTaskbarOnExit();
  shutdownMediaMonitor();
  shutdownQuickControls();
  destroyTaskbarWindow();
  if (fullscreenMonitorTimer) {
    clearInterval(fullscreenMonitorTimer);
    fullscreenMonitorTimer = null;
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    try {
      mainWindow.setIgnoreMouseEvents(false);
      if (wasAttachedToWorkerW) {
        detachFromDesktopWorkerW(mainWindow.getNativeWindowHandle());
        wasAttachedToWorkerW = false;
      }
    } catch {}
  }
  if (tray) {
    try {
      tray.destroy();
      tray = null;
    } catch {}
  }
  writeLog('INFO', 'Lifecycle', 'DeskCanvas exited cleanly');
});

// IPC Handlers with strict validation
ipcMain.handle('get-workspace', () => {
  return storage.readWorkspace();
});

ipcMain.handle('get-display-info', () => {
  return getDisplayTaskbarInfo();
});

ipcMain.handle('save-workspace', (event, workspace: PersistedWorkspace) => {
  if (!workspace || typeof workspace !== 'object') return false;
  const prev = storage.readWorkspace();
  const prevHide = prev.settings.hideWindowsTaskbar;
  const prevTaskbarMode = prev.settings.taskbarMode;
  const prevTaskbarVis = prev.widgets.taskbar?.visible !== false;
  const saved = storage.saveWorkspace(workspace);
  if (saved) {
    const fresh = storage.readWorkspace();
    const nextTaskbarVis = fresh.widgets.taskbar?.visible !== false;
    if (
      prevHide !== fresh.settings.hideWindowsTaskbar ||
      prevTaskbarMode !== fresh.settings.taskbarMode ||
      prevTaskbarVis !== nextTaskbarVis
    ) {
      applyDesktopMode(currentDesktopMode);
    }
    if (mainWindow && !mainWindow.isDestroyed() && event.sender !== mainWindow.webContents) {
      mainWindow.webContents.send('workspace-updated', fresh);
    }
    if (taskbarWindow && !taskbarWindow.isDestroyed() && event.sender !== taskbarWindow.webContents) {
      taskbarWindow.webContents.send('workspace-updated', fresh);
    }
  }
  return saved;
});

ipcMain.handle('restore-backup', () => {
  return storage.restoreBackup();
});

ipcMain.handle('set-desktop-mode', (_, mode: string) => {
  if (!VALID_DESKTOP_MODES.has(mode)) {
    writeLog('WARN', 'IPC', 'Rejected invalid desktop mode', mode);
    return false;
  }
  const validMode = mode as 'background' | 'workerw' | 'floating';
  applyDesktopMode(validMode);
  const ws = storage.readWorkspace();
  ws.settings.desktopMode = validMode;
  storage.saveWorkspace(ws);
  return true;
});

ipcMain.handle('attach-workerw', () => {
  applyDesktopMode('workerw');
  return true;
});

ipcMain.handle('detach-workerw', () => {
  applyDesktopMode('background');
  return true;
});

ipcMain.handle('get-system-apps', async () => {
  return await getSystemAppsCached();
});

ipcMain.handle('get-app-icon', async (_, targetPath: string) => {
  if (typeof targetPath !== 'string') return undefined;
  return await resolveAppIcon(targetPath);
});

ipcMain.handle('list-user-directory', (_, dirPath?: string) => {
  return listUserDirectory(typeof dirPath === 'string' ? dirPath : undefined);
});

ipcMain.handle('get-running-windows', async () => {
  const wins = listRunningWindows(process.pid);
  await Promise.all(
    wins.slice(0, 20).map(async w => {
      if (w.exePath) {
        w.iconDataUrl = await resolveAppIcon(w.exePath);
      }
    })
  );
  return wins;
});

ipcMain.handle('get-system-media', async () => {
  return await getSystemMediaState();
});

ipcMain.handle('send-media-command', async (_, action: string) => {
  if (action !== 'TOGGLE' && action !== 'NEXT' && action !== 'PREV') {
    return await getSystemMediaState();
  }
  return await sendSystemMediaCommand(action);
});

ipcMain.handle('select-media-source', async (_, rawSource: string) => {
  return await selectSystemMediaSource(typeof rawSource === 'string' ? rawSource : '');
});

ipcMain.handle('get-quick-system-status', async (_, refresh?: boolean) => {
  return await getQuickSystemStatus(Boolean(refresh));
});

ipcMain.handle('set-system-volume', async (_, percent: number) => {
  if (typeof percent !== 'number' || !Number.isFinite(percent)) return await getQuickSystemStatus();
  return await setSystemVolume(percent);
});

ipcMain.handle('toggle-system-mute', async () => {
  return await toggleSystemMute();
});

ipcMain.handle('set-system-brightness', async (_, percent: number) => {
  if (typeof percent !== 'number' || !Number.isFinite(percent)) return await getQuickSystemStatus();
  return await setSystemBrightness(percent);
});

ipcMain.on('set-taskbar-popup-open', (_, open: boolean, popupHeight?: number) => {
  taskbarPopupExpanded = Boolean(open);
  taskbarPopupHeight =
    typeof popupHeight === 'number' && Number.isFinite(popupHeight)
      ? Math.max(TASKBAR_HEIGHT, Math.min(640, Math.round(popupHeight)))
      : TASKBAR_POPUP_HEIGHT;
  updateTaskbarWindowBounds();
});

ipcMain.on('request-open-studio', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    bringWindowNormal(mainWindow.getNativeWindowHandle());
    mainWindow.webContents.send('open-studio');
  }
});

ipcMain.on('request-add-note', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    bringWindowNormal(mainWindow.getNativeWindowHandle());
    mainWindow.webContents.send('trigger-add-note');
  }
});

ipcMain.handle('get-window-preview', async (_, hwnd: number, title: string) => {
  if (typeof hwnd !== 'number' || !Number.isFinite(hwnd) || hwnd <= 0) return null;
  try {
    const sources = await desktopCapturer.getSources({
      types: ['window'],
      thumbnailSize: { width: 320, height: 190 },
      fetchWindowIcons: false
    });
    const prefix = `window:${hwnd}:`;
    const match =
      sources.find(s => s.id.startsWith(prefix)) ||
      sources.find(s => typeof title === 'string' && s.name === title);
    if (!match || match.thumbnail.isEmpty()) return null;
    return match.thumbnail.toDataURL();
  } catch (err) {
    writeLog('WARN', 'Preview', 'Could not capture window preview', err);
    return null;
  }
});

ipcMain.handle('launch-system-target', async (_, targetPath: string) => {
  const ok = await launchSystemTarget(targetPath);
  if (mainWindow && currentDesktopMode === 'background') {
    setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        sendToDesktopBottom(mainWindow.getNativeWindowHandle());
      }
    }, 150);
  }
  return ok;
});

ipcMain.handle('focus-running-window', (_, hwnd: number) => {
  if (typeof hwnd !== 'number' || !Number.isFinite(hwnd) || hwnd <= 0) return false;
  if (mainWindow && currentDesktopMode === 'background') {
    sendToDesktopBottom(mainWindow.getNativeWindowHandle());
  }
  return focusRunningWindow(hwnd);
});

ipcMain.handle('minimize-running-window', (_, hwnd: number) => {
  if (typeof hwnd !== 'number' || !Number.isFinite(hwnd) || hwnd <= 0) return false;
  return minimizeRunningWindow(hwnd);
});

ipcMain.handle('maximize-running-window', (_, hwnd: number) => {
  if (typeof hwnd !== 'number' || !Number.isFinite(hwnd) || hwnd <= 0) return false;
  return maximizeOrRestoreWindow(hwnd);
});

ipcMain.handle('close-running-window', (_, hwnd: number) => {
  if (typeof hwnd !== 'number' || !Number.isFinite(hwnd) || hwnd <= 0) return false;
  return closeRunningWindow(hwnd);
});

ipcMain.handle('minimize-all-windows', () => {
  return minimizeAllWindows(process.pid);
});

ipcMain.handle('restore-windows', (_, hwnds: number[]) => {
  if (!Array.isArray(hwnds)) return false;
  for (const h of hwnds) {
    if (typeof h === 'number' && Number.isFinite(h) && h > 0) {
      focusRunningWindow(h);
    }
  }
  return true;
});

ipcMain.handle('set-open-at-login', (_, enabled: boolean) => {
  try {
    app.setLoginItemSettings({ openAtLogin: Boolean(enabled) });
    writeLog('INFO', 'Startup', `Updated openAtLogin=${Boolean(enabled)}`);
    return true;
  } catch (err) {
    writeLog('ERROR', 'Startup', 'setLoginItemSettings error', err);
    return false;
  }
});

ipcMain.on('set-ignore-mouse-events', (_, ignore: boolean, forward = true) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (ignore) {
    mainWindow.setIgnoreMouseEvents(true, { forward: Boolean(forward) });
  } else {
    mainWindow.setIgnoreMouseEvents(false);
  }
});

ipcMain.handle('get-diagnostics', () => {
  const winInfo = getWindowsBuildInfo();
  const displays = screen.getAllDisplays();
  const primary = screen.getPrimaryDisplay();
  const mem = process.memoryUsage();
  const paths = storage.getPaths();
  return {
    appVersion: app.getVersion(),
    osLabel: winInfo.label,
    arch: process.arch,
    versions: {
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node
    },
    displayCount: displays.length,
    primaryResolution: `${primary.bounds.width}x${primary.bounds.height}`,
    dpiScale: primary.scaleFactor,
    osDarkTheme: nativeTheme.shouldUseDarkColors,
    onBattery: powerMonitor.isOnBatteryPower(),
    memoryMb: Math.round(mem.rss / (1024 * 1024)),
    storagePath: paths.filePath,
    hasBackup: paths.hasBackup,
    logPath: getLogFilePath(),
    recentLogs: readRecentLogs(25)
  };
});

ipcMain.handle('clear-caches', async () => {
  clearSystemCaches();
  try {
    await session.defaultSession.clearCache();
  } catch {}
  writeLog('INFO', 'Maintenance', 'Cleared app & icon caches');
  return true;
});

ipcMain.handle('check-updates', async () => {
  const currentVersion = app.getVersion();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch('https://api.github.com/repos/pravinSinghh/desk-canvas/releases/latest', {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'DeskCanvas' },
      signal: controller.signal
    });
    clearTimeout(timer);
    if (res.status === 404) {
      return {
        currentVersion,
        latestVersion: currentVersion,
        updateAvailable: false,
        message: 'Up to date (no published GitHub releases yet)',
        url: 'https://github.com/pravinSinghh/desk-canvas'
      };
    }
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data: any = await res.json();
    const latest = String(data.tag_name || currentVersion).replace(/^v/, '');
    return {
      currentVersion,
      latestVersion: latest,
      updateAvailable: latest !== currentVersion,
      message: latest !== currentVersion ? `Update available: v${latest}` : 'You are on the latest version',
      url: data.html_url || 'https://github.com/pravinSinghh/desk-canvas'
    };
  } catch (err) {
    writeLog('WARN', 'Maintenance', 'Update check skipped or offline', err);
    return {
      currentVersion,
      latestVersion: currentVersion,
      updateAvailable: false,
      message: 'Offline or unable to reach GitHub right now',
      url: 'https://github.com/pravinSinghh/desk-canvas'
    };
  }
});

ipcMain.handle('notify-system', (_, title: string, body: string) => {
  if (typeof title !== 'string' || typeof body !== 'string') return false;
  showSafeNotification(title.slice(0, 100), body.slice(0, 240));
  return true;
});

ipcMain.handle('open-file-dialog', async (_, kind: 'media' | 'font' | 'audio' = 'media') => {
  if (!mainWindow) return null;
  const filters =
    kind === 'audio'
      ? [{ name: 'Audio Files', extensions: ['mp3', 'wav', 'ogg', 'flac', 'm4a'] }]
      : kind === 'font'
      ? [{ name: 'Font Files', extensions: ['ttf', 'woff2', 'woff', 'otf'] }]
      : [{ name: 'Videos & Media', extensions: ['mp4', 'webm', 'ogg', 'gif'] }];

  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [...filters, { name: 'All Files', extensions: ['*'] }]
  });

  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle('load-custom-font-file', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: 'Fonts', extensions: ['ttf', 'woff2', 'woff', 'otf'] }]
  });
  if (result.canceled || result.filePaths.length === 0) return null;

  const filePath = result.filePaths[0];
  const ext = path.extname(filePath).toLowerCase().replace('.', '');
  const mime =
    ext === 'woff2' ? 'font/woff2' : ext === 'woff' ? 'font/woff' : ext === 'otf' ? 'font/otf' : 'font/ttf';
  const base64 = fs.readFileSync(filePath).toString('base64');
  const rawName = path.basename(filePath, path.extname(filePath)).replace(/[^a-zA-Z0-9 _-]/g, '');

  return {
    name: rawName || `CustomFont_${Date.now()}`,
    fileName: path.basename(filePath),
    dataUrl: `data:${mime};base64,${base64}`
  };
});

ipcMain.handle('capture-lock-screen', async () => {
  if (!mainWindow) return null;
  try {
    const image = await mainWindow.webContents.capturePage();
    const saveResult = await dialog.showSaveDialog(mainWindow, {
      defaultPath: `desk_canvas_lockscreen_${Date.now()}.png`,
      filters: [{ name: 'PNG Image', extensions: ['png'] }]
    });
    if (saveResult.canceled || !saveResult.filePath) return null;
    fs.writeFileSync(saveResult.filePath, image.toPNG());
    showSafeNotification('DeskCanvas', 'Lock screen wallpaper snapshot saved.');
    return saveResult.filePath;
  } catch (err) {
    writeLog('ERROR', 'LockScreen', 'Failed to capture lock screen image', err);
    return null;
  }
});

ipcMain.handle('export-notes', async (_, format: string) => {
  if (!mainWindow || !VALID_EXPORT_FORMATS.has(format)) return false;
  const workspace = storage.readWorkspace();
  const { notes, dailyFocus } = workspace;

  const defaultFileName = `desk_canvas_export_${Date.now()}.${format === 'markdown' ? 'md' : format}`;
  const saveResult = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultFileName,
    filters: [{ name: format.toUpperCase(), extensions: [format === 'markdown' ? 'md' : format] }]
  });

  if (saveResult.canceled || !saveResult.filePath) return false;

  let exportContent = '';
  if (format === 'json') {
    exportContent = JSON.stringify({ dailyFocus, notes }, null, 2);
  } else if (format === 'markdown') {
    const focusSection =
      `# ${dailyFocus.eyebrow} — ${dailyFocus.workHighlight}\n\n` +
      dailyFocus.tasks.map(t => `- [${t.completed ? 'x' : ' '}] ${t.text}`).join('\n') +
      `\n\n### Scratchpad\n` +
      dailyFocus.scratchpad.map(s => `- ${s}`).join('\n') +
      `\n\n---\n\n`;

    const notesSection = notes
      .map(
        n =>
          `## ${n.title}\n- **Tags**: ${n.tags.join(', ') || 'None'}\n- **Updated**: ${new Date(
            n.updatedAt
          ).toLocaleString()}\n\n${n.content}\n\n---`
      )
      .join('\n\n');

    exportContent = focusSection + notesSection;
  } else {
    exportContent =
      `=== ${dailyFocus.workHighlight} ===\n` +
      dailyFocus.tasks.map(t => `[${t.completed ? 'X' : ' '}] ${t.text}`).join('\n') +
      `\n\n` +
      notes.map(n => `=== ${n.title} ===\n${n.content}\n\n`).join('\n');
  }

  fs.writeFileSync(saveResult.filePath, exportContent, 'utf-8');
  showSafeNotification('Notes Exported', `Saved ${notes.length} notes as ${format.toUpperCase()}.`);
  return true;
});

ipcMain.on('window-minimize', () => {
  if (mainWindow) {
    if (currentDesktopMode === 'background') {
      sendToDesktopBottom(mainWindow.getNativeWindowHandle());
    } else {
      mainWindow.minimize();
    }
  }
});

ipcMain.on('window-toggle-maximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});

ipcMain.on('app-close', () => {
  app.quit();
});
