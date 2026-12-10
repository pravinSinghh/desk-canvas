import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutGrid,
  Monitor,
  Quote,
  CalendarCheck,
  Lock,
  Grid,
  Zap,
  Search,
  User,
  Upload,
  Plus,
  Trash2,
  Download,
  FolderOpen,
  Check,
  Sparkles,
  Camera,
  Power
} from 'lucide-react';
import { useNoteStore } from '../store/useNoteStore';
import { StudioLivePreview } from './StudioLivePreview';
import { StudioSidebar, StudioTab } from '../types';

const SERIF_FONTS = [
  { label: 'Modern Serif (Playfair)', value: 'Playfair Display' },
  { label: 'Editorial Serif (DM Serif)', value: 'DM Serif Display' },
  { label: 'Classic Cinzel', value: 'Cinzel' },
  { label: 'Handwritten Caveat', value: 'Caveat' }
];

const SANS_FONTS = [
  { label: 'Inter Sans', value: 'Inter' },
  { label: 'Outfit Geometric', value: 'Outfit' },
  { label: 'Poppins', value: 'Poppins' },
  { label: 'Space Grotesk', value: 'Space Grotesk' },
  { label: 'JetBrains Mono', value: 'JetBrains Mono' },
  { label: 'Fira Code', value: 'Fira Code' }
];

const WALLPAPER_PRESETS = [
  { id: 'twilight', name: 'Twilight Horizon', desc: 'Animated twilight mountains, stars & ship' },
  { id: 'nebula', name: 'Cosmic Nebula', desc: 'Interactive particle gravity constellations' },
  { id: 'aurora', name: 'Aurora Mesh', desc: 'Fluid organic ambient gradient waves' },
  { id: 'matrix', name: 'Matrix Rain', desc: 'Glowing digital rain code fall' },
  { id: 'synthwave', name: 'Synthwave 80s', desc: 'Neon 3D wireframe horizon & sunset' },
  { id: 'zen', name: 'Zen Clock', desc: 'Minimalist sine wave visualizer' },
  { id: 'video', name: 'Local Video (MP4/WebM)', desc: 'Loop your own animated video background' },
  { id: 'custom_url', name: 'Custom Web Shader', desc: 'Embed interactive web canvas URL' }
] as const;

const PRESET_SWATCHES: Record<string, string> = {
  twilight: 'linear-gradient(180deg,#8546d2 0%,#c86ee6 55%,#1b1c5a 100%)',
  nebula: 'radial-gradient(circle at 30% 35%,#312075 0%,#0b1026 85%)',
  aurora: 'linear-gradient(135deg,#060913 0%,#1f6f8b 50%,#5b2c8a 100%)',
  matrix: 'linear-gradient(180deg,#03261b 0%,#02080a 100%)',
  synthwave: 'linear-gradient(180deg,#1d083d 0%,#ff1e7a 58%,#090319 100%)',
  zen: 'radial-gradient(circle,#1e3a8a 0%,#020617 85%)',
  video: 'linear-gradient(135deg,#3b1d70 0%,#17133a 100%)',
  custom_url: 'linear-gradient(135deg,#271f54 0%,#0f172a 100%)'
};

const ToggleSwitch: React.FC<{ checked: boolean; onChange: () => void }> = ({ checked, onChange }) => (
  <button
    type="button"
    onClick={onChange}
    className={`relative w-10 h-5 rounded-full transition-colors duration-200 shrink-0 ${
      checked ? 'bg-white/75' : 'bg-white/20'
    }`}
  >
    <span
      className={`absolute top-0.5 w-4 h-4 rounded-full transition-transform duration-200 shadow ${
        checked ? 'left-[22px] bg-[#2f1f59]' : 'left-0.5 bg-white/85'
      }`}
    />
  </button>
);

