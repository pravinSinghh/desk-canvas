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

export interface SystemAppEntry {
  id: string;
  name: string;
  path: string;
  category: 'Installed App' | 'Desktop Item' | 'Document' | 'System Tool';
  iconDataUrl?: string;
}

export interface RunningWindowItem {
  hwnd: number;
  pid: number;
  title: string;
  exePath?: string;
  iconDataUrl?: string;
  isMinimized: boolean;
  isMaximized: boolean;
  isActive: boolean;
}

export interface MediaSessionSummary {
  index: number;
  source: string;
  rawSource: string;
  title: string;
  artist: string;
  status: string;
}

export interface SystemMediaState {
  available: boolean;
  source: string;
  title: string;
  artist: string;
  album: string;
  status: string;
  position: number;
  duration: number;
  thumbnailDataUrl?: string;
  sessions: MediaSessionSummary[];
}

export interface QuickSystemStatus {
  wifiSsid: string;
  wifiConnected: boolean;
  bluetoothDevice: string;
  bluetoothOn: boolean;
  brightness: number;
  brightnessSupported: boolean;
  volume: number;
  muted: boolean;
  inputLang: string;
  inputRegion: string;
}

export interface DisplayTaskbarInfo {
  taskbarEdge: 'bottom' | 'top' | 'left' | 'right' | 'none';
  taskbarAutoHidden: boolean;
}

export type CanvasAppId = 'calculator' | 'notepad' | 'files';

export interface LaunchingAppBanner {
  name: string;
  iconDataUrl?: string;
  actionLabel: string;
}

export interface DirectoryEntryItem {
  name: string;
  path: string;
  isDir: boolean;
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
