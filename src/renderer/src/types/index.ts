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

export interface SystemAppEntry {
  id: string;
  name: string;
  path: string;
  category: 'Installed App' | 'Desktop Item' | 'Document' | 'System Tool';
}

export interface RunningWindowItem {
  hwnd: number;
  pid: number;
  title: string;
}

export interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  targetNoteId?: string | null;
}

export type StudioTab = 'canvas' | 'typography' | 'focus' | 'lockscreen' | 'system';
export type StudioSidebar =
  | 'dashboard'
  | 'my-canvas'
  | 'quotes'
  | 'daily-focus'
  | 'lock-screen'
  | 'drag-physics'
  | 'performance';