export const StudioModal: React.FC = () => {
  const {
    studioOpen,
    setStudioOpen,
    studioTab,
    studioSidebar,
    setStudioNav,
    settings,
    updateSettings,
    addCustomFont,
    quotes,
    activeQuoteIndex,
    setActiveQuoteIndex,
    addQuote,
    deleteQuote,
    notes,
    addNote,
    setActiveNote,
    deleteNote,
    widgets,
    toggleWidgetVisibility,
    resetWidgetLayout,
    restoreFromBackup,
    runningWindows,
    refreshSystemItems
  } = useNoteStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [newQuoteText, setNewQuoteText] = useState('');
  const [newQuoteAuthor, setNewQuoteAuthor] = useState('');
  const [newQuoteCat, setNewQuoteCat] = useState('Daily Focus');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<any>(null);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const dragSectionRef = useRef<HTMLDivElement | null>(null);
  const perfSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (studioOpen && studioTab === 'system' && window.electronAPI?.getDiagnostics) {
      window.electronAPI.getDiagnostics().then(d => setDiagnostics(d)).catch(() => {});
    }
  }, [studioOpen, studioTab]);

  useEffect(() => {
    if (!studioOpen) return;
    if (studioSidebar === 'drag-physics') {
      dragSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (studioSidebar === 'performance') {
      perfSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [studioOpen, studioSidebar]);

  if (!studioOpen) return null;

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3200);
  };

  const handleUploadFont = async () => {
    if (window.electronAPI) {
      const font = await window.electronAPI.loadCustomFontFile();
      if (font) {
        addCustomFont(font);
        notify(`Loaded custom font: ${font.name}`);
      }
    } else {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.ttf,.woff2,.woff,.otf';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const name = file.name.replace(/\.[^/.]+$/, '');
          addCustomFont({ name, fileName: file.name, dataUrl: reader.result as string });
          notify(`Loaded custom font: ${name}`);
        };
        reader.readAsDataURL(file);
      };
      input.click();
    }
  };

  const handleSelectVideo = async () => {
    if (!window.electronAPI) return;
    const file = await window.electronAPI.openFileDialog('media');
    if (file) {
      updateSettings({ wallpaperPreset: 'video', wallpaperVideoPath: file });
      notify('Loaded custom video wallpaper');
    }
  };

  const handleCaptureLockScreen = async () => {
    if (!window.electronAPI) return;
    const saved = await window.electronAPI.captureLockScreenPreview();
    if (saved) {
      notify(`Saved lock screen snapshot to ${saved}`);
    }
  };

  const handleSetDesktopMode = async (mode: 'background' | 'workerw' | 'floating') => {
    updateSettings({ desktopMode: mode });
    if (window.electronAPI) {
      await window.electronAPI.setDesktopMode(mode);
    }
    notify(
      mode === 'background'
        ? 'Desktop Background Layer active (behind apps, taskbar visible)'
        : mode === 'workerw'
        ? 'Pinned behind Windows desktop icons (WorkerW)'
        : 'Standard Window mode active'
    );
  };

  const navTabs: { id: StudioTab; label: string; sidebar: StudioSidebar }[] = [
    { id: 'canvas', label: 'Canvas', sidebar: 'my-canvas' },
    { id: 'typography', label: 'Typography & Quotes', sidebar: 'quotes' },
    { id: 'focus', label: 'Focus & Notes', sidebar: 'daily-focus' },
    { id: 'lockscreen', label: 'Lock Screen Sync', sidebar: 'lock-screen' },
    { id: 'system', label: 'System Settings', sidebar: 'dashboard' }
  ];

  const sidebarItems: { id: StudioSidebar; label: string; tab: StudioTab; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', tab: 'system', icon: <LayoutGrid size={14} /> },
    { id: 'my-canvas', label: 'My Canvas', tab: 'canvas', icon: <Monitor size={14} /> },
    { id: 'quotes', label: 'Quotes & Flow', tab: 'typography', icon: <Quote size={14} /> },
    { id: 'daily-focus', label: 'Daily Focus & Notes', tab: 'focus', icon: <CalendarCheck size={14} /> },
    { id: 'lock-screen', label: 'Lock Screen Sync', tab: 'lockscreen', icon: <Lock size={14} /> },
    { id: 'drag-physics', label: 'Grid & Drag Physics', tab: 'canvas', icon: <Grid size={14} /> },
    { id: 'performance', label: 'Performance & Battery', tab: 'canvas', icon: <Zap size={14} /> }
  ];

  const allSansOptions = [
    ...SANS_FONTS,
    ...(settings.customFonts || []).map(f => ({ label: `${f.name} (Custom)`, value: f.name }))
  ];
  const allSerifOptions = [
    ...SERIF_FONTS,
    ...(settings.customFonts || []).map(f => ({ label: `${f.name} (Custom)`, value: f.name }))
  ];

  const filteredQuotes = searchQuery
    ? quotes.filter(q => q.text.toLowerCase().includes(searchQuery.toLowerCase()))
    : quotes;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-xs anim-fade-in"
      onClick={() => setStudioOpen(false)}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{ fontFamily: settings.activeFont || 'Inter' }}
        className="w-[980px] max-w-[94vw] h-[640px] max-h-[88vh] studio-glass rounded-2xl flex flex-col overflow-hidden text-white"
      >
        {/* Top Title Chrome */}
        <div className="relative flex items-center justify-between px-4 py-2.5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setStudioOpen(false)}
              className="w-3 h-3 rounded-full bg-white/35 hover:bg-rose-400 transition-colors"
              title="Close Studio"
            />
            <button
              onClick={() => window.electronAPI?.minimizeWindow()}
              className="w-3 h-3 rounded-full bg-white/25 hover:bg-amber-300 transition-colors"
              title="Minimize Window"
            />
            <button
              onClick={() => window.electronAPI?.toggleMaximize()}
              className="w-3 h-3 rounded-full bg-white/25 hover:bg-emerald-300 transition-colors"
              title="Toggle Maximize"
            />
          </div>

          <div className="text-[11px] font-semibold tracking-[0.18em] text-white/85 uppercase">
            WIDGET ENGINE · STUDIO v2.0
          </div>

          <div className="flex items-center gap-2 justify-end">
            {statusMessage && <span className="text-[10px] text-purple-200/80">Saved</span>}
            <button
              onClick={() => window.electronAPI?.closeApp()}
              className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/10 hover:bg-rose-500/35 text-[10px] text-white/80 hover:text-white transition-colors"
              title="Exit DeskCanvas"
            >
              <Power size={10} /> Exit
            </button>
          </div>
        </div>

        {/* Top Navigation Bar */}
        <div className="flex items-center justify-between px-5 py-2.5 border-b border-white/15 bg-white/[0.03]">
          <div className="w-32" />
          <div className="flex items-center gap-1">
            {navTabs.map(t => (
              <button
                key={t.id}
                onClick={() => setStudioNav(t.id, t.sidebar)}
                className={`px-3 py-1 rounded-lg text-[11.5px] font-medium transition-all ${
                  studioTab === t.id
                    ? 'bg-white/22 text-white shadow-xs'
                    : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 w-36">
              <Search size={11} className="text-white/60 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search settings..."
                className="w-full bg-transparent text-[11px] text-white placeholder:text-white/55 outline-none"
              />
            </div>
            <button
              onClick={() => setStudioNav('system', 'dashboard')}
              className="w-6 h-6 rounded-full bg-white/15 border border-white/25 flex items-center justify-center text-white/85 hover:bg-white/25"
              title="Desktop & System Settings"
            >
              <User size={12} />
            </button>
          </div>
        </div>

        {/* Main Workspace Body */}
        <div className="flex flex-1 min-h-0">
          {/* Left Sidebar */}
          <div className="w-[192px] shrink-0 border-r border-white/15 p-3 flex flex-col justify-between bg-black/10">
            <div className="flex flex-col gap-1">
              {sidebarItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => setStudioNav(item.tab, item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[11.5px] font-medium text-left transition-all ${
                    studioSidebar === item.id
                      ? 'bg-white/18 border border-white/25 text-white shadow-sm'
                      : 'text-white/70 hover:text-white hover:bg-white/10 border border-transparent'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>

            <div className="px-2 pt-3 border-t border-white/10 text-[10px] text-white/55">
              Desktop Active · {settings.lockScreenSync ? 'Lock Screen Synced' : 'Local Only'}
            </div>
          </div>

          {/* Center Panel */}
          <div className="flex-1 p-5 overflow-y-auto">
            {statusMessage && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-white/15 border border-white/25 text-xs text-white flex items-center gap-2">
                <Sparkles size={13} className="text-purple-200" />
                {statusMessage}
              </div>
            )}

            {/* CANVAS / MY CANVAS / DRAG / PERFORMANCE */}
            {studioTab === 'canvas' && (
              <div className="flex gap-5">
                <div className="flex-1 min-w-0 flex flex-col gap-4">
                  <div>
                    <h2 className="text-[20px] font-semibold leading-tight text-white">
                      Studio & Configuration
                    </h2>
                    <p className="text-[11.5px] text-white/70 mt-0.5">
                      Customize widgets for Home Screen and Windows Lock Screen
                    </p>
                  </div>

                  {/* Target Environment Toggle */}
                  <div className="flex items-center gap-3 text-[11.5px]">
                    <span className="text-white/80 font-medium">Target Environment:</span>
                    <div className="inline-flex rounded-xl bg-white/10 p-0.5 border border-white/15">
                      <button
                        onClick={() => updateSettings({ targetEnvironment: 'home' })}
                        className={`px-3 py-1 rounded-lg transition-all ${
                          settings.targetEnvironment === 'home'
                            ? 'bg-white/25 text-white font-medium'
                            : 'text-white/65 hover:text-white'
                        }`}
                      >
                        Home Screen (Active)
                      </button>
                      <button
                        onClick={() => updateSettings({ targetEnvironment: 'lock' })}
                        className={`px-3 py-1 rounded-lg transition-all ${
                          settings.targetEnvironment === 'lock'
                            ? 'bg-white/25 text-white font-medium'
                            : 'text-white/65 hover:text-white'
                        }`}
                      >
                        Lock Screen (Synced)
                      </button>
                    </div>
                  </div>

                  {/* Typography & Font Pairing Card */}
                  <div className="studio-card rounded-2xl p-4 flex flex-col gap-3.5">
                    <div className="flex items-center justify-between">
                      <div className="text-[12.5px] font-semibold text-white">
                        Typography & Font Pairing
                      </div>
                      <button
                        onClick={handleUploadFont}
                        className="text-[10.5px] flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/12 hover:bg-white/22 border border-white/20 transition-colors"
                      >
                        <Upload size={11} /> Load .TTF / .WOFF2
                      </button>
                    </div>

                    <div className="flex items-center gap-2.5 text-[11.5px]">
                      <span className="text-white/75 w-20 shrink-0">Font Family</span>
                      <select
                        value={settings.serifFont}
                        onChange={e => updateSettings({ serifFont: e.target.value })}
                        className="flex-1 bg-white/12 border border-white/20 rounded-lg px-2.5 py-1.5 text-white outline-none text-[11.5px]"
                      >
                        {allSerifOptions.map(f => (
                          <option key={f.value} value={f.value} className="bg-[#231946] text-white">
                            {f.label}
                          </option>
                        ))}
                      </select>
                      <span className="text-white/50">/</span>
                      <select
                        value={settings.activeFont}
                        onChange={e => updateSettings({ activeFont: e.target.value })}
                        className="flex-1 bg-white/12 border border-white/20 rounded-lg px-2.5 py-1.5 text-white outline-none text-[11.5px]"
                      >
                        {allSansOptions.map(f => (
                          <option key={f.value} value={f.value} className="bg-[#231946] text-white">
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 3 Sliders */}
                    <div className="grid grid-cols-3 gap-4 pt-1">
                      <div>
                        <div className="text-[10.5px] text-white/75 mb-1.5 flex justify-between">
                          <span>Flowing Text Speed</span>
                          <span>{settings.flowingTextSpeed.toFixed(1)}x</span>
                        </div>
                        <input
                          type="range"
                          min="0.4"
                          max="2.5"
                          step="0.1"
                          value={settings.flowingTextSpeed}
                          onChange={e =>
                            updateSettings({ flowingTextSpeed: parseFloat(e.target.value) })
                          }
                          className="studio-slider w-full"
                        />
                      </div>

                      <div>
                        <div className="text-[10.5px] text-white/75 mb-1.5 flex justify-between">
                          <span>Text Scale & Fluidity</span>
                          <span>{Math.round(settings.textScale * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min="0.8"
                          max="1.25"
                          step="0.05"
                          value={settings.textScale}
                          onChange={e => updateSettings({ textScale: parseFloat(e.target.value) })}
                          className="studio-slider w-full"
                        />
                      </div>

                      <div>
                        <div className="text-[10.5px] text-white/75 mb-1.5 flex justify-between">
                          <span>Font Weight ({settings.fontWeight})</span>
                        </div>
                        <input
                          type="range"
                          min="300"
                          max="600"
                          step="100"
                          value={settings.fontWeight}
                          onChange={e =>
                            updateSettings({ fontWeight: parseInt(e.target.value, 10) })
                          }
                          className="studio-slider w-full"
                        />
                      </div>
                    </div>

                    {/* Live Font Pairing Implementation Preview */}
                    <div className="rounded-xl bg-black/25 border border-white/15 p-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-[9.5px] uppercase tracking-wider text-purple-200/75 mb-0.5">
                          Live Pairing Preview ({Math.round(settings.textScale * 100)}% scale · {settings.fontWeight} weight)
                        </div>
                        <div
                          style={{
                            fontFamily: `"${settings.serifFont}", Georgia, serif`,
                            fontWeight: settings.fontWeight,
                            fontSize: `${Math.round(14 * settings.textScale)}px`
                          }}
                          className="text-white/95 truncate"
                        >
                          'The only limit to our realization...'
                        </div>
                      </div>
                      <div
                        style={{
                          fontFamily: settings.activeFont || 'Inter',
                          fontWeight: settings.fontWeight
                        }}
                        className="text-right shrink-0 border-l border-white/15 pl-3"
                      >
                        <div className="text-base leading-none text-white">12:06</div>
                        <div className="text-[9px] tracking-widest text-white/65 mt-0.5">UI / NOTES</div>
                      </div>
                    </div>
                  </div>

                  {/* Drag & Physics Behavior Card */}
                  <div
                    ref={dragSectionRef}
                    className={`studio-card rounded-2xl p-4 flex flex-col gap-3 transition-all ${
                      studioSidebar === 'drag-physics' ? 'ring-1 ring-white/50' : ''
                    }`}
                  >
                    <div className="text-[12.5px] font-semibold text-white">
                      Drag & Physics Behavior
                    </div>

                    <div className="grid grid-cols-2 gap-x-8 gap-y-2.5 text-[11.5px]">
                      <div className="flex items-center justify-between">
                        <span className="text-white/85">Enable Drag-to-Move</span>
                        <ToggleSwitch
                          checked={settings.enableDrag}
                          onChange={() => updateSettings({ enableDrag: !settings.enableDrag })}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-white/85">Ghost-Line Hover Mode</span>
                        <ToggleSwitch
                          checked={settings.ghostLineHover}
                          onChange={() =>
                            updateSettings({ ghostLineHover: !settings.ghostLineHover })
                          }
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-white/85">Snap-to-Grid ({settings.gridSize}px)</span>
                        <ToggleSwitch
                          checked={settings.snapToGrid}
                          onChange={() => updateSettings({ snapToGrid: !settings.snapToGrid })}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-white/85">Auto Click-Through when Idle</span>
                        <ToggleSwitch
                          checked={settings.autoClickThrough}
                          onChange={() =>
                            updateSettings({ autoClickThrough: !settings.autoClickThrough })
                          }
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-white/85">Edge Docking</span>
                        <ToggleSwitch
                          checked={settings.edgeDocking}
                          onChange={() => updateSettings({ edgeDocking: !settings.edgeDocking })}
                        />
                      </div>
                      <div className="flex items-center justify-end">
                        <button
                          onClick={() => {
                            resetWidgetLayout();
                            notify('Widget positions reset to default layout');
                          }}
                          className="text-[11px] text-purple-200 hover:text-white underline"
                        >
                          Reset Default Positions
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Performance & Battery Optimization Card */}
                  <div
                    ref={perfSectionRef}
                    className={`studio-card rounded-2xl p-4 flex flex-col gap-3 transition-all ${
                      studioSidebar === 'performance' ? 'ring-1 ring-white/50' : ''
                    }`}
                  >
                    <div className="text-[12.5px] font-semibold text-white">
                      Performance & Battery Optimization
                    </div>

                    <div className="grid grid-cols-2 gap-x-8 text-[11.5px]">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-white/90">Pause in Fullscreen Apps</div>
                          <div className="text-[10px] text-white/55">
                            {settings.pauseFullscreen ? 'ON' : 'OFF'}
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={settings.pauseFullscreen}
                          onChange={() =>
                            updateSettings({ pauseFullscreen: !settings.pauseFullscreen })
                          }
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-white/90">Battery Saver Mode</div>
                          <div className="text-[10px] text-white/55">30 FPS on unplugged</div>
                        </div>
                        <ToggleSwitch
                          checked={settings.batterySaver}
                          onChange={() => updateSettings({ batterySaver: !settings.batterySaver })}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Live Layout & Lock Screen Preview */}
                <div className="w-[228px] shrink-0 studio-card rounded-2xl p-4 flex flex-col gap-3.5 h-fit">
                  <div className="flex items-center justify-between">
                    <div className="text-[12px] font-semibold text-white">
                      Live Layout Preview
                    </div>
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/15 text-purple-200">
                      Real-time
                    </span>
                  </div>

                  <StudioLivePreview
                    environment="home"
                    compact
                    showPhysicsGuides
                    title="Home Screen"
                    subtitle="(Desktop Live · Active Layout)"
                    onClick={() => updateSettings({ targetEnvironment: 'home' })}
                  />

                  <StudioLivePreview
                    environment="lock"
                    compact
                    title="Windows Lock Screen"
                    subtitle="(Pre-login Sync · Click to Export)"
                    onClick={handleCaptureLockScreen}
                  />

                  <div className="text-[10px] text-white/60 border-t border-white/10 pt-2 leading-snug">
                    {settings.snapToGrid ? '• Grid dots = 16px Snap active' : '• Free-form drag active'}
                    <br />
                    {settings.ghostLineHover ? '• Dashed guides = Ghost-Line ON' : '• Ghost-Line guides OFF'}
                  </div>
                </div>
              </div>
            )}

            {/* TYPOGRAPHY & QUOTES TAB */}
            {studioTab === 'typography' && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">Typography & Quotes</h2>
                    <p className="text-xs text-white/65">
                      Manage custom .ttf/.woff2 fonts and desktop quote rotation
                    </p>
                  </div>
                  <button
                    onClick={handleUploadFont}
                    className="px-3 py-1.5 rounded-xl bg-white/18 hover:bg-white/25 border border-white/25 text-xs font-medium flex items-center gap-1.5"
                  >
                    <Upload size={13} /> Import Custom Font
                  </button>
                </div>

                {/* Live Typography Implementation Preview */}
                <div className="studio-card rounded-2xl p-3.5 flex items-center gap-4">
                  <div className="w-[210px] shrink-0">
                    <StudioLivePreview environment="home" compact />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <div className="text-[10px] uppercase tracking-wider text-purple-200/80 font-semibold">
                      Implementation Preview
                    </div>
                    <div
                      style={{
                        fontFamily: `"${settings.serifFont}", Georgia, serif`,
                        fontWeight: settings.fontWeight,
                        fontSize: `${Math.round(16 * settings.textScale)}px`
                      }}
                      className="text-white leading-snug"
                    >
                      {(quotes[activeQuoteIndex % Math.max(1, quotes.length)] || quotes[0])?.text}
                    </div>
                    <div
                      style={{ fontFamily: settings.activeFont || 'Inter' }}
                      className="text-[11px] text-white/70"
                    >
                      UI Font: <span className="text-white">{settings.activeFont}</span> · Serif:{' '}
                      <span className="text-white">{settings.serifFont}</span> · Auto-rotate every{' '}
                      {Math.round(24 / Math.max(0.4, settings.flowingTextSpeed))}s
                    </div>
                  </div>
                </div>

                {/* Custom Fonts Loaded */}
                {settings.customFonts.length > 0 && (
                  <div className="studio-card rounded-2xl p-4">
                    <div className="text-xs font-semibold mb-2">Imported Custom Fonts</div>
                    <div className="flex flex-wrap gap-2">
                      {settings.customFonts.map(cf => (
                        <button
                          key={cf.name}
                          onClick={() => updateSettings({ activeFont: cf.name })}
                          style={{ fontFamily: cf.name }}
                          className={`px-3 py-1.5 rounded-xl border text-xs ${
                            settings.activeFont === cf.name
                              ? 'bg-white/25 border-white/60'
                              : 'bg-white/5 border-white/15'
                          }`}
                        >
                          {cf.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Add Quote */}
                <div className="studio-card rounded-2xl p-4 flex flex-col gap-2.5">
                  <div className="text-xs font-semibold">Add Custom Quote</div>
                  <input
                    value={newQuoteText}
                    onChange={e => setNewQuoteText(e.target.value)}
                    placeholder="Enter inspirational or focus quote..."
                    className="w-full bg-black/20 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                  <div className="flex gap-2">
                    <input
                      value={newQuoteAuthor}
                      onChange={e => setNewQuoteAuthor(e.target.value)}
                      placeholder="Author"
                      className="flex-1 bg-black/20 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white outline-none"
                    />
                    <input
                      value={newQuoteCat}
                      onChange={e => setNewQuoteCat(e.target.value)}
                      placeholder="Subtitle (e.g. Daily Focus)"
                      className="flex-1 bg-black/20 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white outline-none"
                    />
                    <button
                      onClick={() => {
                        addQuote(newQuoteText, newQuoteAuthor, newQuoteCat);
                        setNewQuoteText('');
                        setNewQuoteAuthor('');
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-white/22 hover:bg-white/30 text-xs font-semibold flex items-center gap-1"
                    >
                      <Plus size={13} /> Add
                    </button>
                  </div>
                </div>

                {/* Quotes List */}
                <div className="studio-card rounded-2xl p-4 flex flex-col gap-2">
                  <div className="text-xs font-semibold mb-1">Active Quotes Library</div>
                  {filteredQuotes.map((q, idx) => (
                    <div
                      key={q.id}
                      onClick={() => setActiveQuoteIndex(idx)}
                      className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between transition-all ${
                        idx === activeQuoteIndex
                          ? 'bg-white/18 border-white/45'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <div>
                        <div
                          className="text-sm text-white"
                          style={{ fontFamily: `"${settings.serifFont}", Georgia, serif` }}
                        >
                          {q.text}
                        </div>
                        <div className="text-[11px] text-white/60 mt-0.5">
                          — {q.author} · {q.category}
                        </div>
                      </div>
                      {quotes.length > 1 && (
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            deleteQuote(q.id);
                          }}
                          className="p-1.5 rounded-lg hover:bg-rose-500/25 text-white/60 hover:text-rose-200"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FOCUS & NOTES TAB */}
            {studioTab === 'focus' && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">Desktop Notes & Daily Focus</h2>
                    <p className="text-xs text-white/65">
                      Create animated note icons on your desktop or export backups
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        addNote(180, 220);
                        setStudioOpen(false);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white/22 hover:bg-white/30 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Plus size={13} /> New Note Icon
                    </button>
                    <button
                      onClick={() => window.electronAPI?.exportNotes('markdown')}
                      className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs flex items-center gap-1.5"
                    >
                      <Download size={13} /> Export .MD
                    </button>
                  </div>
                </div>

                {/* Visible Widgets Toggles + Live Layout Preview */}
                <div className="studio-card rounded-2xl p-4 flex gap-4 items-center">
                  <div className="flex-1">
                    <div className="text-xs font-semibold mb-2.5">Active Desktop Widgets</div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {(
                        [
                          ['music', 'Music Visualizer'],
                          ['clock', 'Clock & Weather'],
                          ['quote', 'Editorial Quote'],
                          ['focus', 'Daily Focus Card'],
                          ['search', 'Command Search Bar'],
                          ['taskbar', 'Taskbar & Apps Dock']
                        ] as const
                      ).map(([key, label]) => (
                        <div
                          key={key}
                          className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/15"
                        >
                          <span className="text-[11px]">{label}</span>
                          <ToggleSwitch
                            checked={widgets[key].visible}
                            onChange={() => toggleWidgetVisibility(key)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="w-[210px] shrink-0">
                    <StudioLivePreview
                      environment="home"
                      compact
                      title="Widget Layout Preview"
                      subtitle="Updates as you toggle"
                    />
                  </div>
                </div>

                {/* Notes Icons Manager */}
                <div className="studio-card rounded-2xl p-4 flex flex-col gap-2">
                  <div className="text-xs font-semibold mb-1">
                    Desktop Note Icons ({notes.length})
                  </div>
                  {notes.map(n => (
                    <div
                      key={n.id}
                      className="p-3 rounded-xl bg-white/5 border border-white/15 flex items-center justify-between"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="text-xs font-semibold text-white truncate">{n.title}</div>
                        <div className="text-[11px] text-white/60 truncate">{n.content}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            setStudioOpen(false);
                            setActiveNote(n.id);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px]"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteNote(n.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/25 text-white/60 hover:text-rose-200"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* LOCK SCREEN SYNC TAB */}
            {studioTab === 'lockscreen' && (
              <div className="flex flex-col gap-4">
                <div>
                  <h2 className="text-lg font-semibold">Windows Lock Screen Sync</h2>
                  <p className="text-xs text-white/65">
                    Synchronize typography, quote styling, and capture a lock screen background snapshot
                  </p>
                </div>

                <div className="studio-card rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold">Sync Widgets with Lock Screen</div>
                    <div className="text-[11px] text-white/60">
                      Automatically mirrors clock, weather, and quote layout across environments
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={settings.lockScreenSync}
                    onChange={() => updateSettings({ lockScreenSync: !settings.lockScreenSync })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="studio-card rounded-2xl p-4">
                    <StudioLivePreview
                      environment="home"
                      title="Active Desktop Live Canvas"
                      subtitle="Interactive Widgets + Notes"
                    />
                  </div>
                  <div className="studio-card rounded-2xl p-4 flex flex-col justify-between gap-3">
                    <StudioLivePreview
                      environment="lock"
                      title="Windows Lock Screen Preview"
                      subtitle="Synced Typography & Clock"
                    />
                    <button
                      onClick={handleCaptureLockScreen}
                      className="w-full py-2 rounded-xl bg-white/22 hover:bg-white/30 text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Camera size={13} /> Export Lock Screen Wallpaper (.PNG)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SYSTEM SETTINGS & WALLPAPERS TAB */}
            {studioTab === 'system' && (
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold">Live Wallpaper & Windows Integration</h2>
                    <p className="text-xs text-white/65">
                      Live visual implementation preview updates as you change wallpaper, taskbar, or window layers
                    </p>
                  </div>
                </div>

                {/* Top Live Implementation Preview Banner */}
                <div className="studio-card rounded-2xl p-3.5 flex items-center gap-4">
                  <div className="w-[235px] shrink-0">
                    <StudioLivePreview
                      environment="home"
                      compact
                      showAppOverlaySample
                      showPhysicsGuides
                    />
                  </div>
                  <div className="flex-1 text-xs flex flex-col gap-1.5">
                    <div className="text-[10px] uppercase tracking-wider text-purple-200/80 font-semibold">
                      Current Desktop Implementation
                    </div>
                    <div className="text-white/90">
                      • <b>Wallpaper:</b> {WALLPAPER_PRESETS.find(w => w.id === settings.wallpaperPreset)?.name} ({settings.wallpaperSpeed.toFixed(1)}x)
                    </div>
                    <div className="text-white/90">
                      • <b>Layer:</b> {settings.desktopMode === 'background' ? 'Background Layer (behind apps, Windows taskbar free)' : settings.desktopMode === 'workerw' ? 'WorkerW (pinned behind desktop icons)' : 'Standard Floating Window'}
                    </div>
                    <div className="text-white/90">
                      • <b>Taskbar Dock:</b> {settings.taskbarMode} · <b>App Dimming:</b> {settings.dimBehindExternalApps ? 'ON' : 'OFF'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {WALLPAPER_PRESETS.map(p => (
                    <button
                      key={p.id}
                      onClick={() => updateSettings({ wallpaperPreset: p.id as any })}
                      className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                        settings.wallpaperPreset === p.id
                          ? 'bg-white/20 border-white/55'
                          : 'bg-white/5 border-white/15 hover:bg-white/10'
                      }`}
                    >
                      <div
                        className="w-12 h-9 rounded-lg border border-white/25 shrink-0"
                        style={{ background: PRESET_SWATCHES[p.id] }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="truncate">{p.name}</span>
                          {settings.wallpaperPreset === p.id && <Check size={13} className="shrink-0" />}
                        </div>
                        <div className="text-[10.5px] text-white/60 mt-0.5 truncate">{p.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>

                {settings.wallpaperPreset === 'video' && (
                  <div className="studio-card rounded-xl p-3 flex items-center justify-between text-xs">
                    <span className="truncate pr-3 text-white/80">
                      {settings.wallpaperVideoPath || 'No local MP4/WebM selected'}
                    </span>
                    <button
                      onClick={handleSelectVideo}
                      className="px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 flex items-center gap-1.5 shrink-0"
                    >
                      <FolderOpen size={13} /> Browse Video
                    </button>
                  </div>
                )}

                {settings.wallpaperPreset === 'custom_url' && (
                  <div className="studio-card rounded-xl p-3 flex flex-col gap-1.5 text-xs">
                    <label className="text-white/75">Custom Web Shader URL</label>
                    <input
                      value={settings.wallpaperCustomUrl || ''}
                      onChange={e => updateSettings({ wallpaperCustomUrl: e.target.value })}
                      placeholder="https://..."
                      className="bg-black/25 border border-white/20 rounded-lg px-2.5 py-1.5 text-white outline-none"
                    />
                  </div>
                )}

                {/* Wallpaper Speed & Weather Customization */}
                <div className="studio-card rounded-2xl p-4 grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <div className="flex justify-between text-white/80 mb-1.5">
                      <span>Wallpaper Animation Speed</span>
                      <span>{settings.wallpaperSpeed.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0.2"
                      max="2.5"
                      step="0.1"
                      value={settings.wallpaperSpeed}
                      onChange={e => updateSettings({ wallpaperSpeed: parseFloat(e.target.value) })}
                      className="studio-slider w-full"
                    />
                  </div>

                  <div>
                    <div className="text-white/80 mb-1">Weather / Sunset Status Line</div>
                    <input
                      value={settings.weatherText}
                      onChange={e => updateSettings({ weatherText: e.target.value })}
                      className="w-full bg-black/25 border border-white/20 rounded-lg px-2.5 py-1 text-xs text-white outline-none"
                    />
                  </div>
                </div>

                {/* Windows Desktop Layer Mode */}
                <div className="studio-card rounded-2xl p-4 flex flex-col gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-white">Windows Desktop Layer & Taskbar Behavior</div>
                    <div className="text-[11px] text-white/60 mt-0.5">
                      Run behind active applications without covering the taskbar, or pin into Windows WorkerW
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleSetDesktopMode('background')}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        settings.desktopMode === 'background'
                          ? 'bg-white/25 border-white/60'
                          : 'bg-white/5 border-white/15 hover:bg-white/15'
                      }`}
                    >
                      <div className="h-7 rounded-md bg-black/25 border border-white/15 mb-2 p-1 flex flex-col justify-between">
                        <div className="w-8 h-1.5 rounded-xs bg-sky-300/70 self-center" />
                        <div className="w-full h-1 rounded-xs bg-purple-400/75" />
                      </div>
                      <div className="font-semibold">Background Layer</div>
                      <div className="text-[10px] text-white/60 mt-0.5">Behind apps · Taskbar free</div>
                    </button>
                    <button
                      onClick={() => handleSetDesktopMode('workerw')}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        settings.desktopMode === 'workerw'
                          ? 'bg-white/25 border-white/60'
                          : 'bg-white/5 border-white/15 hover:bg-white/15'
                      }`}
                    >
                      <div className="h-7 rounded-md bg-black/25 border border-white/15 mb-2 p-1 flex items-center gap-1">
                        <div className="w-1.5 h-1.5 rounded-xs bg-white/80" />
                        <div className="w-1.5 h-1.5 rounded-xs bg-white/80" />
                        <div className="flex-1 h-2 rounded-xs bg-purple-400/50" />
                      </div>
                      <div className="font-semibold">WorkerW Wallpaper</div>
                      <div className="text-[10px] text-white/60 mt-0.5">Behind desktop icons</div>
                    </button>
                    <button
                      onClick={() => handleSetDesktopMode('floating')}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        settings.desktopMode === 'floating'
                          ? 'bg-white/25 border-white/60'
                          : 'bg-white/5 border-white/15 hover:bg-white/15'
                      }`}
                    >
                      <div className="h-7 rounded-md bg-black/25 border border-white/15 mb-2 p-1 flex items-center justify-center">
                        <div className="w-10 h-3.5 rounded-xs bg-purple-300/80 border border-white/50" />
                      </div>
                      <div className="font-semibold">Standard Window</div>
                      <div className="text-[10px] text-white/60 mt-0.5">Foreground editing</div>
                    </button>
                  </div>
                </div>

                {/* Adaptive Taskbar & Apps Dock Mode */}
                <div className="studio-card rounded-2xl p-4 flex flex-col gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-white">Adaptive Taskbar & Apps Dock</div>
                    <div className="text-[11px] text-white/60 mt-0.5">
                      Auto-adapts to Windows taskbar so they never collide or duplicate the system clock
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {(
                      [
                        ['auto', 'Adaptive (Auto)', 'Compact when Win bar visible'],
                        ['compact', 'Compact Dock', 'Floating corner pills'],
                        ['full', 'Full Taskbar', 'Edge-to-edge bar'],
                        ['hidden', 'Hidden', 'Minimal wallpaper only']
                      ] as const
                    ).map(([id, label, desc]) => (
                      <button
                        key={id}
                        onClick={() => {
                          updateSettings({ taskbarMode: id });
                          notify(`Taskbar mode: ${label}`);
                        }}
                        className={`p-2 rounded-xl border text-left transition-all ${
                          settings.taskbarMode === id
                            ? 'bg-white/25 border-white/60'
                            : 'bg-white/5 border-white/15 hover:bg-white/15'
                        }`}
                      >
                        <div className="h-6 rounded-md bg-black/25 border border-white/15 mb-1.5 relative overflow-hidden">
                          {id === 'compact' || id === 'auto' ? (
                            <>
                              <span className="absolute bottom-1 left-1 w-3 h-1.5 rounded-xs bg-purple-300/85" />
                              <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-4 h-1.5 rounded-full bg-white/60" />
                              <span className="absolute bottom-1 right-1 w-2.5 h-1.5 rounded-xs bg-purple-300/85" />
                            </>
                          ) : id === 'full' ? (
                            <span className="absolute inset-x-0 bottom-0 h-2 bg-purple-300/80" />
                          ) : (
                            <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-4 h-1.5 rounded-full bg-white/55" />
                          )}
                        </div>
                        <div className="font-semibold text-[11px]">{label}</div>
                        <div className="text-[10px] text-white/60 mt-0.5">{desc}</div>
                      </button>
                    ))}
                  </div>

                  <div className="pt-2.5 border-t border-white/15 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-medium text-white">
                        Hide Windows Taskbar while DeskCanvas Runs
                      </div>
                      <div className="text-[11px] text-white/60 mt-0.5">
                        Replaces Windows taskbar with DeskCanvas always-on-top taskbar & quick settings; automatically restored when exiting
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={Boolean(settings.hideWindowsTaskbar)}
                      onChange={() => {
                        const next = !settings.hideWindowsTaskbar;
                        updateSettings({ hideWindowsTaskbar: next });
                        notify(
                          next
                            ? 'Windows taskbar hidden — DeskCanvas taskbar active'
                            : 'Windows taskbar restored'
                        );
                      }}
                    />
                  </div>
                </div>

                {/* Running Applications Switcher */}
                <div className="studio-card rounded-2xl p-4 flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-white">
                      Active Workspace & Running Windows ({runningWindows.length})
                    </div>
                    <button
                      onClick={() => refreshSystemItems()}
                      className="text-[11px] text-purple-200 hover:text-white underline"
                    >
                      Refresh
                    </button>
                  </div>
                  {runningWindows.length === 0 ? (
                    <div className="text-[11px] text-white/55">No external windows detected.</div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                      {runningWindows.map(w => (
                        <button
                          key={w.hwnd}
                          onClick={() => window.electronAPI?.focusRunningWindow(w.hwnd)}
                          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] truncate max-w-[220px]"
                          title={w.title}
                        >
                          {w.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Launch on Windows Startup */}
                <div className="studio-card rounded-2xl p-4 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-white">Start DeskCanvas with Windows</div>
                    <div className="text-[11px] text-white/60 mt-0.5">
                      Automatically launch live wallpaper & desktop notes when signing into Windows
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={Boolean(settings.openAtLogin)}
                    onChange={async () => {
                      const next = !settings.openAtLogin;
                      updateSettings({ openAtLogin: next });
                      await window.electronAPI?.setOpenAtLogin(next);
                      notify(next ? 'Enabled Windows startup launch' : 'Disabled Windows startup launch');
                    }}
                  />
                </div>

                {/* App Launch Transition & Ambient Backdrop */}
                <div className="studio-card rounded-2xl p-4 flex flex-col gap-3 text-xs">
                  <div className="font-semibold text-white">App Transition & Focus Ambiance</div>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-white/90">Smooth App Launch Transitions</div>
                        <div className="text-[10px] text-white/55">Frosted bloom card when opening apps</div>
                      </div>
                      <ToggleSwitch
                        checked={Boolean(settings.smoothAppTransitions)}
                        onChange={() =>
                          updateSettings({ smoothAppTransitions: !settings.smoothAppTransitions })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-white/90">Dim Desktop Behind Open Apps</div>
                        <div className="text-[10px] text-white/55">Soften canvas while working in apps</div>
                      </div>
                      <ToggleSwitch
                        checked={Boolean(settings.dimBehindExternalApps)}
                        onChange={() =>
                          updateSettings({ dimBehindExternalApps: !settings.dimBehindExternalApps })
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Diagnostics, Compatibility & Maintenance */}
                <div className="studio-card rounded-2xl p-4 flex flex-col gap-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-white">
                      System Diagnostics, Recovery & Maintenance
                    </div>
                    <button
                      onClick={async () => {
                        const d = await window.electronAPI?.getDiagnostics();
                        if (d) setDiagnostics(d);
                      }}
                      className="text-[11px] text-purple-200 hover:text-white underline"
                    >
                      Refresh Diagnostics
                    </button>
                  </div>

                  {diagnostics && (
                    <div className="grid grid-cols-3 gap-2 text-[11px] text-white/80 bg-black/20 p-3 rounded-xl border border-white/10">
                      <div>
                        <span className="text-white/50">OS:</span> {diagnostics.osLabel}
                      </div>
                      <div>
                        <span className="text-white/50">Displays:</span> {diagnostics.displayCount} ({diagnostics.primaryResolution} @ {diagnostics.dpiScale}x)
                      </div>
                      <div>
                        <span className="text-white/50">Memory RSS:</span> {diagnostics.memoryMb} MB
                      </div>
                      <div>
                        <span className="text-white/50">Theme:</span> {diagnostics.osDarkTheme ? 'Windows Dark' : 'Windows Light'}
                      </div>
                      <div>
                        <span className="text-white/50">Power:</span> {diagnostics.onBattery ? 'On Battery' : 'AC Power'}
                      </div>
                      <div>
                        <span className="text-white/50">Runtime:</span> Electron {diagnostics.versions?.electron}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={async () => {
                        const ok = await restoreFromBackup();
                        notify(ok ? 'Restored workspace from rolling backup' : 'No backup snapshot available yet');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15"
                    >
                      Rollback to Last Backup
                    </button>
                    <button
                      onClick={async () => {
                        await window.electronAPI?.clearCaches();
                        notify('Cleared app & icon caches');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15"
                    >
                      Clear Caches
                    </button>
                    <button
                      onClick={async () => {
                        const res = await window.electronAPI?.checkUpdates();
                        if (res) setUpdateStatus(res.message);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20"
                    >
                      Check for Updates
                    </button>
                  </div>

                  {updateStatus && (
                    <div className="text-[11px] text-purple-200">{updateStatus}</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
