import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import { writeLog } from './logger';

export interface DesktopNote {
  id: string;
  title: string;
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  bgColor: string;
  iconShape: 'orb' | 'hexagon' | 'postit' | 'feather' | 'pin' | 'badge' | 'origami';
  iconAnimation: 'float' | 'pulse' | 'glow' | 'spin' | 'none';
  fontFamily: string;
  fontSize: number;
  isPinned: boolean;
  isCollapsed: boolean;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface FocusTask {
  id: string;
  text: string;
  completed: boolean;
}

export interface DailyFocusData {
  eyebrow: string;
  workHighlight: string;
  tasks: FocusTask[];
  scratchpad: string[];
  tags: string;
}

export interface QuoteItem {
  id: string;
  text: string;
  author: string;
  category: string;
}

export interface WidgetPosition {
  x: number;
  y: number;
  visible: boolean;
}

export interface WidgetLayout {
  music: WidgetPosition;
  clock: WidgetPosition;
  quote: WidgetPosition;
  focus: WidgetPosition;
  search: WidgetPosition;
  taskbar: WidgetPosition;
}

export interface CustomFontEntry {
  name: string;
  dataUrl: string;
  fileName: string;
}

export interface PinnedTaskbarApp {
  name: string;
  path: string;
}

export interface AppSettings {
  wallpaperPreset: 'twilight' | 'nebula' | 'matrix' | 'aurora' | 'synthwave' | 'zen' | 'video' | 'custom_url';
  wallpaperVideoPath?: string;
  wallpaperCustomUrl?: string;
  wallpaperSpeed: number;
  wallpaperOpacity: number;
  particleDensity: number;
  activeFont: string;
  serifFont: string;
  flowingTextSpeed: number;
  textScale: number;
  fontWeight: number;
  customFonts: CustomFontEntry[];
  desktopMode: 'background' | 'workerw' | 'floating';
  taskbarMode: 'auto' | 'compact' | 'full' | 'hidden';
  hideWindowsTaskbar: boolean;
  nightLight: boolean;
  focusAssist: boolean;
  enableDrag: boolean;
  ghostLineHover: boolean;
  snapToGrid: boolean;
  gridSize: number;
  autoClickThrough: boolean;
  edgeDocking: boolean;
  pauseFullscreen: boolean;
  batterySaver: boolean;
  openAtLogin: boolean;
  smoothAppTransitions: boolean;
  dimBehindExternalApps: boolean;
  targetEnvironment: 'home' | 'lock';
  lockScreenSync: boolean;
  weatherText: string;
  musicTrackTitle: string;
  musicTrackPath?: string;
  systemMediaSync: boolean;
  pinnedTaskbarApps: PinnedTaskbarApp[];
  soundEffects: boolean;
}

export interface PersistedWorkspace {
  schemaVersion?: number;
  notes: DesktopNote[];
  settings: AppSettings;
  dailyFocus: DailyFocusData;
  quotes: QuoteItem[];
  activeQuoteIndex: number;
  widgets: WidgetLayout;
}

export const CURRENT_SCHEMA_VERSION = 2;

const VALID_PRESETS = new Set([
  'twilight',
  'nebula',
  'matrix',
  'aurora',
  'synthwave',
  'zen',
  'video',
  'custom_url'
]);
const VALID_DESKTOP_MODES = new Set(['background', 'workerw', 'floating']);
const VALID_TASKBAR_MODES = new Set(['auto', 'compact', 'full', 'hidden']);

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function getStorageDir(): string {
  const userDataDir = app ? app.getPath('userData') : path.join(process.cwd(), '.data');
  if (!fs.existsSync(userDataDir)) {
    fs.mkdirSync(userDataDir, { recursive: true });
  }
  return userDataDir;
}

export const DEFAULT_NOTES: DesktopNote[] = [
  {
    id: 'note-architecture',
    title: 'Engine Architecture',
    content:
      'Desktop widget layer + Win32 WorkerW parenting.\n\n- Click note icon to view/edit\n- Right-click for full context menu\n- Drag smoothly with 16px grid snap & alignment guides',
    x: 68,
    y: 230,
    width: 340,
    height: 250,
    color: '#c4b5fd',
    bgColor: 'rgba(67, 45, 118, 0.42)',
    iconShape: 'feather',
    iconAnimation: 'float',
    fontFamily: 'Inter',
    fontSize: 14,
    isPinned: false,
    isCollapsed: true,
    tags: ['engine', 'ui'],
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'note-typography',
    title: 'Font Pairing Ideas',
    content:
      'Modern Serif (Playfair Display) paired with Inter Sans for balanced editorial desktop notes.\n\nTry loading custom .ttf or .woff2 fonts from Studio v2.0!',
    x: 68,
    y: 340,
    width: 320,
    height: 220,
    color: '#f0abfc',
    bgColor: 'rgba(67, 45, 118, 0.42)',
    iconShape: 'postit',
    iconAnimation: 'pulse',
    fontFamily: 'Playfair Display',
    fontSize: 15,
    isPinned: false,
    isCollapsed: true,
    tags: ['fonts', 'aesthetic'],
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
];

export const DEFAULT_DAILY_FOCUS: DailyFocusData = {
  eyebrow: '01 / DAILY FOCUS',
  workHighlight: 'Design Wallpaper Engine UI',
  tasks: [
    { id: 't1', text: 'Finalize engine architecture & drag API', completed: true },
    { id: 't2', text: 'Test lock screen synchronization', completed: true },
    { id: 't3', text: 'Edge-snapping & performance profiler', completed: false },
    { id: 't4', text: 'Polish typography fluidity', completed: false }
  ],
  scratchpad: ['Remember: toggle click-through when mouse idle', 'Snap margin: 16px'],
  tags: '#dev #aesthetic · Press Ctrl+Shift+D to rearrange'
};

export const DEFAULT_QUOTES: QuoteItem[] = [
  {
    id: 'q1',
    text: '"The only limit to our realization of tomorrow is our doubts of today."',
    author: 'Franklin D. Roosevelt',
    category: 'Daily Focus'
  },
  {
    id: 'q2',
    text: '"Simplicity is about subtracting the obvious and adding the meaningful."',
    author: 'John Maeda',
    category: 'Design Craft'
  },
  {
    id: 'q3',
    text: '"Focus on being productive instead of busy."',
    author: 'Tim Ferriss',
    category: 'Deep Work'
  }
];

export const DEFAULT_WIDGETS: WidgetLayout = {
  music: { x: 24, y: 24, visible: true },
  clock: { x: 0, y: 92, visible: true },
  quote: { x: 220, y: 420, visible: true },
  focus: { x: 0, y: 175, visible: true },
  search: { x: 0, y: 0, visible: true },
  taskbar: { x: 0, y: 0, visible: true }
};

export const DEFAULT_SETTINGS: AppSettings = {
  wallpaperPreset: 'twilight',
  wallpaperSpeed: 1.0,
  wallpaperOpacity: 1.0,
  particleDensity: 90,
  activeFont: 'Inter',
  serifFont: 'Playfair Display',
  flowingTextSpeed: 1.0,
  textScale: 1.0,
  fontWeight: 400,
  customFonts: [],
  desktopMode: 'background',
  taskbarMode: 'auto',
  hideWindowsTaskbar: true,
  nightLight: false,
  focusAssist: false,
  enableDrag: true,
  ghostLineHover: false,
  snapToGrid: true,
  gridSize: 16,
  autoClickThrough: false,
  edgeDocking: true,
  pauseFullscreen: true,
  batterySaver: false,
  openAtLogin: false,
  smoothAppTransitions: true,
  dimBehindExternalApps: true,
  targetEnvironment: 'home',
  lockScreenSync: true,
  weatherText: '18°C Clear · Sunset 18:42',
  musicTrackTitle: 'Sunset Chill — Lofi Sessions',
  systemMediaSync: true,
  pinnedTaskbarApps: [],
  soundEffects: true
};

export function migrateAndValidateWorkspace(raw: any): PersistedWorkspace {
  const rawSettings = raw && typeof raw.settings === 'object' ? raw.settings : {};
  // Migrate legacy 'overlay' -> 'background'
  const rawMode = rawSettings.desktopMode === 'overlay' ? 'background' : rawSettings.desktopMode;
  const desktopMode = VALID_DESKTOP_MODES.has(rawMode) ? rawMode : DEFAULT_SETTINGS.desktopMode;
  const taskbarMode = VALID_TASKBAR_MODES.has(rawSettings.taskbarMode)
    ? rawSettings.taskbarMode
    : DEFAULT_SETTINGS.taskbarMode;
  const wallpaperPreset = VALID_PRESETS.has(rawSettings.wallpaperPreset)
    ? rawSettings.wallpaperPreset
    : DEFAULT_SETTINGS.wallpaperPreset;

  const settings: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...rawSettings,
    desktopMode,
    taskbarMode,
    wallpaperPreset,
    wallpaperSpeed: clampNum(rawSettings.wallpaperSpeed, 0.2, 3.0, DEFAULT_SETTINGS.wallpaperSpeed),
    wallpaperOpacity: clampNum(rawSettings.wallpaperOpacity, 0.1, 1.0, DEFAULT_SETTINGS.wallpaperOpacity),
    particleDensity: clampNum(rawSettings.particleDensity, 20, 250, DEFAULT_SETTINGS.particleDensity),
    flowingTextSpeed: clampNum(rawSettings.flowingTextSpeed, 0.4, 2.5, DEFAULT_SETTINGS.flowingTextSpeed),
    textScale: clampNum(rawSettings.textScale, 0.8, 1.3, DEFAULT_SETTINGS.textScale),
    fontWeight: clampNum(rawSettings.fontWeight, 300, 700, DEFAULT_SETTINGS.fontWeight),
    gridSize: clampNum(rawSettings.gridSize, 4, 64, DEFAULT_SETTINGS.gridSize),
    customFonts: Array.isArray(rawSettings.customFonts) ? rawSettings.customFonts : [],
    pinnedTaskbarApps: Array.isArray(rawSettings.pinnedTaskbarApps)
      ? rawSettings.pinnedTaskbarApps
      : []
  };

  const notes: DesktopNote[] = Array.isArray(raw?.notes) ? raw.notes : DEFAULT_NOTES;
  const quotes: QuoteItem[] =
    Array.isArray(raw?.quotes) && raw.quotes.length > 0 ? raw.quotes : DEFAULT_QUOTES;
  const activeQuoteIndex =
    typeof raw?.activeQuoteIndex === 'number' && raw.activeQuoteIndex >= 0
      ? raw.activeQuoteIndex % quotes.length
      : 0;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    notes,
    settings,
    dailyFocus: { ...DEFAULT_DAILY_FOCUS, ...(raw?.dailyFocus || {}) },
    quotes,
    activeQuoteIndex,
    widgets: { ...DEFAULT_WIDGETS, ...(raw?.widgets || {}) }
  };
}

