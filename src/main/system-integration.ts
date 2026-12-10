import fs from 'fs';
import path from 'path';
import { execFile, spawn } from 'child_process';
import { app, shell } from 'electron';
import { writeLog } from './logger';

export interface SystemAppEntry {
  id: string;
  name: string;
  path: string;
  category: 'Installed App' | 'Desktop Item' | 'Document' | 'System Tool';
  iconDataUrl?: string;
}

const SYSTEM_TOOLS: SystemAppEntry[] = [
  { id: 'sys-explorer', name: 'File Explorer', path: 'explorer.exe', category: 'System Tool' },
  { id: 'sys-notepad', name: 'Notepad', path: 'notepad.exe', category: 'System Tool' },
  { id: 'sys-calc', name: 'Calculator', path: 'calc.exe', category: 'System Tool' },
  { id: 'sys-ps', name: 'Windows PowerShell', path: 'powershell.exe', category: 'System Tool' },
  { id: 'sys-cmd', name: 'Command Prompt', path: 'cmd.exe', category: 'System Tool' },
  { id: 'sys-taskmgr', name: 'Task Manager', path: 'taskmgr.exe', category: 'System Tool' },
  { id: 'sys-mspaint', name: 'Paint', path: 'mspaint.exe', category: 'System Tool' },
  { id: 'sys-settings', name: 'Windows Settings', path: 'ms-settings:', category: 'System Tool' }
];

const IGNORED_FILENAMES = new Set(['desktop.ini', 'thumbs.db', '.ds_store', 'iconcache.db']);

function isIgnoredEntry(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  if (lower.startsWith('.') || IGNORED_FILENAMES.has(lower)) return true;
  if (lower.endsWith('.tmp') || lower.endsWith('.bak')) return true;
  return false;
}

function walkDirLimited(
  dir: string,
  maxDepth: number,
  currentDepth: number,
  filterExt: string[],
  results: { name: string; fullPath: string }[]
) {
  if (currentDepth > maxDepth || !fs.existsSync(dir)) return;
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (isIgnoredEntry(entry.name)) continue;
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules') {
          walkDirLimited(fullPath, maxDepth, currentDepth + 1, filterExt, results);
        }
      } else {
        const ext = path.extname(entry.name).toLowerCase();
        if (filterExt.length === 0 || filterExt.includes(ext)) {
          const cleanName = path.basename(entry.name, ext);
          if (cleanName && !/uninstall|readme|help|manual|website/i.test(cleanName)) {
            results.push({ name: cleanName, fullPath });
          }
        }
      }
      if (results.length >= 260) return;
    }
  } catch {
    // Ignore permission errors on restricted subfolders
  }
}

export function scanWindowsAppsAndFiles(): SystemAppEntry[] {
  const entries: SystemAppEntry[] = [...SYSTEM_TOOLS];
  const seen = new Set<string>(SYSTEM_TOOLS.map(t => t.name.toLowerCase()));

  const startMenuDirs = [
    path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft\\Windows\\Start Menu\\Programs'),
    path.join(app ? app.getPath('appData') : process.env.APPDATA || '', 'Microsoft\\Windows\\Start Menu\\Programs')
  ];

  const appShortcuts: { name: string; fullPath: string }[] = [];
  for (const dir of startMenuDirs) {
    if (dir) walkDirLimited(dir, 3, 0, ['.lnk', '.url', '.exe'], appShortcuts);
  }

  for (const item of appShortcuts) {
    const key = item.name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      entries.push({
        id: `app-${entries.length}`,
        name: item.name,
        path: item.fullPath,
        category: 'Installed App'
      });
    }
  }

  if (app) {
    const desktopFiles: { name: string; fullPath: string }[] = [];
    walkDirLimited(app.getPath('desktop'), 0, 0, [], desktopFiles);
    for (const item of desktopFiles) {
      entries.push({
        id: `desk-${entries.length}`,
        name: item.name,
        path: item.fullPath,
        category: 'Desktop Item'
      });
    }

    const docFiles: { name: string; fullPath: string }[] = [];
    walkDirLimited(app.getPath('documents'), 1, 0, ['.pdf', '.docx', '.xlsx', '.txt', '.md', '.pptx'], docFiles);
    for (const item of docFiles.slice(0, 60)) {
      entries.push({
        id: `doc-${entries.length}`,
        name: item.name,
        path: item.fullPath,
        category: 'Document'
      });
    }
  }

  return entries;
}

const MAX_ICON_CACHE = 150;
const iconCache = new Map<string, string>();

export function clearSystemCaches() {
  iconCache.clear();
  cachedApps = null;
  lastScanAt = 0;
}

function cacheIcon(key: string, dataUrl: string) {
  if (iconCache.size >= MAX_ICON_CACHE) {
    const oldestKey = iconCache.keys().next().value;
    if (oldestKey !== undefined) iconCache.delete(oldestKey);
  }
  iconCache.set(key, dataUrl);
}

