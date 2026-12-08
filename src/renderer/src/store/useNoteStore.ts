import { create } from 'zustand';
import {
  DesktopNote,
  AppSettings,
  ContextMenuState,
  DailyFocusData,
  QuoteItem,
  WidgetLayout,
  StudioTab,
  StudioSidebar,
  CustomFontEntry,
  SystemAppEntry,
  RunningWindowItem
} from '../types';

declare global {
  interface Window {
    electronAPI?: {
      getWorkspace: () => Promise<any>;
      saveWorkspace: (workspace: any) => Promise<boolean>;
      setDesktopMode: (mode: 'background' | 'workerw' | 'floating') => Promise<boolean>;
      attachWorkerW: () => Promise<boolean>;
      detachWorkerW: () => Promise<boolean>;
      getSystemApps: () => Promise<SystemAppEntry[]>;
      getRunningWindows: () => Promise<RunningWindowItem[]>;
      launchSystemTarget: (targetPath: string) => Promise<boolean>;
      focusRunningWindow: (hwnd: number) => Promise<boolean>;
      exportNotes: (format: 'markdown' | 'txt' | 'json') => Promise<boolean>;
      openFileDialog: (kind?: 'media' | 'font' | 'audio') => Promise<string | null>;
      loadCustomFontFile: () => Promise<CustomFontEntry | null>;
      captureLockScreenPreview: () => Promise<string | null>;
      minimizeWindow: () => void;
      toggleMaximize: () => void;
      closeApp: () => void;
    };
  }
}

interface GhostLineState {
  x: number | null;
  y: number | null;
}

interface NoteState {
  notes: DesktopNote[];
  settings: AppSettings;
  dailyFocus: DailyFocusData;
  quotes: QuoteItem[];
  activeQuoteIndex: number;
  widgets: WidgetLayout;

  activeNoteId: string | null;
  studioOpen: boolean;
  studioTab: StudioTab;
  studioSidebar: StudioSidebar;
  dragModeActive: boolean;
  ghostLine: GhostLineState;
  contextMenu: ContextMenuState;
  systemApps: SystemAppEntry[];
  runningWindows: RunningWindowItem[];

  loadInitialData: () => Promise<void>;
  refreshSystemItems: () => Promise<void>;
  persistWorkspace: () => void;

  addNote: (x?: number, y?: number) => void;
  updateNote: (id: string, updates: Partial<DesktopNote>) => void;
  deleteNote: (id: string) => void;
  duplicateNote: (id: string) => void;
  setActiveNote: (id: string | null) => void;

  setStudioOpen: (open: boolean, tab?: StudioTab, sidebar?: StudioSidebar) => void;
  setStudioNav: (tab: StudioTab, sidebar: StudioSidebar) => void;
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  addCustomFont: (font: CustomFontEntry) => void;

  setDragModeActive: (active: boolean) => void;
  setGhostLine: (line: GhostLineState) => void;
  updateWidgetPos: (key: keyof WidgetLayout, x: number, y: number) => void;
  toggleWidgetVisibility: (key: keyof WidgetLayout) => void;
  resetWidgetLayout: () => void;

  updateDailyFocus: (updates: Partial<DailyFocusData>) => void;
  toggleFocusTask: (taskId: string) => void;
  addFocusTask: (text: string) => void;
  deleteFocusTask: (taskId: string) => void;
  addScratchpadLine: (text: string) => void;
  deleteScratchpadLine: (idx: number) => void;

  cycleQuote: (dir?: 1 | -1) => void;
  setActiveQuoteIndex: (index: number) => void;
  addQuote: (text: string, author: string, category: string) => void;
  deleteQuote: (id: string) => void;

  setContextMenu: (menuState: ContextMenuState) => void;
  autoArrangeNotes: (layout: 'grid' | 'circle' | 'cascade') => void;
  lockAllNotes: () => void;
}