export class StorageEngine {
  private dir: string;
  private filePath: string;
  private backupPath: string;
  private legacyPath: string;
  private tempPath: string;
  private isWriting = false;

  constructor() {
    this.dir = getStorageDir();
    this.filePath = path.join(this.dir, 'desk_canvas_data_v2.json');
    this.backupPath = path.join(this.dir, 'desk_canvas_data_v2.bak.json');
    this.legacyPath = path.join(this.dir, 'desk_canvas_data.json');
    this.tempPath = path.join(this.dir, 'desk_canvas_data_v2.tmp.json');
  }

  public getPaths() {
    return {
      filePath: this.filePath,
      backupPath: this.backupPath,
      hasBackup: fs.existsSync(this.backupPath)
    };
  }

  private tryReadJson(target: string): PersistedWorkspace | null {
    if (!fs.existsSync(target)) return null;
    const raw = fs.readFileSync(target, 'utf-8');
    const parsed = JSON.parse(raw);
    return migrateAndValidateWorkspace(parsed);
  }

  public readWorkspace(): PersistedWorkspace {
    try {
      const primary = this.tryReadJson(this.filePath);
      if (primary) return primary;

      // Migrate v1 config if present
      if (fs.existsSync(this.legacyPath)) {
        const migrated = this.tryReadJson(this.legacyPath);
        if (migrated) {
          writeLog('INFO', 'StorageEngine', 'Migrated v1 workspace to schemaVersion 2');
          this.saveWorkspace(migrated);
          return migrated;
        }
      }

      const initial = migrateAndValidateWorkspace({});
      this.saveWorkspace(initial);
      return initial;
    } catch (err) {
      writeLog('ERROR', 'StorageEngine', 'Primary workspace corrupted; attempting backup recovery', err);
      try {
        const backup = this.tryReadJson(this.backupPath);
        if (backup) {
          writeLog('WARN', 'StorageEngine', 'Recovered workspace from rolling backup');
          this.saveWorkspace(backup, true);
          return backup;
        }
      } catch (bakErr) {
        writeLog('ERROR', 'StorageEngine', 'Backup workspace recovery failed', bakErr);
      }
      return migrateAndValidateWorkspace({});
    }
  }