export async function resolveAppIcon(targetPath: string): Promise<string | undefined> {
  if (!app || typeof app.getFileIcon !== 'function' || !targetPath) return undefined;
  if (iconCache.has(targetPath)) return iconCache.get(targetPath);

  try {
    let iconSource = targetPath;
    if (targetPath.toLowerCase().endsWith('.lnk') && shell && typeof shell.readShortcutLink === 'function') {
      try {
        const details = shell.readShortcutLink(targetPath);
        if (details.icon && fs.existsSync(details.icon)) {
          iconSource = details.icon;
        } else if (details.target && fs.existsSync(details.target)) {
          iconSource = details.target;
        }
      } catch {
        // Fallback to .lnk itself
      }
    } else if (!path.isAbsolute(targetPath) && targetPath.toLowerCase().endsWith('.exe')) {
      const sys32Path = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', targetPath);
      if (fs.existsSync(sys32Path)) {
        iconSource = sys32Path;
      } else {
        const winPath = path.join(process.env.SystemRoot || 'C:\\Windows', targetPath);
        if (fs.existsSync(winPath)) iconSource = winPath;
      }
    }

    if (!fs.existsSync(iconSource)) return undefined;
    const img = await app.getFileIcon(iconSource, { size: 'normal' });
    if (!img || img.isEmpty()) return undefined;
    const dataUrl = img.toDataURL();
    cacheIcon(targetPath, dataUrl);
    return dataUrl;
  } catch {
    return undefined;
  }
}

let cachedApps: SystemAppEntry[] | null = null;
let lastScanAt = 0;
const CACHE_TTL_MS = 60_000;

function fetchUwpStartApps(): Promise<SystemAppEntry[]> {
  return new Promise(resolve => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-Command', 'Get-StartApps | Select-Object Name,AppID | ConvertTo-Json -Compress'],
      { timeout: 3000, windowsHide: true },
      (err, stdout) => {
        if (err || !stdout) return resolve([]);
        try {
          const parsed = JSON.parse(stdout.trim());
          const list = Array.isArray(parsed) ? parsed : [parsed];
          const uwpEntries: SystemAppEntry[] = list
            .filter(item => item?.Name && item?.AppID && !/uninstall|help/i.test(item.Name))
            .slice(0, 120)
            .map((item, idx) => ({
              id: `uwp-${idx}`,
              name: String(item.Name).trim(),
              path: `shell:AppsFolder\\${String(item.AppID).trim()}`,
              category: 'Installed App' as const
            }));
          resolve(uwpEntries);
        } catch {
          resolve([]);
        }
      }
    );
  });
}

export async function getSystemAppsCached(force = false): Promise<SystemAppEntry[]> {
  const now = Date.now();
  if (!force && cachedApps && now - lastScanAt < CACHE_TTL_MS) {
    return cachedApps;
  }

  const base = scanWindowsAppsAndFiles();
  const seen = new Set(base.map(e => e.name.toLowerCase()));
  const uwp = await fetchUwpStartApps();
  for (const item of uwp) {
    const key = item.name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      base.push(item);
    }
  }

  // Hydrate icons for tools, installed apps, and desktop items in fast batches so pinned & launcher apps have crisp icons
  const hydrateTargets = base.slice(0, 140);
  for (let i = 0; i < hydrateTargets.length; i += 28) {
    const chunk = hydrateTargets.slice(i, i + 28);
    await Promise.all(
      chunk.map(async entry => {
        const icon = await resolveAppIcon(entry.path);
        if (icon) entry.iconDataUrl = icon;
      })
    );
  }

  cachedApps = base;
  lastScanAt = now;
  return base;
}