const DEFAULT_NOTES: DesktopNote[] = [
  {
    id: 'note-architecture',
    title: 'Engine Architecture',
    content:
      'Desktop widget layer + Win32 WorkerW parenting.\n\n- Click note icon to view/edit\n- Right-click for full context menu\n- Drag smoothly with 16px grid snap & alignment guides',
    x: 42,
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
    x: 42,
    y: 345,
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

const DEFAULT_DAILY_FOCUS: DailyFocusData = {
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

const DEFAULT_QUOTES: QuoteItem[] = [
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
  search: { x: 0, y: 0, visible: true }
};

const DEFAULT_SETTINGS: AppSettings = {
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

async function registerFontFaces(customFonts: CustomFontEntry[]) {
  if (!customFonts || typeof FontFace === 'undefined') return;
  for (const font of customFonts) {
    try {
      const existing = Array.from(document.fonts).some(f => f.family === font.name);
      if (!existing && font.dataUrl) {
        const face = new FontFace(font.name, `url(${font.dataUrl})`);
        const loaded = await face.load();
        document.fonts.add(loaded);
      }
    } catch (e) {
      console.warn('Could not register custom font:', font.name, e);
    }
  }
}

export const useNoteStore = create<NoteState>((set, get) => ({
  notes: DEFAULT_NOTES,
  settings: DEFAULT_SETTINGS,
  dailyFocus: DEFAULT_DAILY_FOCUS,
  quotes: DEFAULT_QUOTES,
  activeQuoteIndex: 0,
  widgets: DEFAULT_WIDGETS,

  activeNoteId: null,
  studioOpen: false,
  studioTab: 'canvas',
  studioSidebar: 'my-canvas',
  dragModeActive: false,
  ghostLine: { x: null, y: null },
  contextMenu: { visible: false, x: 0, y: 0, targetNoteId: null },
  systemApps: [],
  runningWindows: [],

  refreshSystemItems: async () => {
    if (!window.electronAPI) return;
    try {
      const [apps, wins] = await Promise.all([
        window.electronAPI.getSystemApps(),
        window.electronAPI.getRunningWindows()
      ]);
      set({
        systemApps: Array.isArray(apps) ? apps : [],
        runningWindows: Array.isArray(wins) ? wins : []
      });
    } catch (err) {
      console.error('Failed refreshing system apps/windows:', err);
    }
  },

  persistWorkspace: () => {
    const { notes, settings, dailyFocus, quotes, activeQuoteIndex, widgets } = get();
    const payload = { notes, settings, dailyFocus, quotes, activeQuoteIndex, widgets };
    if (window.electronAPI) {
      window.electronAPI.saveWorkspace(payload);
    } else {
      localStorage.setItem('desk_canvas_workspace_v2', JSON.stringify(payload));
    }
  },

  loadInitialData: async () => {
    let data: any = null;
    if (window.electronAPI) {
      try {
        data = await window.electronAPI.getWorkspace();
      } catch (err) {
        console.error('Failed loading workspace from Electron:', err);
      }
    } else {
      const raw = localStorage.getItem('desk_canvas_workspace_v2');
      if (raw) data = JSON.parse(raw);
    }

    if (data) {
      const settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
      await registerFontFaces(settings.customFonts || []);
      set({
        notes: Array.isArray(data.notes) && data.notes.length > 0 ? data.notes : DEFAULT_NOTES,
        settings,
        dailyFocus: { ...DEFAULT_DAILY_FOCUS, ...(data.dailyFocus || {}) },
        quotes: Array.isArray(data.quotes) && data.quotes.length > 0 ? data.quotes : DEFAULT_QUOTES,
        activeQuoteIndex: typeof data.activeQuoteIndex === 'number' ? data.activeQuoteIndex : 0,
        widgets: { ...DEFAULT_WIDGETS, ...(data.widgets || {}) }
      });
    }
    await get().refreshSystemItems();
  },

  addNote: (x = 220, y = 220) => {
    const { notes, settings } = get();
    const newNote: DesktopNote = {
      id: `note-${Date.now()}`,
      title: 'New Desktop Note',
      content: 'Write your notes, ideas, or reminders here...',
      x,
      y,
      width: 340,
      height: 230,
      color: '#c4b5fd',
      bgColor: 'rgba(67, 45, 118, 0.42)',
      iconShape: 'orb',
      iconAnimation: 'float',
      fontFamily: settings.activeFont || 'Inter',
      fontSize: 14,
      isPinned: false,
      isCollapsed: true,
      tags: ['note'],
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    set({ notes: [...notes, newNote], activeNoteId: newNote.id });
    get().persistWorkspace();
  },

  updateNote: (id, updates) => {
    const updated = get().notes.map(n => (n.id === id ? { ...n, ...updates, updatedAt: Date.now() } : n));
    set({ notes: updated });
    get().persistWorkspace();
  },

  deleteNote: id => {
    const updated = get().notes.filter(n => n.id !== id);
    set({ notes: updated, activeNoteId: get().activeNoteId === id ? null : get().activeNoteId });
    get().persistWorkspace();
  },

  duplicateNote: id => {
    const target = get().notes.find(n => n.id === id);
    if (!target) return;
    const copy: DesktopNote = {
      ...target,
      id: `note-${Date.now()}`,
      title: `${target.title} (Copy)`,
      x: Math.min(window.innerWidth - 100, target.x + 32),
      y: Math.min(window.innerHeight - 100, target.y + 32),
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    set({ notes: [...get().notes, copy] });
    get().persistWorkspace();
  },

  setActiveNote: id => set({ activeNoteId: id }),

  setStudioOpen: (open, tab, sidebar) =>
    set(state => ({
      studioOpen: open,
      studioTab: tab || state.studioTab,
      studioSidebar: sidebar || state.studioSidebar
    })),

  setStudioNav: (tab, sidebar) => set({ studioTab: tab, studioSidebar: sidebar }),

  updateSettings: newSettings => {
    set({ settings: { ...get().settings, ...newSettings } });
    get().persistWorkspace();
  },

  addCustomFont: font => {
    registerFontFaces([font]);
    const existing = get().settings.customFonts || [];
    const nextFonts = [...existing.filter(f => f.name !== font.name), font];
    set({ settings: { ...get().settings, customFonts: nextFonts, activeFont: font.name } });
    get().persistWorkspace();
  },

  setDragModeActive: active => set({ dragModeActive: active }),
  setGhostLine: ghostLine => set({ ghostLine }),

  updateWidgetPos: (key, x, y) => {
    const current = get().widgets;
    set({
      widgets: {
        ...current,
        [key]: { ...current[key], x, y }
      }
    });
    get().persistWorkspace();
  },

  toggleWidgetVisibility: key => {
    const current = get().widgets;
    set({
      widgets: {
        ...current,
        [key]: { ...current[key], visible: !current[key].visible }
      }
    });
    get().persistWorkspace();
  },

  resetWidgetLayout: () => {
    set({ widgets: DEFAULT_WIDGETS });
    get().persistWorkspace();
  },

  updateDailyFocus: updates => {
    set({ dailyFocus: { ...get().dailyFocus, ...updates } });
    get().persistWorkspace();
  },

  toggleFocusTask: taskId => {
    const df = get().dailyFocus;
    set({
      dailyFocus: {
        ...df,
        tasks: df.tasks.map(t => (t.id === taskId ? { ...t, completed: !t.completed } : t))
      }
    });
    get().persistWorkspace();
  },

  addFocusTask: text => {
    if (!text.trim()) return;
    const df = get().dailyFocus;
    set({
      dailyFocus: {
        ...df,
        tasks: [...df.tasks, { id: `task-${Date.now()}`, text: text.trim(), completed: false }]
      }
    });
    get().persistWorkspace();
  },

  deleteFocusTask: taskId => {
    const df = get().dailyFocus;
    set({
      dailyFocus: {
        ...df,
        tasks: df.tasks.filter(t => t.id !== taskId)
      }
    });
    get().persistWorkspace();
  },

  addScratchpadLine: text => {
    if (!text.trim()) return;
    const df = get().dailyFocus;
    set({
      dailyFocus: {
        ...df,
        scratchpad: [...df.scratchpad, text.trim()]
      }
    });
    get().persistWorkspace();
  },

  deleteScratchpadLine: idx => {
    const df = get().dailyFocus;
    set({
      dailyFocus: {
        ...df,
        scratchpad: df.scratchpad.filter((_, i) => i !== idx)
      }
    });
    get().persistWorkspace();
  },

  cycleQuote: (dir = 1) => {
    const { quotes, activeQuoteIndex } = get();
    if (quotes.length === 0) return;
    const next = (activeQuoteIndex + dir + quotes.length) % quotes.length;
    set({ activeQuoteIndex: next });
    get().persistWorkspace();
  },

  setActiveQuoteIndex: index => {
    set({ activeQuoteIndex: index });
    get().persistWorkspace();
  },

  addQuote: (text, author, category) => {
    if (!text.trim()) return;
    const formatted = text.trim().startsWith('"') ? text.trim() : `"${text.trim()}"`;
    const item: QuoteItem = {
      id: `q-${Date.now()}`,
      text: formatted,
      author: author.trim() || 'Unknown',
      category: category.trim() || 'Daily Focus'
    };
    const nextQuotes = [...get().quotes, item];
    set({ quotes: nextQuotes, activeQuoteIndex: nextQuotes.length - 1 });
    get().persistWorkspace();
  },

  deleteQuote: id => {
    const nextQuotes = get().quotes.filter(q => q.id !== id);
    if (nextQuotes.length === 0) return;
    set({ quotes: nextQuotes, activeQuoteIndex: 0 });
    get().persistWorkspace();
  },

  setContextMenu: contextMenu => set({ contextMenu }),

  autoArrangeNotes: layout => {
    const { notes } = get();
    const margin = 40;
    const startX = 48;
    const startY = 175;
    const itemW = 120;
    const itemH = 120;

    const rearranged = notes.map((note, index) => {
      let x = note.x;
      let y = note.y;
      if (layout === 'grid') {
        const cols = 3;
        x = startX + (index % cols) * (itemW + margin);
        y = startY + Math.floor(index / cols) * (itemH + margin);
      } else if (layout === 'circle') {
        const radius = Math.min(window.innerWidth, window.innerHeight) * 0.28;
        const angle = (index / Math.max(1, notes.length)) * Math.PI * 2;
        x = window.innerWidth / 2 + radius * Math.cos(angle) - 40;
        y = window.innerHeight / 2 + radius * Math.sin(angle) - 40;
      } else {
        x = startX + index * 32;
        y = startY + index * 32;
      }
      return { ...note, x, y };
    });

    set({ notes: rearranged });
    get().persistWorkspace();
  },

  lockAllNotes: () => {
    const allLocked = get().notes.every(n => n.isPinned);
    const updated = get().notes.map(n => ({ ...n, isPinned: !allLocked }));
    set({ notes: updated });
    get().persistWorkspace();
  }
}));