  public saveWorkspace(workspace: PersistedWorkspace, skipBackup = false): boolean {
    if (this.isWriting) return false;
    this.isWriting = true;
    try {
      const normalized = migrateAndValidateWorkspace(workspace);
      const payload = { ...normalized, lastSaved: Date.now() };
      const serialized = JSON.stringify(payload, null, 2);

      // Atomic write via temp file; only rotate .bak.json if current file is valid JSON
      fs.writeFileSync(this.tempPath, serialized, 'utf-8');
      if (!skipBackup && fs.existsSync(this.filePath)) {
        try {
          JSON.parse(fs.readFileSync(this.filePath, 'utf-8'));
          fs.copyFileSync(this.filePath, this.backupPath);
        } catch {
          // Do not overwrite a good backup with a corrupted primary file
        }
      }
      fs.renameSync(this.tempPath, this.filePath);
      return true;
    } catch (err) {
      writeLog('ERROR', 'StorageEngine', 'Error saving workspace atomically', err);
      try {
        if (fs.existsSync(this.tempPath)) fs.unlinkSync(this.tempPath);
      } catch {}
      return false;
    } finally {
      this.isWriting = false;
    }
  }

  public restoreBackup(): PersistedWorkspace | null {
    try {
      const backup = this.tryReadJson(this.backupPath);
      if (!backup) return null;
      this.saveWorkspace(backup, true);
      writeLog('INFO', 'StorageEngine', 'Restored workspace from backup');
      return backup;
    } catch (err) {
      writeLog('ERROR', 'StorageEngine', 'Failed restoring backup', err);
      return null;
    }
  }
}