function splitCommandArgs(argStr?: string): string[] {
  if (!argStr || !argStr.trim()) return [];
  const matches = argStr.match(/(?:[^\s"]+|"[^"]*")+/g);
  return matches ? matches.map(s => s.replace(/^"|"$/g, '')) : [];
}

function spawnDetached(command: string, args: string[], cwd?: string): boolean {
  try {
    const child = spawn(command, args, {
      cwd: cwd && fs.existsSync(cwd) ? cwd : undefined,
      detached: true,
      stdio: 'ignore',
      windowsHide: false
    });
    child.unref();
    return true;
  } catch {
    return false;
  }
}

export function isValidTargetInput(targetPath: unknown): targetPath is string {
  if (typeof targetPath !== 'string') return false;
  const trimmed = targetPath.trim();
  if (!trimmed || trimmed.length > 1024 || /[\r\n\0]/.test(trimmed)) return false;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('data:')) {
    return false;
  }
  return true;
}

export interface DirectoryEntryItem {
  name: string;
  path: string;
  isDir: boolean;
}

export function getUserQuickFolders(): { name: string; path: string }[] {
  if (!app) return [];
  return [
    { name: 'Desktop', path: app.getPath('desktop') },
    { name: 'Documents', path: app.getPath('documents') },
    { name: 'Downloads', path: app.getPath('downloads') },
    { name: 'Pictures', path: app.getPath('pictures') }
  ].filter(f => f.path && fs.existsSync(f.path));
}

export function listUserDirectory(targetDir?: string): {
  currentPath: string;
  folders: { name: string; path: string }[];
  entries: DirectoryEntryItem[];
} {
  const folders = getUserQuickFolders();
  const homeDir = app ? app.getPath('home') : process.env.USERPROFILE || '';
  const resolved = targetDir && path.isAbsolute(targetDir) ? path.resolve(targetDir) : folders[0]?.path || homeDir;

  // Scope browsing safely inside the user's home directory
  if (!resolved || !homeDir || !resolved.toLowerCase().startsWith(path.resolve(homeDir).toLowerCase())) {
    return { currentPath: folders[0]?.path || '', folders, entries: [] };
  }

  try {
    if (!fs.existsSync(resolved)) return { currentPath: resolved, folders, entries: [] };
    const rawEntries = fs.readdirSync(resolved, { withFileTypes: true });
    const entries: DirectoryEntryItem[] = rawEntries
      .filter(e => !isIgnoredEntry(e.name))
      .slice(0, 120)
      .map(e => ({
        name: e.name,
        path: path.join(resolved, e.name),
        isDir: e.isDirectory()
      }))
      .sort((a, b) => (a.isDir === b.isDir ? a.name.localeCompare(b.name) : a.isDir ? -1 : 1));
    return { currentPath: resolved, folders, entries };
  } catch {
    return { currentPath: resolved, folders, entries: [] };
  }
}

export async function launchSystemTarget(targetPath: string): Promise<boolean> {
  if (!isValidTargetInput(targetPath)) {
    writeLog('WARN', 'SystemIntegration', 'Rejected invalid launch target');
    return false;
  }
  try {
    const lower = targetPath.toLowerCase();

    // 1. Settings URIs and Web URLs
    if (lower.startsWith('ms-settings:') || lower.startsWith('http://') || lower.startsWith('https://')) {
      await shell.openExternal(targetPath);
      return true;
    }

    // 2. UWP / Microsoft Store Apps (shell:AppsFolder\...)
    if (lower.startsWith('shell:appsfolder\\')) {
      return spawnDetached('explorer.exe', [targetPath]);
    }

    // 3. Windows .lnk Shortcuts — resolve real target instead of shell.openPath to avoid "no app associated" error
    if (lower.endsWith('.lnk')) {
      if (shell && typeof shell.readShortcutLink === 'function') {
        try {
          const shortcut = shell.readShortcutLink(targetPath);
          if (shortcut.target && fs.existsSync(shortcut.target)) {
            const args = splitCommandArgs(shortcut.args);
            const cwd = shortcut.cwd && fs.existsSync(shortcut.cwd) ? shortcut.cwd : path.dirname(shortcut.target);
            if (spawnDetached(shortcut.target, args, cwd)) {
              return true;
            }
          }
        } catch {
          // Fallback to explorer.exe below
        }
      }
      return spawnDetached('explorer.exe', [targetPath]);
    }

    // 4. Internet Shortcut (.url) — strictly allow http/https URLs
    if (lower.endsWith('.url') && fs.existsSync(targetPath)) {
      const content = fs.readFileSync(targetPath, 'utf-8');
      const match = content.match(/^URL=(https?:\/\/.+)$/im);
      if (match && match[1]) {
        await shell.openExternal(match[1].trim());
        return true;
      }
      return false;
    }

    // 5. Built-in Windows executables (notepad.exe, calc.exe, explorer.exe, etc.)
    const ALLOWED_BARE_EXES = new Set([
      'notepad.exe',
      'calc.exe',
      'cmd.exe',
      'powershell.exe',
      'explorer.exe',
      'taskmgr.exe',
      'mspaint.exe'
    ]);
    if (!path.isAbsolute(targetPath) && ALLOWED_BARE_EXES.has(lower)) {
      return spawnDetached('cmd.exe', ['/c', 'start', '""', targetPath]);
    }

    // 6. Direct absolute executable
    if (lower.endsWith('.exe') && path.isAbsolute(targetPath) && fs.existsSync(targetPath)) {
      return spawnDetached(targetPath, [], path.dirname(targetPath));
    }

    // 7. Documents, folders, and other existing files
    if (path.isAbsolute(targetPath) && fs.existsSync(targetPath)) {
      const err = await shell.openPath(targetPath);
      return err === '';
    }
    return false;
  } catch (e) {
    writeLog('ERROR', 'SystemIntegration', `Failed to launch target: ${targetPath}`, e);
    return false;
  }
}
