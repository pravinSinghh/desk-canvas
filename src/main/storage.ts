import fs from 'fs';
import path from 'path';
import { app } from 'electron';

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
}

export interface CustomFontEntry {
  name: string;
  dataUrl: string;
  fileName: string;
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
  enableDrag: boolean;
  ghostLineHover: boolean;
  snapToGrid: boolean;
  gridSize: number;
  autoClickThrough: boolean;
  edgeDocking: boolean;
  pauseFullscreen: boolean;
  batterySaver: boolean;
  targetEnvironment: 'home' | 'lock';
  lockScreenSync: boolean;
  weatherText: string;
  musicTrackTitle: string;
  musicTrackPath?: string;
  soundEffects: boolean;
}

export interface PersistedWorkspace {
  notes: DesktopNote[];
  settings: AppSettings;
  dailyFocus: DailyFocusData;
  quotes: QuoteItem[];
  activeQuoteIndex: number;
  widgets: WidgetLayout;
}

const getDataFilePath = (): string => {
  const userDataDir = app ? app.getPath('userData') : path.join(process.cwd(), '.data');
  if (!fs.existsSync(userDataDir)) {
    fs.mkdirSync(userDataDir, { recursive: true });
  }
  return path.join(userDataDir, 'desk_canvas_data_v2.json');
};

export const DEFAULT_NOTES: DesktopNote[] = [
  {
    id: 'note-architecture',
    title: 'Engine Architecture',
    content: 'Desktop widget layer + Win32 WorkerW parenting.\n\n- Click note icon to view/edit\n- Right-click for full context menu\n- Drag smoothly with 16px grid snap & alignment guides',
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
    content: 'Modern Serif (Playfair Display) paired with Inter Sans for balanced editorial desktop notes.\n\nTry loading custom .ttf or .woff2 fonts from Studio v2.0!',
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
  scratchpad: [
    'Remember: toggle click-through when mouse idle',
    'Snap margin: 16px'
  ],
  tags: '#dev #aesthetic · Press Alt to rearrange'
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
  clock: { x: 0, y: 92, visible: true }, // x=0 means centered horizontally unless moved
  quote: { x: 220, y: 420, visible: true },
  focus: { x: 0, y: 175, visible: true }, // anchored right by default when x=0
  search: { x: 0, y: 0, visible: true } // anchored bottom-center when x=0, y=0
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
  enableDrag: true,
  ghostLineHover: false,
  snapToGrid: true,
  gridSize: 16,
  autoClickThrough: false,
  edgeDocking: true,
  pauseFullscreen: true,
  batterySaver: false,
  targetEnvironment: 'home',
  lockScreenSync: true,
  weatherText: '18°C Clear · Sunset 18:42',
  musicTrackTitle: 'Sunset Chill — Lofi Sessions',
  soundEffects: true
};

export class StorageEngine {
  private filePath: string;

  constructor() {
    this.filePath = getDataFilePath();
  }

  public readWorkspace(): PersistedWorkspace {
    try {
      if (!fs.existsSync(this.filePath)) {
        const initial: PersistedWorkspace = {
          notes: DEFAULT_NOTES,
          settings: DEFAULT_SETTINGS,
          dailyFocus: DEFAULT_DAILY_FOCUS,
          quotes: DEFAULT_QUOTES,
          activeQuoteIndex: 0,
          widgets: DEFAULT_WIDGETS
        };
        this.saveWorkspace(initial);
        return initial;
      }
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        notes: Array.isArray(parsed.notes) ? parsed.notes : DEFAULT_NOTES,
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        dailyFocus: { ...DEFAULT_DAILY_FOCUS, ...(parsed.dailyFocus || {}) },
        quotes: Array.isArray(parsed.quotes) && parsed.quotes.length > 0 ? parsed.quotes : DEFAULT_QUOTES,
        activeQuoteIndex: typeof parsed.activeQuoteIndex === 'number' ? parsed.activeQuoteIndex : 0,
        widgets: { ...DEFAULT_WIDGETS, ...(parsed.widgets || {}) }
      };
    } catch (err) {
      console.error('[StorageEngine] Error reading workspace:', err);
      return {
        notes: DEFAULT_NOTES,
        settings: DEFAULT_SETTINGS,
        dailyFocus: DEFAULT_DAILY_FOCUS,
        quotes: DEFAULT_QUOTES,
        activeQuoteIndex: 0,
        widgets: DEFAULT_WIDGETS
      };
    }
  }

  public saveWorkspace(workspace: PersistedWorkspace): boolean {
    try {
      const payload = { ...workspace, lastSaved: Date.now() };
      fs.writeFileSync(this.filePath, JSON.stringify(payload, null, 2), 'utf-8');
      return true;
    } catch (err) {
      console.error('[StorageEngine] Error saving workspace:', err);
      return false;
    }
  }
}
