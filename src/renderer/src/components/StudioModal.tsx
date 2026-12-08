import React, { useState } from 'react';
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
  Camera
} from 'lucide-react';
import { useNoteStore } from '../store/useNoteStore';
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

const MiniPreviewCard: React.FC<{
  title: string;
  subtitle: string;
  preset: string;
  onClick?: () => void;
}> = ({ title, subtitle, preset, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full text-center group focus:outline-none"
  >
    <div
      className="relative w-full h-[106px] rounded-xl overflow-hidden border border-white/25 shadow-lg group-hover:border-white/55 transition-all"
      style={{
        background:
          preset === 'matrix'
            ? 'linear-gradient(180deg, #041c14 0%, #02090c 100%)'
            : preset === 'synthwave'
            ? 'linear-gradient(180deg, #250b48 0%, #ff1e7a 58%, #090319 100%)'
            : 'linear-gradient(180deg, #8b47d6 0%, #cc72e8 54%, #252673 76%, #0b0e2e 100%)'
      }}
    >
      {/* Mini mountain silhouette */}
      <svg viewBox="0 0 200 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
        <path d="M0,72 L28,48 L56,56 L92,66 L140,42 L176,34 L200,48 L200,100 L0,100 Z" fill="#2a2470" opacity="0.85" />
        <path d="M0,80 Q45,76 85,96 L115,96 Q155,74 200,80 L200,100 L0,100 Z" fill="#0b0e2e" />
      </svg>
      <div className="relative z-10 flex flex-col items-center justify-center h-full pb-2">
        <div className="text-[20px] font-light leading-none text-white drop-shadow">12:06</div>
        <div className="text-[7px] tracking-[0.22em] text-white/85 mt-1">THURSDAY</div>
        <div className="text-[5px] text-white/65 mt-0.5">APRIL 20, 2023</div>
      </div>
    </div>
    <div className="mt-2 text-[11px] font-semibold text-white">{title}</div>
    <div className="text-[10px] text-white/60">{subtitle}</div>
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
    runningWindows,
    refreshSystemItems
  } = useNoteStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [newQuoteText, setNewQuoteText] = useState('');
  const [newQuoteAuthor, setNewQuoteAuthor] = useState('');
  const [newQuoteCat, setNewQuoteCat] = useState('Daily Focus');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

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

          <div className="w-14 text-right text-[10px] text-purple-200/80">
            {statusMessage ? 'Saved' : ''}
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

                    {/* Live Preview Quote */}
                    <div
                      style={{
                        fontFamily: `"${settings.serifFont}", Georgia, serif`,
                        fontWeight: settings.fontWeight
                      }}
                      className="text-[15px] text-white/95 pt-1"
                    >
                      'The only limit to our realization...'
                    </div>
                  </div>

                  {/* Drag & Physics Behavior Card */}
                  <div className="studio-card rounded-2xl p-4 flex flex-col gap-3">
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
                  <div className="studio-card rounded-2xl p-4 flex flex-col gap-3">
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

                {/* Right Column: Layout & Lock Screen Preview */}
                <div className="w-[218px] shrink-0 studio-card rounded-2xl p-4 flex flex-col gap-4 h-fit">
                  <div className="text-[12px] font-semibold text-white">
                    Layout & Lock Screen Preview
                  </div>

                  <MiniPreviewCard
                    title="Home Screen"
                    subtitle="(Desktop Live)"
                    preset={settings.wallpaperPreset}
                    onClick={() => updateSettings({ targetEnvironment: 'home' })}
                  />

                  <MiniPreviewCard
                    title="Windows Lock Screen"
                    subtitle="(Pre-login Sync)"
                    preset={settings.wallpaperPreset}
                    onClick={handleCaptureLockScreen}
                  />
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

                {/* Visible Widgets Toggles */}
                <div className="studio-card rounded-2xl p-4">
                  <div className="text-xs font-semibold mb-2.5">Active Desktop Widgets</div>
                  <div className="grid grid-cols-3 gap-2.5 text-xs">
                    {(
                      [
                        ['music', 'Music Visualizer'],
                        ['clock', 'Clock & Weather'],
                        ['quote', 'Editorial Quote'],
                        ['focus', 'Daily Focus Card'],
                        ['search', 'Command Search Bar']
                      ] as const
                    ).map(([key, label]) => (
                      <div
                        key={key}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/15"
                      >
                        <span>{label}</span>
                        <ToggleSwitch
                          checked={widgets[key].visible}
                          onChange={() => toggleWidgetVisibility(key)}
                        />
                      </div>
                    ))}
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
                    <MiniPreviewCard
                      title="Active Desktop Live Canvas"
                      subtitle="Interactive Widgets + Notes"
                      preset={settings.wallpaperPreset}
                    />
                  </div>
                  <div className="studio-card rounded-2xl p-4 flex flex-col justify-between gap-3">
                    <MiniPreviewCard
                      title="Windows Lock Screen Preview"
                      subtitle="Synced Typography & Clock"
                      preset={settings.wallpaperPreset}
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
                <div>
                  <h2 className="text-lg font-semibold">Live Wallpaper & Windows Integration</h2>
                  <p className="text-xs text-white/65">
                    Choose an animated wallpaper preset, load custom video, or attach to Windows WorkerW
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {WALLPAPER_PRESETS.map(p => (
                    <button
                      key={p.id}
                      onClick={() => updateSettings({ wallpaperPreset: p.id as any })}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        settings.wallpaperPreset === p.id
                          ? 'bg-white/20 border-white/55'
                          : 'bg-white/5 border-white/15 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>{p.name}</span>
                        {settings.wallpaperPreset === p.id && <Check size={13} />}
                      </div>
                      <div className="text-[11px] text-white/60 mt-0.5">{p.desc}</div>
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
                      <div className="font-semibold">Standard Window</div>
                      <div className="text-[10px] text-white/60 mt-0.5">Foreground editing</div>
                    </button>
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
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
