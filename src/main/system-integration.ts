import fs from 'fs';
import path from 'path';
import { app, shell } from 'electron';

export interface SystemAppEntry {
  id: string;
  name: string;
  path: string;
  category: 'Installed App' | 'Desktop Item' | 'Document' | 'System Tool';
}

const SYSTEM_TOOLS: SystemAppEntry[] = [
  { id: 'sys-notepad', name: 'Notepad', path: 'notepad.exe', category: 'System Tool' },
  { id: 'sys-calc', name: 'Calculator', path: 'calc.exe', category: 'System Tool' },
  { id: 'sys-cmd', name: 'Command Prompt', path: 'cmd.exe', category: 'System Tool' },
  { id: 'sys-ps', name: 'Windows PowerShell', path: 'powershell.exe', category: 'System Tool' },
  { id: 'sys-explorer', name: 'File Explorer', path: 'explorer.exe', category: 'System Tool' },
  { id: 'sys-taskmgr', name: 'Task Manager', path: 'taskmgr.exe', category: 'System Tool' },
  { id: 'sys-mspaint', name: 'Paint', path: 'mspaint.exe', category: 'System Tool' },
  { id: 'sys-settings', name: 'Windows Settings', path: 'ms-settings:', category: 'System Tool' }
];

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
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!entry.name.startsWith('.') && entry.name !== 'node_modules') {
          walkDirLimited(fullPath, maxDepth, currentDepth + 1, filterExt, results);
        }
      } else {
        const ext = path.extname(entry.name).toLowerCase();
        if (filterExt.length === 0 || filterExt.includes(ext)) {
          const cleanName = path.basename(entry.name, ext);
          if (!/uninstall|readme|help|manual|website/i.test(cleanName)) {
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
    path.join(app.getPath('appData'), 'Microsoft\\Windows\\Start Menu\\Programs')
  ];

  const appShortcuts: { name: string; fullPath: string }[] = [];
  for (const dir of startMenuDirs) {
    walkDirLimited(dir, 3, 0, ['.lnk', '.url', '.exe'], appShortcuts);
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

  // Scan User Desktop items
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

  // Scan User Documents (1 level deep)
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

  return entries;
}

export async function launchSystemTarget(targetPath: string): Promise<boolean> {
  try {
    if (targetPath.startsWith('ms-settings:') || targetPath.startsWith('http')) {
      await shell.openExternal(targetPath);
      return true;
    }
    const err = await shell.openPath(targetPath);
    return err === '';
  } catch (e) {
    console.error('[DeskCanvas] Failed to launch target:', targetPath, e);
    return false;
  }
}
