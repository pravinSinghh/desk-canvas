import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const rootDir = path.resolve(import.meta.dirname, '..');

test('1. Build artifacts exist and dist/renderer/index.html links valid assets', () => {
  const mainJs = path.join(rootDir, 'dist', 'main', 'index.js');
  const preloadJs = path.join(rootDir, 'dist', 'main', 'preload.js');
  const rendererHtml = path.join(rootDir, 'dist', 'renderer', 'index.html');

  assert.equal(fs.existsSync(mainJs), true, 'dist/main/index.js should exist');
  assert.equal(fs.existsSync(preloadJs), true, 'dist/main/preload.js should exist');
  assert.equal(fs.existsSync(rendererHtml), true, 'dist/renderer/index.html should exist');

  const html = fs.readFileSync(rendererHtml, 'utf-8');
  const assetRefs = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map(m => m[1]);
  assert.ok(assetRefs.length >= 2, 'Renderer HTML should reference compiled JS and CSS assets');
  for (const rel of assetRefs) {
    assert.equal(
      fs.existsSync(path.join(rootDir, 'dist', 'renderer', rel)),
      true,
      `Referenced asset should exist: ${rel}`
    );
  }
});

test('2. StorageEngine supports atomic writes, rolling backup recovery, migration, clamping, and rollback', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'desk-canvas-test-'));
  const origCwd = process.cwd();
  process.chdir(tmpDir);

  try {
    const storagePath = path.join(rootDir, 'dist', 'main', 'storage.js');
    delete require.cache[require.resolve(storagePath)];
    const { StorageEngine, CURRENT_SCHEMA_VERSION } = require(storagePath);

    const engine1 = new StorageEngine();
    const initial = engine1.readWorkspace();
    assert.equal(initial.schemaVersion, CURRENT_SCHEMA_VERSION);
    assert.equal(initial.settings.desktopMode, 'background');
    assert.ok(initial.notes.length >= 2);

    // Save state v1 -> then mutate to v2 so .bak.json retains v1
    initial.notes.push({
      id: 'note-bak-v1',
      title: 'Backup Note',
      content: 'Saved in backup',
      x: 200,
      y: 200,
      width: 300,
      height: 200,
      color: '#ffffff',
      bgColor: 'rgba(0,0,0,0.5)',
      iconShape: 'orb',
      iconAnimation: 'float',
      fontFamily: 'Inter',
      fontSize: 14,
      isPinned: false,
      isCollapsed: true,
      tags: ['test'],
      createdAt: 1000,
      updatedAt: 1000
    });
    assert.equal(engine1.saveWorkspace(initial), true);

    // Second save creates .bak.json containing note-bak-v1
    const v2 = engine1.readWorkspace();
    v2.settings.wallpaperSpeed = 999; // should clamp to 3.0
    v2.settings.desktopMode = 'overlay'; // legacy mode should migrate to 'background'
    assert.equal(engine1.saveWorkspace(v2), true);

    const reloaded = engine1.readWorkspace();
    assert.equal(reloaded.settings.wallpaperSpeed, 3.0, 'Out-of-range speed should be clamped');
    assert.equal(reloaded.settings.desktopMode, 'background', 'Legacy overlay mode should migrate');

    const paths = engine1.getPaths();
    assert.equal(paths.hasBackup, true, 'Rolling backup .bak.json should exist');

    // Corrupt primary JSON and confirm recovery from backup
    fs.writeFileSync(paths.filePath, '{ broken json !!!');
    const recovered = engine1.readWorkspace();
    assert.ok(recovered.notes.some(n => n.id === 'note-bak-v1'), 'Corrupt primary should recover from backup');

    // Rollback explicitly via restoreBackup()
    const rolledBack = engine1.restoreBackup();
    assert.ok(rolledBack && rolledBack.notes.some(n => n.id === 'note-bak-v1'));
  } finally {
    process.chdir(origCwd);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('3. Win32 API & Windows build compatibility helpers run safely', () => {
  const win32 = require(path.join(rootDir, 'dist', 'main', 'win32-workerw.js'));
  const logger = require(path.join(rootDir, 'dist', 'main', 'logger.js'));

  const buf32 = Buffer.alloc(4);
  buf32.writeInt32LE(123456, 0);
  assert.equal(win32.readHwnd(buf32), 123456);

  const buf64 = Buffer.alloc(8);
  buf64.writeBigInt64LE(9876543210n, 0);
  assert.equal(win32.readHwnd(buf64), 9876543210);

  assert.ok(Array.isArray(win32.listRunningWindows(process.pid)));
  assert.equal(win32.focusRunningWindow(0), false);
  assert.equal(typeof win32.isForegroundFullscreen(1920, 1080, process.pid), 'boolean');

  const buildInfo = logger.getWindowsBuildInfo();
  assert.ok(typeof buildInfo.label === 'string' && buildInfo.label.length > 0);
});

test('4. System app scanner & input validation reject unsafe targets and hidden OS files', () => {
  const sysMod = require(path.join(rootDir, 'dist', 'main', 'system-integration.js'));
  const scanned = sysMod.scanWindowsAppsAndFiles();
  assert.ok(Array.isArray(scanned) && scanned.length >= 8);
  assert.equal(
    scanned.some(item => /desktop\.ini|thumbs\.db/i.test(item.name) || /desktop\.ini|thumbs\.db/i.test(item.path)),
    false,
    'Hidden OS files should be excluded'
  );

  // Input validation checks
  assert.equal(sysMod.isValidTargetInput('notepad.exe'), true);
  assert.equal(sysMod.isValidTargetInput('javascript:alert(1)'), false);
  assert.equal(sysMod.isValidTargetInput('vbscript:msgbox(1)'), false);
  assert.equal(sysMod.isValidTargetInput('data:text/html,hi'), false);
  assert.equal(sysMod.isValidTargetInput('bad\nnewline.exe'), false);
  assert.equal(sysMod.isValidTargetInput(''), false);
});

test('5. Preload and Main IPC contract parity holds for all invoke, send, and event channels', () => {
  const mainSrc = fs.readFileSync(path.join(rootDir, 'src', 'main', 'index.ts'), 'utf-8');
  const preloadSrc = fs.readFileSync(path.join(rootDir, 'src', 'main', 'preload.ts'), 'utf-8');

  const invoked = [...preloadSrc.matchAll(/ipcRenderer\.invoke\('([^']+)'/g)].map(m => m[1]);
  const sent = [...preloadSrc.matchAll(/ipcRenderer\.send\('([^']+)'/g)].map(m => m[1]);

  for (const ch of invoked) {
    assert.ok(mainSrc.includes(`ipcMain.handle('${ch}'`), `Missing ipcMain.handle('${ch}')`);
  }
  for (const ch of sent) {
    assert.ok(mainSrc.includes(`ipcMain.on('${ch}'`), `Missing ipcMain.on('${ch}')`);
  }

  const pushed = [...mainSrc.matchAll(/webContents\.send\('([^']+)'/g)].map(m => m[1]);
  for (const ch of pushed) {
    assert.ok(preloadSrc.includes(`'${ch}'`), `Preload missing listener for '${ch}'`);
  }
});

test('6. Security, reliability, resource management, and conflict-free shortcuts are enforced', () => {
  const mainSrc = fs.readFileSync(path.join(rootDir, 'src', 'main', 'index.ts'), 'utf-8');
  const appSrc = fs.readFileSync(path.join(rootDir, 'src', 'renderer', 'src', 'App.tsx'), 'utf-8');
  const sysSrc = fs.readFileSync(path.join(rootDir, 'src', 'main', 'system-integration.ts'), 'utf-8');

  // Security
  assert.ok(mainSrc.includes('webSecurity: true'), 'webSecurity must stay enabled');
  assert.ok(mainSrc.includes('contextIsolation: true'), 'contextIsolation must stay enabled');
  assert.ok(mainSrc.includes('nodeIntegration: false'), 'nodeIntegration must stay disabled');
  assert.ok(mainSrc.includes('setWindowOpenHandler'), 'External popups must be denied');
  assert.ok(mainSrc.includes('will-navigate'), 'Unexpected navigation must be blocked');

  // Lifecycle, OS integration, Reliability, Resource Management
  assert.ok(mainSrc.includes('requestSingleInstanceLock'));
  assert.ok(mainSrc.includes('powerMonitor'));
  assert.ok(mainSrc.includes('nativeTheme'));
  assert.ok(mainSrc.includes('render-process-gone'));
  assert.ok(mainSrc.includes('uncaughtException'));
  assert.ok(mainSrc.includes('before-quit'));
  assert.ok(mainSrc.includes('setLoginItemSettings'));

  // Conflict prevention: never hijack bare Alt key (Alt+Tab / Alt+F4)
  assert.equal(appSrc.includes("e.key === 'Alt'"), false, 'Must not hijack bare Alt key');
  assert.ok(appSrc.includes('DesktopTaskbar'));
  assert.ok(sysSrc.includes('readShortcutLink'));

  const mediaMod = require(path.join(rootDir, 'dist', 'main', 'media-control.js'));
  assert.equal(typeof mediaMod.getSystemMediaState, 'function');
  assert.equal(typeof mediaMod.sendSystemMediaCommand, 'function');
  assert.equal(typeof mediaMod.shutdownMediaMonitor, 'function');

  // Windows taskbar restoration & quick controls parity
  const win32 = require(path.join(rootDir, 'dist', 'main', 'win32-workerw.js'));
  assert.equal(typeof win32.setWindowsTaskbarVisible, 'function');
  assert.equal(typeof win32.getActiveInputLocale, 'function');
  const locale = win32.getActiveInputLocale();
  assert.ok(typeof locale.lang === 'string' && typeof locale.region === 'string');

  const quickMod = require(path.join(rootDir, 'dist', 'main', 'system-quick-controls.js'));
  assert.equal(typeof quickMod.getQuickSystemStatus, 'function');
  assert.equal(typeof quickMod.setSystemVolume, 'function');
  assert.equal(typeof quickMod.toggleSystemMute, 'function');
  assert.equal(typeof quickMod.setSystemBrightness, 'function');
  assert.equal(typeof quickMod.shutdownQuickControls, 'function');

  assert.ok(mainSrc.includes('setWindowsTaskbarVisible(true)'), 'Must restore Windows taskbar on exit');

  // Ensure index.html body stays transparent so multi-window taskbar overlays never paint opaque rects
  const htmlSrc = fs.readFileSync(path.join(rootDir, 'src', 'renderer', 'index.html'), 'utf-8');
  assert.equal(
    /<body[^>]*bg-\[/.test(htmlSrc),
    false,
    'index.html body must remain bg-transparent for standalone taskbar overlays'
  );
});
