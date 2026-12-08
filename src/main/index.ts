import { app, BrowserWindow, ipcMain, Tray, Menu, dialog, screen, nativeImage } from 'electron';
import path from 'path';
import fs from 'fs';
import zlib from 'zlib';
import { StorageEngine, PersistedWorkspace } from './storage';
import {
  attachToDesktopWorkerW,
  detachFromDesktopWorkerW,
  sendToDesktopBottom,
  bringWindowNormal,
  setToolWindowStyle,
  listRunningWindows,
  focusRunningWindow
} from './win32-workerw';
import { scanWindowsAppsAndFiles, launchSystemTarget } from './system-integration';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
const storage = new StorageEngine();
let currentDesktopMode: 'background' | 'workerw' | 'floating' = 'background';

function createTrayIcon() {
  const iconPath = path.join(__dirname, '../../resources/icon.png');
  if (fs.existsSync(iconPath)) {
    return nativeImage.createFromPath(iconPath);
  }
  // Generate a crisp 16x16 RGBA purple-lavender diamond icon PNG in memory
  const width = 16;
  const height = 16;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // PNG filter type 0
    for (let x = 0; x < width; x++) {
      const idx = rowStart + 1 + x * 4;
      const dist = Math.abs(x - 7.5) + Math.abs(y - 7.5);
      if (dist <= 6.5) {
        raw[idx] = dist <= 3 ? 236 : 168; // R
        raw[idx + 1] = dist <= 3 ? 196 : 85; // G
        raw[idx + 2] = 247; // B
        raw[idx + 3] = 255; // A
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
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  return nativeImage.createFromBuffer(png);
}

function applyDesktopMode(mode: 'background' | 'workerw' | 'floating') {
  currentDesktopMode = mode;
  if (!mainWindow) return;
  const handle = mainWindow.getNativeWindowHandle();
  const primaryDisplay = screen.getPrimaryDisplay();
  const workArea = primaryDisplay.workArea;

  if (mode === 'workerw') {
    mainWindow.setBounds(primaryDisplay.bounds);
    setToolWindowStyle(handle, true);
    attachToDesktopWorkerW(handle);
  } else if (mode === 'background') {
    detachFromDesktopWorkerW(handle);
    mainWindow.setBounds(workArea);
    mainWindow.setSkipTaskbar(true);
    setToolWindowStyle(handle, true);
    sendToDesktopBottom(handle);
  } else {
    detachFromDesktopWorkerW(handle);
    mainWindow.setBounds(workArea);
    mainWindow.setSkipTaskbar(false);
    setToolWindowStyle(handle, false);
    bringWindowNormal(handle);
  }
}

function createWindow() {
  const workspace = storage.readWorkspace();
  const savedMode = workspace.settings.desktopMode;
  currentDesktopMode =
    savedMode === 'workerw' || savedMode === 'floating' ? savedMode : 'background';

  const primaryDisplay = screen.getPrimaryDisplay();
  // Use workArea so Windows Taskbar is NEVER covered
  const { width, height, x, y } = primaryDisplay.workArea;

  mainWindow = new BrowserWindow({
    width,
    height,
    x,
    y,
    show: true,
    frame: false,
    transparent: false,
    backgroundColor: '#0e0b2b',
    hasShadow: false,
    resizable: true,
    maximizable: false,
    fullscreenable: true,
    skipTaskbar: currentDesktopMode !== 'floating',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false
    }
  });

  mainWindow.setMenuBarVisibility(false);

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow) return;
    mainWindow.show();
    applyDesktopMode(currentDesktopMode);
    console.log('[DeskCanvas] Ready in mode:', currentDesktopMode);
  });

  // Whenever user switches back to any app/window, keep DeskCanvas cleanly behind running apps
  mainWindow.on('blur', () => {
    if (mainWindow && currentDesktopMode === 'background') {
      sendToDesktopBottom(mainWindow.getNativeWindowHandle());
    }
  });

  // Keep workArea synced if taskbar moves or display changes
  screen.on('display-metrics-changed', () => {
    if (mainWindow && currentDesktopMode !== 'workerw') {
      mainWindow.setBounds(screen.getPrimaryDisplay().workArea);
    }
  });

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
  tray = new Tray(createTrayIcon());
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

app.whenReady().then(() => {
  createWindow();
  try {
    createTray();
  } catch (e) {
    console.log('[DeskCanvas] Tray setup warning:', e);
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('get-workspace', () => {
  return storage.readWorkspace();
});

ipcMain.handle('save-workspace', (_, workspace: PersistedWorkspace) => {
  return storage.saveWorkspace(workspace);
});

ipcMain.handle('set-desktop-mode', (_, mode: 'background' | 'workerw' | 'floating') => {
  applyDesktopMode(mode);
  const ws = storage.readWorkspace();
  ws.settings.desktopMode = mode;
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

ipcMain.handle('get-system-apps', () => {
  return scanWindowsAppsAndFiles();
});

ipcMain.handle('get-running-windows', () => {
  return listRunningWindows(process.pid);
});

ipcMain.handle('launch-system-target', async (_, targetPath: string) => {
  const ok = await launchSystemTarget(targetPath);
  if (mainWindow && currentDesktopMode === 'background') {
    setTimeout(() => {
      if (mainWindow) sendToDesktopBottom(mainWindow.getNativeWindowHandle());
    }, 150);
  }
  return ok;
});

ipcMain.handle('focus-running-window', (_, hwnd: number) => {
  if (mainWindow && currentDesktopMode === 'background') {
    sendToDesktopBottom(mainWindow.getNativeWindowHandle());
  }
  return focusRunningWindow(hwnd);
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
    return saveResult.filePath;
  } catch (err) {
    console.error('[DeskCanvas] Failed to capture lock screen image:', err);
    return null;
  }
});

ipcMain.handle('export-notes', async (_, format: 'markdown' | 'txt' | 'json') => {
  if (!mainWindow) return false;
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
