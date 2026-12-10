import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutGrid,
  Search,
  AppWindow,
  Folder,
  Terminal,
  FileText,
  Calculator,
  Settings,
  Power,
  Sparkles,
  Plus,
  RefreshCw,
  Rocket,
  Layers,
  Minus,
  Square,
  X,
  Pin,
  PinOff,
  Wifi,
  WifiOff,
  Battery,
  BatteryCharging,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Volume2,
  Volume1,
  VolumeX,
  Bluetooth,
  Plane,
  Sun,
  Moon,
  Accessibility,
  Radio,
  Bell,
  BellOff,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Music2
} from 'lucide-react';
import { useNoteStore } from '../store/useNoteStore';
import { QuickSystemStatus, RunningWindowItem, SystemAppEntry, SystemMediaState } from '../types';

const AppIconGlyph: React.FC<{ app: { name: string; category?: string; iconDataUrl?: string }; size?: number }> = ({
  app,
  size = 18
}) => {
  if (app.iconDataUrl) {
    return (
      <img
        src={app.iconDataUrl}
        alt={app.name}
        style={{ width: size, height: size }}
        className="object-contain rounded-sm shrink-0"
      />
    );
  }
  const lower = app.name.toLowerCase();
  if (lower.includes('explorer')) return <Folder size={size} className="text-amber-200 shrink-0" />;
  if (lower.includes('powershell') || lower.includes('command') || lower.includes('terminal')) {
    return <Terminal size={size} className="text-sky-200 shrink-0" />;
  }
  if (lower.includes('calc')) return <Calculator size={size} className="text-emerald-200 shrink-0" />;
  if (lower.includes('notepad') || app.category === 'Document') {
    return <FileText size={size} className="text-purple-200 shrink-0" />;
  }
  if (lower.includes('settings')) return <Settings size={size} className="text-slate-200 shrink-0" />;
  return <Rocket size={size} className="text-purple-200 shrink-0" />;
};

interface HoverPreviewState {
  win: RunningWindowItem;
  anchorX: number;
  thumbnail: string | null;
  loading: boolean;
}

interface TaskbarCtxMenuState {
  x: number;
  y: number;
  win?: RunningWindowItem;
  pinned?: { name: string; path: string };
}

export const DesktopTaskbar: React.FC<{ standalone?: boolean }> = ({ standalone = false }) => {
  const {
    widgets,
    appsMenuOpen,
    setAppsMenuOpen,
    systemApps,
    runningWindows,
    refreshSystemItems,
    setStudioOpen,
    addNote,
    openCanvasApp,
    launchExternalApp,
    focusExternalWindow,
    pinTaskbarApp,
    unpinTaskbarApp,
    wallpaperPaused,
    displayInfo,
    settings,
    updateSettings
  } = useNoteStore();

  const [appSearch, setAppSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'apps' | 'tools' | 'files'>('all');
  const [runningMenuOpen, setRunningMenuOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [quickSettingsOpen, setQuickSettingsOpen] = useState(false);
  const [hiddenTrayOpen, setHiddenTrayOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [hoverPreview, setHoverPreview] = useState<HoverPreviewState | null>(null);
  const [taskbarCtx, setTaskbarCtx] = useState<TaskbarCtxMenuState | null>(null);
  const [restorableHwnds, setRestorableHwnds] = useState<number[]>([]);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [batteryInfo, setBatteryInfo] = useState<{ level: number; charging: boolean } | null>(null);
  const [quickStatus, setQuickStatus] = useState<QuickSystemStatus | null>(null);
  const [quickMedia, setQuickMedia] = useState<SystemMediaState | null>(null);
  const [volSlider, setVolSlider] = useState(50);
  const [brightSlider, setBrightSlider] = useState(80);
  const [resolvedIcons, setResolvedIcons] = useState<Record<string, string>>({});

  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
  );
  const [dateText, setDateText] = useState(() => {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  });

  const hoverTimerRef = useRef<number | null>(null);
  const closeHoverTimerRef = useRef<number | null>(null);
  const volTimerRef = useRef<number | null>(null);
  const brightTimerRef = useRef<number | null>(null);
  const lastSliderEditRef = useRef<number>(0);

  const effectiveMode: 'compact' | 'full' | 'hidden' = useMemo(() => {
    if (widgets.taskbar && !widgets.taskbar.visible) return 'hidden';
    if (settings.taskbarMode === 'hidden') return 'hidden';
    if (standalone) return 'full';
    if (settings.taskbarMode === 'full') return 'full';
    if (settings.taskbarMode === 'compact') return 'compact';
    return displayInfo.taskbarAutoHidden || settings.desktopMode === 'workerw' ? 'full' : 'compact';
  }, [standalone, widgets.taskbar, settings.taskbarMode, settings.desktopMode, displayInfo.taskbarAutoHidden]);

  const anyPopupOpen = Boolean(
    appsMenuOpen ||
      runningMenuOpen ||
      calendarOpen ||
      quickSettingsOpen ||
      hiddenTrayOpen ||
      hoverPreview ||
      taskbarCtx
  );

  const desiredPopupHeight = useMemo(() => {
    if (appsMenuOpen) return 610;
    if (quickSettingsOpen) return 585;
    if (calendarOpen) return 410;
    if (runningMenuOpen) return 400;
    if (taskbarCtx) return 320;
    if (hiddenTrayOpen) return 295;
    if (hoverPreview) return 290;
    return 44;
  }, [
    appsMenuOpen,
    quickSettingsOpen,
    calendarOpen,
    runningMenuOpen,
    taskbarCtx,
    hiddenTrayOpen,
    hoverPreview
  ]);

  useEffect(() => {
    if (!standalone) return;
    window.electronAPI?.setTaskbarPopupOpen?.(anyPopupOpen, desiredPopupHeight);
  }, [standalone, anyPopupOpen, desiredPopupHeight]);

  useEffect(() => {
    if (!standalone) return;
    const onWindowBlur = () => {
      setAppsMenuOpen(false);
      setRunningMenuOpen(false);
      setCalendarOpen(false);
      setQuickSettingsOpen(false);
      setHiddenTrayOpen(false);
      setTaskbarCtx(null);
      setHoverPreview(null);
    };
    window.addEventListener('blur', onWindowBlur);
    return () => window.removeEventListener('blur', onWindowBlur);
  }, [standalone, setAppsMenuOpen]);

  const closeAllFlyouts = () => {
    setAppsMenuOpen(false);
    setRunningMenuOpen(false);
    setCalendarOpen(false);
    setQuickSettingsOpen(false);
    setHiddenTrayOpen(false);
    setTaskbarCtx(null);
  };

  const triggerStudio = (
    tab: 'canvas' | 'typography' | 'focus' | 'lockscreen' | 'system' = 'canvas',
    sidebar:
      | 'dashboard'
      | 'my-canvas'
      | 'quotes'
      | 'daily-focus'
      | 'lock-screen'
      | 'drag-physics'
      | 'performance' = 'my-canvas'
  ) => {
    closeAllFlyouts();
    if (standalone) {
      window.electronAPI?.requestOpenStudio?.();
    } else {
      setStudioOpen(true, tab, sidebar);
    }
  };

  const triggerAddNote = () => {
    if (standalone) {
      window.electronAPI?.requestAddNote?.();
    } else {
      addNote(Math.round(window.innerWidth / 2 - 60), Math.round(window.innerHeight / 2 - 60));
    }
  };

  useEffect(() => {
    if (effectiveMode === 'hidden' || wallpaperPaused) return;
    const interval = setInterval(() => {
      refreshSystemItems();
    }, 3500);
    return () => clearInterval(interval);
  }, [effectiveMode, wallpaperPaused, refreshSystemItems]);

  useEffect(() => {
    if (effectiveMode === 'hidden') return;
    let cancelled = false;
    const pollQuick = async (force = false) => {
      try {
        const res = await window.electronAPI?.getQuickSystemStatus?.(force);
        if (cancelled || !res) return;
        setQuickStatus(res);
        if (Date.now() - lastSliderEditRef.current > 1100) {
          setVolSlider(res.volume);
          setBrightSlider(res.brightness);
        }
      } catch {}
    };
    pollQuick(quickSettingsOpen);
    const interval = setInterval(() => pollQuick(false), quickSettingsOpen ? 2500 : 6000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [effectiveMode, quickSettingsOpen]);

  useEffect(() => {
    if (!quickSettingsOpen) return;
    let cancelled = false;
    const pollMedia = async () => {
      try {
        const res = await window.electronAPI?.getSystemMedia?.();
        if (!cancelled && res) setQuickMedia(res);
      } catch {}
    };
    pollMedia();
    const interval = setInterval(pollMedia, 1800);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [quickSettingsOpen]);

  useEffect(() => {
    const t = setInterval(() => {
      const now = new Date();
      setClockText(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
      setDateText(
        `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(
          2,
          '0'
        )}-${now.getFullYear()}`
      );
    }, 10000);

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    let batRef: any = null;
    const updateBat = () => {
      if (batRef) {
        setBatteryInfo({ level: Math.round(batRef.level * 100), charging: Boolean(batRef.charging) });
      }
    };
    if (typeof (navigator as any).getBattery === 'function') {
      (navigator as any)
        .getBattery()
        .then((b: any) => {
          batRef = b;
          updateBat();
          b.addEventListener('levelchange', updateBat);
          b.addEventListener('chargingchange', updateBat);
        })
        .catch(() => {});
    }

    return () => {
      clearInterval(t);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      if (batRef) {
        batRef.removeEventListener('levelchange', updateBat);
        batRef.removeEventListener('chargingchange', updateBat);
      }
    };
  }, []);

  const pinnedAppsResolved = useMemo(() => {
    const customPinned = settings.pinnedTaskbarApps || [];
    if (customPinned.length > 0) {
      return customPinned.map((p, idx) => {
        const key = p.path.toLowerCase();
        const match = systemApps.find(a => a.path.toLowerCase() === key);
        return {
          id: `pin-${idx}-${p.name}`,
          name: p.name,
          path: p.path,
          iconDataUrl: match?.iconDataUrl || resolvedIcons[key]
        };
      });
    }
    const preferred = [
      'File Explorer',
      'Google Chrome',
      'Microsoft Edge',
      'Visual Studio Code',
      'Windows PowerShell',
      'Notepad'
    ];
    const found: SystemAppEntry[] = [];
    for (const target of preferred) {
      const match = systemApps.find(a => a.name.toLowerCase().includes(target.toLowerCase()));
      if (match && !found.some(f => f.id === match.id)) {
        const iconDataUrl = match.iconDataUrl || resolvedIcons[match.path.toLowerCase()];
        found.push(iconDataUrl ? { ...match, iconDataUrl } : match);
      }
      if (found.length >= 4) break;
    }
    return found.length > 0
      ? found
      : systemApps.slice(0, 4).map(m => ({
          ...m,
          iconDataUrl: m.iconDataUrl || resolvedIcons[m.path.toLowerCase()]
        }));
  }, [settings.pinnedTaskbarApps, systemApps, resolvedIcons]);

  useEffect(() => {
    const missing = pinnedAppsResolved.filter(
      a => a.path && !a.iconDataUrl && !resolvedIcons[a.path.toLowerCase()]
    );
    if (missing.length === 0 || !window.electronAPI?.getAppIcon) return;
    let cancelled = false;
    (async () => {
      const updates: Record<string, string> = {};
      for (const item of missing) {
        const icon = await window.electronAPI!.getAppIcon(item.path);
        if (icon) updates[item.path.toLowerCase()] = icon;
      }
      if (!cancelled && Object.keys(updates).length > 0) {
        setResolvedIcons(prev => ({ ...prev, ...updates }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pinnedAppsResolved, resolvedIcons]);

  const filteredApps = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    return systemApps
      .filter(item => {
        if (categoryFilter === 'apps' && item.category !== 'Installed App') return false;
        if (categoryFilter === 'tools' && item.category !== 'System Tool') return false;
        if (
          categoryFilter === 'files' &&
          item.category !== 'Desktop Item' &&
          item.category !== 'Document'
        ) {
          return false;
        }
        if (!q) return true;
        return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
      })
      .slice(0, 48);
  }, [systemApps, appSearch, categoryFilter]);

  if (effectiveMode === 'hidden') return null;

  const isPinned = (targetPath?: string) => {
    if (!targetPath) return false;
    return (settings.pinnedTaskbarApps || []).some(
      p => p.path.toLowerCase() === targetPath.toLowerCase()
    );
  };

  const handleLaunch = async (item: { name: string; path: string; iconDataUrl?: string }) => {
    setAppsMenuOpen(false);
    await launchExternalApp(item.name, item.path, item.iconDataUrl);
  };

  const handleRunningClick = async (win: RunningWindowItem) => {
    if (win.isActive && !win.isMinimized) {
      await window.electronAPI?.minimizeRunningWindow(win.hwnd);
      setTimeout(() => refreshSystemItems(), 180);
    } else {
      await focusExternalWindow(win.title, win.hwnd);
    }
  };

  const handleCloseWindow = async (hwnd: number) => {
    setHoverPreview(null);
    setTaskbarCtx(null);
    await window.electronAPI?.closeRunningWindow(hwnd);
    setTimeout(() => refreshSystemItems(), 250);
  };

  const handleMaximizeRestore = async (hwnd: number) => {
    await window.electronAPI?.maximizeRunningWindow(hwnd);
    setTimeout(() => refreshSystemItems(), 200);
  };

  const handleMinimizeWindow = async (hwnd: number) => {
    setHoverPreview(null);
    await window.electronAPI?.minimizeRunningWindow(hwnd);
    setTimeout(() => refreshSystemItems(), 180);
  };

  const handleShowDesktop = async () => {
    if (restorableHwnds.length > 0 && runningWindows.every(w => w.isMinimized)) {
      await window.electronAPI?.restoreWindows(restorableHwnds);
      setRestorableHwnds([]);
    } else {
      const minimized = (await window.electronAPI?.minimizeAllWindows()) || [];
      setRestorableHwnds(minimized);
    }
    setTimeout(() => refreshSystemItems(), 220);
  };

  const scheduleHoverPreview = (win: RunningWindowItem, rect: DOMRect) => {
    if (closeHoverTimerRef.current) {
      clearTimeout(closeHoverTimerRef.current);
      closeHoverTimerRef.current = null;
    }
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);

    const anchorX = Math.max(16, Math.min(window.innerWidth - 300, rect.left + rect.width / 2 - 140));
    hoverTimerRef.current = window.setTimeout(async () => {
      setHoverPreview({ win, anchorX, thumbnail: null, loading: true });
      const thumb = await window.electronAPI?.getWindowPreview(win.hwnd, win.title);
      setHoverPreview(prev =>
        prev && prev.win.hwnd === win.hwnd
          ? { ...prev, thumbnail: thumb || null, loading: false }
          : prev
      );
    }, 200);
  };

  const cancelHoverPreview = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    closeHoverTimerRef.current = window.setTimeout(() => {
      setHoverPreview(null);
    }, 180);
  };

  const keepHoverPreview = () => {
    if (closeHoverTimerRef.current) {
      clearTimeout(closeHoverTimerRef.current);
      closeHoverTimerRef.current = null;
    }
  };

  // Calendar grid helper
  const renderCalendarDays = () => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    const cells: React.ReactNode[] = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push(<div key={`empty-${i}`} />);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const isToday =
        today.getFullYear() === year && today.getMonth() === month && today.getDate() === d;
      cells.push(
        <div
          key={d}
          className={`h-6 flex items-center justify-center rounded-lg text-[11px] ${
            isToday ? 'bg-white text-[#2b1b54] font-bold shadow' : 'text-white/85 hover:bg-white/10'
          }`}
        >
          {d}
        </div>
      );
    }
    return cells;
  };

  return (
    <>
      {/* Dismiss Backdrop for Apps / Running / Calendar / Quick Settings / Hidden Tray / Context Popups */}
      {(appsMenuOpen || runningMenuOpen || calendarOpen || quickSettingsOpen || hiddenTrayOpen || taskbarCtx) && (
        <div
          className="fixed inset-0 z-35"
          onClick={closeAllFlyouts}
          onContextMenu={e => {
            e.preventDefault();
            closeAllFlyouts();
          }}
        />
      )}

      {/* Live Hover Aero-Peek Window Preview Card */}
      {hoverPreview && (
        <div
          onMouseEnter={keepHoverPreview}
          onMouseLeave={cancelHoverPreview}
          onClick={e => e.stopPropagation()}
          style={{
            left: `${hoverPreview.anchorX}px`,
            fontFamily: settings.activeFont || 'Inter'
          }}
          className={`fixed z-50 w-[280px] studio-glass rounded-2xl p-2.5 text-white shadow-2xl anim-fade-in ${
            effectiveMode === 'full' ? 'bottom-13' : 'bottom-16'
          }`}
        >
          {/* Preview Header with Close */}
          <div className="flex items-center justify-between gap-2 pb-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <AppIconGlyph
                app={{ name: hoverPreview.win.title, iconDataUrl: hoverPreview.win.iconDataUrl }}
                size={15}
              />
              <span className="text-[11px] font-medium truncate">{hoverPreview.win.title}</span>
            </div>
            <button
              onClick={() => handleCloseWindow(hoverPreview.win.hwnd)}
              className="p-1 rounded-lg hover:bg-rose-500/40 text-white/75 hover:text-white transition-colors shrink-0"
              title="Close Window"
            >
              <X size={12} />
            </button>
          </div>

          {/* Live Thumbnail */}
          <button
            onClick={() => {
              setHoverPreview(null);
              handleRunningClick(hoverPreview.win);
            }}
            className="w-full h-[142px] rounded-xl overflow-hidden bg-black/35 border border-white/15 flex items-center justify-center group"
          >
            {hoverPreview.thumbnail ? (
              <img
                src={hoverPreview.thumbnail}
                alt={hoverPreview.win.title}
                className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform"
              />
            ) : (
              <div className="flex flex-col items-center gap-1.5 text-[11px] text-white/60">
                <AppIconGlyph
                  app={{ name: hoverPreview.win.title, iconDataUrl: hoverPreview.win.iconDataUrl }}
                  size={28}
                />
                <span>
                  {hoverPreview.loading
                    ? 'Capturing live preview...'
                    : hoverPreview.win.isMinimized
                    ? 'Minimized · Click to Restore'
                    : 'Click to Focus Window'}
                </span>
              </div>
            )}
          </button>

          {/* Window Actions */}
          <div className="mt-2 flex items-center justify-between gap-1 text-[10.5px]">
            <button
              onClick={() => {
                setHoverPreview(null);
                focusExternalWindow(hoverPreview.win.title, hoverPreview.win.hwnd);
              }}
              className="flex-1 py-1 rounded-lg bg-white/12 hover:bg-white/22 text-center"
            >
              {hoverPreview.win.isMinimized ? 'Restore' : 'Focus'}
            </button>
            <button
              onClick={() => handleMinimizeWindow(hoverPreview.win.hwnd)}
              className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1"
              title="Minimize"
            >
              <Minus size={11} />
            </button>
            <button
              onClick={() => handleMaximizeRestore(hoverPreview.win.hwnd)}
              className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1"
              title={hoverPreview.win.isMaximized ? 'Restore Size' : 'Maximize'}
            >
              <Square size={10} />
            </button>
            <button
              onClick={() => handleCloseWindow(hoverPreview.win.hwnd)}
              className="px-2 py-1 rounded-lg bg-rose-500/25 hover:bg-rose-500/45 text-rose-100"
              title="Close Window"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Taskbar Item Right-Click Context Menu (Jump List / Window Controls) */}
      {taskbarCtx && (
        <div
          onClick={e => e.stopPropagation()}
          style={{
            left: `${Math.max(12, Math.min(window.innerWidth - 220, taskbarCtx.x))}px`,
            fontFamily: settings.activeFont || 'Inter'
          }}
          className={`fixed z-55 w-[210px] studio-glass rounded-2xl p-1.5 text-xs text-white anim-fade-in ${
            effectiveMode === 'full' ? 'bottom-13' : 'bottom-16'
          }`}
        >
          {taskbarCtx.win && (
            <div className="flex flex-col gap-0.5">
              <div className="px-2.5 py-1 text-[10.5px] font-semibold text-purple-200 truncate border-b border-white/15">
                {taskbarCtx.win.title}
              </div>
              <button
                onClick={() => {
                  const w = taskbarCtx.win!;
                  setTaskbarCtx(null);
                  focusExternalWindow(w.title, w.hwnd);
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left"
              >
                <AppWindow size={12} /> {taskbarCtx.win.isMinimized ? 'Restore' : 'Bring to Front'}
              </button>
              <button
                onClick={() => {
                  const hwnd = taskbarCtx.win!.hwnd;
                  setTaskbarCtx(null);
                  handleMinimizeWindow(hwnd);
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left"
              >
                <Minus size={12} /> Minimize
              </button>
              <button
                onClick={() => {
                  const hwnd = taskbarCtx.win!.hwnd;
                  setTaskbarCtx(null);
                  handleMaximizeRestore(hwnd);
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left"
              >
                <Square size={11} /> {taskbarCtx.win.isMaximized ? 'Restore Size' : 'Maximize'}
              </button>
              {taskbarCtx.win.exePath && (
                <>
                  <button
                    onClick={() => {
                      const exe = taskbarCtx.win!.exePath!;
                      const name = exe.split(/[\\/]/).pop()?.replace(/\.exe$/i, '') || taskbarCtx.win!.title;
                      setTaskbarCtx(null);
                      launchExternalApp(name, exe, taskbarCtx.win?.iconDataUrl);
                    }}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left"
                  >
                    <ExternalLink size={12} /> Open New Window
                  </button>
                  <button
                    onClick={() => {
                      const exe = taskbarCtx.win!.exePath!;
                      const name = exe.split(/[\\/]/).pop()?.replace(/\.exe$/i, '') || taskbarCtx.win!.title;
                      if (isPinned(exe)) unpinTaskbarApp(exe);
                      else pinTaskbarApp(name, exe);
                      setTaskbarCtx(null);
                    }}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left"
                  >
                    {isPinned(taskbarCtx.win.exePath) ? (
                      <>
                        <PinOff size={12} /> Unpin from Taskbar
                      </>
                    ) : (
                      <>
                        <Pin size={12} /> Pin to Taskbar
                      </>
                    )}
                  </button>
                </>
              )}
              <div className="h-px bg-white/15 my-0.5" />
              <button
                onClick={() => handleCloseWindow(taskbarCtx.win!.hwnd)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-rose-500/30 text-rose-200 text-left"
              >
                <X size={12} /> Close Window
              </button>
            </div>
          )}

          {taskbarCtx.pinned && (
            <div className="flex flex-col gap-0.5">
              <div className="px-2.5 py-1 text-[10.5px] font-semibold text-purple-200 truncate border-b border-white/15">
                {taskbarCtx.pinned.name}
              </div>
              <button
                onClick={() => {
                  const p = taskbarCtx.pinned!;
                  setTaskbarCtx(null);
                  launchExternalApp(p.name, p.path);
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left"
              >
                <ExternalLink size={12} /> Open {taskbarCtx.pinned.name}
              </button>
              <button
                onClick={() => {
                  unpinTaskbarApp(taskbarCtx.pinned!.path);
                  setTaskbarCtx(null);
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left"
              >
                <PinOff size={12} /> Unpin from Taskbar
              </button>
            </div>
          )}
        </div>
      )}

      {/* Calendar & System Tray Quick Panel */}
      {calendarOpen && (
        <div
          onClick={e => e.stopPropagation()}
          onContextMenu={e => e.stopPropagation()}
          style={{ fontFamily: settings.activeFont || 'Inter' }}
          className={`fixed right-4 z-50 w-[290px] studio-glass rounded-2xl p-4 text-xs text-white anim-fade-in ${
            effectiveMode === 'full' ? 'bottom-13' : 'bottom-16'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="font-semibold text-sm">
              {calendarMonth.toLocaleDateString([], { month: 'long', year: 'numeric' })}
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() =>
                  setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))
                }
                className="p-1 rounded-lg hover:bg-white/15"
              >
                <ChevronLeft size={13} />
              </button>
              <button
                onClick={() =>
                  setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))
                }
                className="p-1 rounded-lg hover:bg-white/15"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-white/55 mb-1">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">{renderCalendarDays()}</div>

          <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between text-[11px] text-white/80">
            <span className="flex items-center gap-1.5">
              {isOnline ? <Wifi size={12} className="text-emerald-200" /> : <WifiOff size={12} />}
              {isOnline ? 'Connected' : 'Offline'}
            </span>
            {batteryInfo && (
              <span className="flex items-center gap-1">
                {batteryInfo.charging ? (
                  <BatteryCharging size={13} className="text-emerald-200" />
                ) : (
                  <Battery size={13} />
                )}
                {batteryInfo.level}%
              </span>
            )}
          </div>

          <div className="mt-2.5 flex gap-1.5 text-[10.5px]">
            <button
              onClick={() => triggerStudio('system', 'dashboard')}
              className="flex-1 py-1.5 rounded-xl bg-white/12 hover:bg-white/22 text-center"
            >
              System Settings
            </button>
            {!standalone && (
              <button
                onClick={() => {
                  updateSettings({
                    taskbarMode: effectiveMode === 'full' ? 'compact' : 'full'
                  });
                }}
                className="flex-1 py-1.5 rounded-xl bg-white/12 hover:bg-white/22 text-center"
              >
                {effectiveMode === 'full' ? 'Compact Dock' : 'Full Taskbar'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Hidden System Tray Overflow Flyout (^) */}
      {hiddenTrayOpen && (
        <div
          onClick={e => e.stopPropagation()}
          onContextMenu={e => e.stopPropagation()}
          style={{ fontFamily: settings.activeFont || 'Inter' }}
          className={`fixed right-48 z-50 w-[230px] studio-glass rounded-2xl p-2 text-xs text-white anim-fade-in ${
            effectiveMode === 'full' ? 'bottom-13' : 'bottom-16'
          }`}
        >
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/55 border-b border-white/10 mb-1">
            System Tray
          </div>
          <button
            onClick={() => triggerStudio('canvas', 'my-canvas')}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left"
          >
            <Sparkles size={13} className="text-purple-200" /> Open Studio v2.0
          </button>
          <button
            onClick={() => {
              updateSettings({ hideWindowsTaskbar: !settings.hideWindowsTaskbar });
              setHiddenTrayOpen(false);
            }}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left"
          >
            <span className="flex items-center gap-2">
              <Layers size={13} className="text-sky-200" /> Hide Win Taskbar
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/15">
              {settings.hideWindowsTaskbar ? 'ON' : 'OFF'}
            </span>
          </button>
          <button
            onClick={() => {
              updateSettings({ nightLight: !settings.nightLight });
            }}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left"
          >
            <span className="flex items-center gap-2">
              <Sun size={13} className="text-amber-200" /> Night Light
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/15">
              {settings.nightLight ? 'ON' : 'OFF'}
            </span>
          </button>
          <div className="h-px bg-white/15 my-1" />
          <button
            onClick={() => window.electronAPI?.closeApp()}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-rose-500/30 text-rose-200 text-left"
          >
            <Power size={13} /> Exit DeskCanvas
          </button>
        </div>
      )}

      {/* Windows 11-Style Quick Settings & Live Media Control Flyout */}
      {quickSettingsOpen && (
        <div
          onClick={e => e.stopPropagation()}
          onContextMenu={e => e.stopPropagation()}
          style={{ fontFamily: settings.activeFont || 'Inter' }}
          className={`fixed right-4 z-50 w-[340px] max-w-[94vw] flex flex-col gap-2.5 text-xs text-white anim-fade-in ${
            effectiveMode === 'full' ? 'bottom-13' : 'bottom-16'
          }`}
        >
          {/* Top Live Media Card */}
          <div className="studio-glass rounded-2xl p-3.5 shadow-2xl border border-white/20">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[10.5px] font-medium text-white/75 truncate">
                {quickMedia?.available
                  ? quickMedia.source
                  : settings.systemMediaSync
                  ? 'No active system media'
                  : 'DeskCanvas Ambient'}
              </span>
              {quickMedia && quickMedia.sessions.length > 0 && (
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-[195px]">
                  {quickMedia.sessions.map(s => {
                    const isActive =
                      quickMedia.source === s.source &&
                      (!quickMedia.title || !s.title || quickMedia.title === s.title);
                    return (
                      <button
                        key={`${s.rawSource}-${s.index}`}
                        onClick={async () => {
                          if (!settings.systemMediaSync) {
                            updateSettings({ systemMediaSync: true });
                          }
                          const updated = await window.electronAPI?.selectMediaSource(s.rawSource);
                          if (updated) setQuickMedia(updated);
                        }}
                        className={`px-2 py-0.5 rounded-full text-[9.5px] whitespace-nowrap border transition-colors ${
                          isActive
                            ? 'bg-pink-400/35 border-pink-300/60 text-white'
                            : 'bg-white/10 border-white/15 text-white/70 hover:bg-white/20'
                        }`}
                        title={`${s.source}: ${s.title || 'Media'}`}
                      >
                        {s.source}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-[13px] text-white truncate">
                  {quickMedia?.available
                    ? quickMedia.title || 'Playing Media'
                    : settings.musicTrackTitle || 'Sunset Chill — Lofi Sessions'}
                </div>
                <div className="text-[11px] text-white/65 truncate mt-0.5">
                  {quickMedia?.available
                    ? quickMedia.artist || quickMedia.album || quickMedia.source
                    : 'Local Player'}
                </div>
              </div>
              {quickMedia?.available && quickMedia.thumbnailDataUrl ? (
                <img
                  src={quickMedia.thumbnailDataUrl}
                  alt=""
                  className="w-12 h-12 rounded-xl object-cover border border-white/25 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                  <Music2 size={18} className="text-purple-200" />
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-center gap-6">
              <button
                onClick={async () => {
                  const res = await window.electronAPI?.sendMediaCommand?.('PREV');
                  if (res) setQuickMedia(res);
                }}
                disabled={!quickMedia?.available}
                className="p-1.5 rounded-lg hover:bg-white/15 disabled:opacity-40 text-white/85"
                title="Previous Track"
              >
                <SkipBack size={16} />
              </button>
              <button
                onClick={async () => {
                  const res = await window.electronAPI?.sendMediaCommand?.('TOGGLE');
                  if (res) setQuickMedia(res);
                }}
                disabled={!quickMedia?.available}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-40 text-white"
                title="Play / Pause"
              >
                {quickMedia?.status === 'Playing' ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button
                onClick={async () => {
                  const res = await window.electronAPI?.sendMediaCommand?.('NEXT');
                  if (res) setQuickMedia(res);
                }}
                disabled={!quickMedia?.available}
                className="p-1.5 rounded-lg hover:bg-white/15 disabled:opacity-40 text-white/85"
                title="Next Track"
              >
                <SkipForward size={16} />
              </button>
            </div>
          </div>

          {/* Bottom Quick Settings Tile Grid + Sliders */}
          <div className="studio-glass rounded-2xl p-3.5 shadow-2xl border border-white/20">
            <div className="grid grid-cols-3 gap-2 mb-3.5">
              {/* Wi-Fi Tile */}
              <button
                onClick={() => launchExternalApp('Wi-Fi Settings', 'ms-settings:network-wifi')}
                className="flex flex-col items-center gap-1.5 group"
                title="Open Windows Wi-Fi Settings"
              >
                <div
                  className={`w-full h-11 rounded-xl flex items-center justify-between px-3 border transition-all ${
                    quickStatus?.wifiConnected ?? isOnline
                      ? 'bg-pink-400/70 border-pink-300/70 text-[#220f35]'
                      : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                  }`}
                >
                  {quickStatus?.wifiConnected ?? isOnline ? <Wifi size={15} /> : <WifiOff size={15} />}
                  <ChevronRight size={13} className="opacity-70" />
                </div>
                <span className="text-[10.5px] text-white/85 truncate w-full text-center">
                  {quickStatus?.wifiSsid || (isOnline ? 'Connected' : 'Wi-Fi Off')}
                </span>
              </button>

              {/* Bluetooth Tile */}
              <button
                onClick={() => launchExternalApp('Bluetooth Settings', 'ms-settings:bluetooth')}
                className="flex flex-col items-center gap-1.5 group"
                title="Open Windows Bluetooth Settings"
              >
                <div
                  className={`w-full h-11 rounded-xl flex items-center justify-between px-3 border transition-all ${
                    quickStatus?.bluetoothOn
                      ? 'bg-pink-400/70 border-pink-300/70 text-[#220f35]'
                      : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                  }`}
                >
                  <Bluetooth size={15} />
                  <ChevronRight size={13} className="opacity-70" />
                </div>
                <span className="text-[10.5px] text-white/85 truncate w-full text-center">
                  {quickStatus?.bluetoothDevice || 'Bluetooth'}
                </span>
              </button>

              {/* Airplane Mode Tile */}
              <button
                onClick={() => launchExternalApp('Airplane Mode', 'ms-settings:network-airplanemode')}
                className="flex flex-col items-center gap-1.5"
                title="Open Airplane Mode Settings"
              >
                <div className="w-full h-11 rounded-xl flex items-center justify-center bg-white/10 border border-white/15 text-white hover:bg-white/20 transition-all">
                  <Plane size={15} />
                </div>
                <span className="text-[10.5px] text-white/85 truncate w-full text-center">
                  Airplane mode
                </span>
              </button>

              {/* Night Light Tile */}
              <button
                onClick={() => updateSettings({ nightLight: !settings.nightLight })}
                className="flex flex-col items-center gap-1.5"
                title="Toggle DeskCanvas Night Light Screen Filter"
              >
                <div
                  className={`w-full h-11 rounded-xl flex items-center justify-center border transition-all ${
                    settings.nightLight
                      ? 'bg-pink-400/70 border-pink-300/70 text-[#220f35]'
                      : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                  }`}
                >
                  {settings.nightLight ? <Moon size={15} /> : <Sun size={15} />}
                </div>
                <span className="text-[10.5px] text-white/85 truncate w-full text-center">
                  Night light
                </span>
              </button>

              {/* Accessibility Tile */}
              <button
                onClick={() => launchExternalApp('Accessibility Settings', 'ms-settings:easeofaccess')}
                className="flex flex-col items-center gap-1.5"
                title="Open Windows Accessibility Settings"
              >
                <div className="w-full h-11 rounded-xl flex items-center justify-between px-3 bg-white/10 border border-white/15 text-white hover:bg-white/20 transition-all">
                  <Accessibility size={15} />
                  <ChevronRight size={13} className="opacity-70" />
                </div>
                <span className="text-[10.5px] text-white/85 truncate w-full text-center">
                  Accessibility
                </span>
              </button>

              {/* Mobile Hotspot Tile */}
              <button
                onClick={() => launchExternalApp('Mobile Hotspot', 'ms-settings:network-mobilehotspot')}
                className="flex flex-col items-center gap-1.5"
                title="Open Mobile Hotspot Settings"
              >
                <div className="w-full h-11 rounded-xl flex items-center justify-center bg-white/10 border border-white/15 text-white hover:bg-white/20 transition-all">
                  <Radio size={15} />
                </div>
                <span className="text-[10.5px] text-white/85 truncate w-full text-center">
                  Mobile hotspot
                </span>
              </button>
            </div>

            {/* Brightness Slider */}
            <div className="flex items-center gap-3 mb-2.5">
              <Sun size={15} className="text-white/80 shrink-0" />
              <input
                type="range"
                min={10}
                max={100}
                value={brightSlider}
                onChange={e => {
                  const val = Number(e.target.value);
                  setBrightSlider(val);
                  lastSliderEditRef.current = Date.now();
                  if (brightTimerRef.current) clearTimeout(brightTimerRef.current);
                  brightTimerRef.current = window.setTimeout(() => {
                    window.electronAPI?.setSystemBrightness?.(val);
                  }, 65);
                }}
                className="w-full accent-pink-300 cursor-pointer h-1.5 rounded-full"
                title={
                  quickStatus?.brightnessSupported === false
                    ? 'External display brightness not exposed via WMI'
                    : `Brightness: ${brightSlider}%`
                }
              />
              <span className="text-[10.5px] text-white/75 w-8 text-right tabular-nums">
                {brightSlider}%
              </span>
            </div>

            {/* System Volume Slider + Mute */}
            <div className="flex items-center gap-3 mb-3">
              <button
                onClick={async () => {
                  const next = await window.electronAPI?.toggleSystemMute?.();
                  if (next) setQuickStatus(next);
                }}
                className="text-white/80 hover:text-white shrink-0"
                title={quickStatus?.muted ? 'Unmute System Audio' : 'Mute System Audio'}
              >
                {quickStatus?.muted || volSlider === 0 ? (
                  <VolumeX size={15} />
                ) : volSlider < 45 ? (
                  <Volume1 size={15} />
                ) : (
                  <Volume2 size={15} />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={volSlider}
                onChange={e => {
                  const val = Number(e.target.value);
                  setVolSlider(val);
                  lastSliderEditRef.current = Date.now();
                  if (volTimerRef.current) clearTimeout(volTimerRef.current);
                  volTimerRef.current = window.setTimeout(() => {
                    window.electronAPI?.setSystemVolume?.(val);
                  }, 65);
                }}
                className="w-full accent-pink-300 cursor-pointer h-1.5 rounded-full"
                title={`System Volume: ${volSlider}%`}
              />
              <span className="text-[10.5px] text-white/75 w-8 text-right tabular-nums">
                {volSlider}%
              </span>
            </div>

            {/* Footer: Battery + Settings Gear */}
            <div className="pt-2.5 border-t border-white/15 flex items-center justify-between text-[11px] text-white/85">
              <span className="flex items-center gap-1.5">
                {batteryInfo ? (
                  <>
                    {batteryInfo.charging ? (
                      <BatteryCharging size={14} className="text-emerald-300" />
                    ) : (
                      <Battery size={14} />
                    )}
                    <span>{batteryInfo.level}%</span>
                  </>
                ) : (
                  <span>AC Power</span>
                )}
              </span>
              <button
                onClick={() => triggerStudio('system', 'dashboard')}
                className="p-1.5 rounded-lg hover:bg-white/15 text-white/80 hover:text-white transition-colors"
                title="Open Studio System Settings"
              >
                <Settings size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Apps Launcher Drawer (Windows Start-style Panel) */}
      {appsMenuOpen && (
        <div
          onClick={e => e.stopPropagation()}
          onContextMenu={e => e.stopPropagation()}
          style={{ fontFamily: settings.activeFont || 'Inter' }}
          className={`fixed left-4 z-45 w-[520px] max-w-[94vw] max-h-[540px] studio-glass rounded-2xl p-4 flex flex-col gap-3 text-white anim-fade-in ${
            effectiveMode === 'full' ? 'bottom-13' : 'bottom-16'
          }`}
        >
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-black/25 border border-white/20">
              <Search size={14} className="text-white/65 shrink-0" />
              <input
                autoFocus
                type="text"
                value={appSearch}
                onChange={e => setAppSearch(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && filteredApps.length > 0) {
                    handleLaunch(filteredApps[0]);
                  }
                }}
                placeholder="Search installed apps, Windows tools, or files..."
                className="w-full bg-transparent text-xs text-white placeholder:text-white/55 outline-none"
              />
            </div>
            <button
              onClick={() => refreshSystemItems()}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white/80"
              title="Refresh Installed Apps & Running Windows"
            >
              <RefreshCw size={14} />
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[11px]">
            {(
              [
                ['all', 'All'],
                ['apps', 'Installed Apps'],
                ['tools', 'System Tools'],
                ['files', 'Desktop & Docs']
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setCategoryFilter(id)}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  categoryFilter === id
                    ? 'bg-white/25 text-white font-semibold'
                    : 'bg-white/5 text-white/70 hover:bg-white/15'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* DeskCanvas-Themed Built-in Apps */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-purple-200/80 font-semibold mb-1.5">
              DeskCanvas Themed Apps
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() =>
                  standalone
                    ? handleLaunch({ name: 'Calculator', path: 'calc.exe' })
                    : openCanvasApp('calculator')
                }
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/12 hover:bg-white/22 border border-white/20 text-xs transition-all"
              >
                <Calculator size={14} className="text-emerald-200" />
                <span>Calculator</span>
              </button>
              <button
                onClick={() =>
                  standalone
                    ? handleLaunch({ name: 'Notepad', path: 'notepad.exe' })
                    : openCanvasApp('notepad')
                }
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/12 hover:bg-white/22 border border-white/20 text-xs transition-all"
              >
                <FileText size={14} className="text-purple-200" />
                <span>Quick Pad</span>
              </button>
              <button
                onClick={() =>
                  standalone
                    ? handleLaunch({ name: 'File Explorer', path: 'explorer.exe' })
                    : openCanvasApp('files')
                }
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/12 hover:bg-white/22 border border-white/20 text-xs transition-all"
              >
                <Folder size={14} className="text-amber-200" />
                <span>Canvas Files</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-4 gap-2 min-h-[190px] max-h-[260px]">
            {filteredApps.length === 0 ? (
              <div className="col-span-4 flex items-center justify-center text-xs text-white/55 py-12">
                No matching applications or files found.
              </div>
            ) : (
              filteredApps.map(item => (
                <button
                  key={item.id}
                  onClick={() => handleLaunch(item)}
                  onContextMenu={e => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (isPinned(item.path)) unpinTaskbarApp(item.path);
                    else pinTaskbarApp(item.name, item.path);
                  }}
                  className="relative flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-xl bg-white/[0.06] hover:bg-white/18 border border-white/10 hover:border-white/30 transition-all text-center group"
                  title={`${item.name} · Click to open, right-click to ${
                    isPinned(item.path) ? 'unpin from' : 'pin to'
                  } taskbar`}
                >
                  {isPinned(item.path) && (
                    <Pin size={9} className="absolute top-1.5 right-1.5 text-purple-200" />
                  )}
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <AppIconGlyph app={item} size={22} />
                  </div>
                  <span className="text-[11px] text-white/90 leading-tight line-clamp-2 w-full">
                    {item.name}
                  </span>
                </button>
              ))
            )}
          </div>

          <div className="pt-2.5 border-t border-white/15 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setAppsMenuOpen(false);
                  launchExternalApp('File Explorer', 'explorer.exe');
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20"
              >
                <Folder size={12} className="text-amber-200" /> Explorer
              </button>
              <button
                onClick={() => {
                  setAppsMenuOpen(false);
                  launchExternalApp('Windows Settings', 'ms-settings:');
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20"
              >
                <Settings size={12} /> Win Settings
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => triggerStudio('canvas', 'my-canvas')}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25"
              >
                <Sparkles size={12} /> Studio v2.0
              </button>
              <button
                onClick={() => window.electronAPI?.closeApp()}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-100"
                title="Exit DeskCanvas"
              >
                <Power size={12} /> Exit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Running Windows Drawer for Compact Adaptive Dock (with full Aero controls) */}
      {effectiveMode === 'compact' && runningMenuOpen && (
        <div
          onClick={e => e.stopPropagation()}
          onContextMenu={e => e.stopPropagation()}
          style={{ fontFamily: settings.activeFont || 'Inter' }}
          className="fixed bottom-16 left-4 z-45 w-[350px] studio-glass rounded-2xl p-2.5 text-xs text-white anim-fade-in"
        >
          <div className="px-2 py-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-white/55 border-b border-white/10 mb-1.5">
            <span>Running Windows ({runningWindows.length})</span>
            <button
              onClick={handleShowDesktop}
              className="text-purple-200 hover:text-white normal-case"
            >
              Show Desktop
            </button>
          </div>
          {runningWindows.length === 0 ? (
            <div className="px-2.5 py-4 text-white/60 text-center">No active windows detected</div>
          ) : (
            <div className="flex flex-col gap-1 max-h-64 overflow-y-auto">
              {runningWindows.map(win => (
                <div
                  key={win.hwnd}
                  onMouseEnter={e => scheduleHoverPreview(win, e.currentTarget.getBoundingClientRect())}
                  onMouseLeave={cancelHoverPreview}
                  onContextMenu={e => {
                    e.preventDefault();
                    e.stopPropagation();
                    setTaskbarCtx({ x: e.clientX, y: e.clientY, win });
                  }}
                  className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl transition-colors ${
                    win.isActive ? 'bg-white/20' : 'hover:bg-white/14'
                  }`}
                >
                  <button
                    onClick={() => {
                      setRunningMenuOpen(false);
                      handleRunningClick(win);
                    }}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left"
                  >
                    <AppIconGlyph app={{ name: win.title, iconDataUrl: win.iconDataUrl }} size={15} />
                    <span className={`truncate ${win.isMinimized ? 'opacity-65' : ''}`}>{win.title}</span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleMinimizeWindow(win.hwnd)}
                      className="p-1 rounded bg-white/10 hover:bg-white/20"
                      title="Minimize"
                    >
                      <Minus size={10} />
                    </button>
                    <button
                      onClick={() => handleMaximizeRestore(win.hwnd)}
                      className="p-1 rounded bg-white/10 hover:bg-white/20"
                      title="Maximize / Restore"
                    >
                      <Square size={9} />
                    </button>
                    <button
                      onClick={() => handleCloseWindow(win.hwnd)}
                      className="p-1 rounded bg-rose-500/20 hover:bg-rose-500/40 text-rose-100"
                      title="Close Window"
                    >
                      <X size={10} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {effectiveMode === 'compact' ? (
        /* COMPACT ADAPTIVE MODE: Floating corner pills with full Windows taskbar actions */
        <>
          <div
            onContextMenu={e => e.stopPropagation()}
            style={{ fontFamily: settings.activeFont || 'Inter' }}
            className="fixed bottom-4 left-5 z-40 flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl pill-glass text-white"
          >
            <button
              onClick={() => {
                setRunningMenuOpen(false);
                setCalendarOpen(false);
                setQuickSettingsOpen(false);
                setHiddenTrayOpen(false);
                if (!appsMenuOpen) refreshSystemItems();
                setAppsMenuOpen(!appsMenuOpen);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold transition-all border ${
                appsMenuOpen
                  ? 'bg-white/30 border-white/50 text-white'
                  : 'bg-white/15 hover:bg-white/25 border-white/20 text-white'
              }`}
              title="Open Apps Launcher"
            >
              <LayoutGrid size={14} className="text-purple-100" />
              <span>Apps</span>
            </button>

            <div className="w-px h-4 bg-white/20 mx-0.5" />

            {pinnedAppsResolved.map(item => (
              <button
                key={item.id}
                onClick={() => handleLaunch(item)}
                onContextMenu={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  setTaskbarCtx({ x: e.clientX, y: e.clientY, pinned: { name: item.name, path: item.path } });
                }}
                className="w-7 h-7 rounded-xl flex items-center justify-center hover:bg-white/18 transition-all"
                title={`Open ${item.name} (Right-click for options)`}
              >
                <AppIconGlyph app={item} size={17} />
              </button>
            ))}

            <div className="w-px h-4 bg-white/20 mx-0.5" />

            <button
              onClick={() => {
                setAppsMenuOpen(false);
                setCalendarOpen(false);
                setQuickSettingsOpen(false);
                setHiddenTrayOpen(false);
                if (!runningMenuOpen) refreshSystemItems();
                setRunningMenuOpen(v => !v);
              }}
              className={`flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] transition-all border ${
                runningMenuOpen
                  ? 'bg-white/25 border-white/45 text-white'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-white/90'
              }`}
              title="Running Windows (Preview, Minimize, Maximize, Close)"
            >
              <Layers size={12} />
              <span>{runningWindows.length}</span>
            </button>
          </div>

          <div
            onContextMenu={e => e.stopPropagation()}
            style={{ fontFamily: settings.activeFont || 'Inter' }}
            className="fixed bottom-4 right-5 z-40 flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl pill-glass text-white"
          >
            <button
              onClick={triggerAddNote}
              className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/12 hover:bg-white/22 text-[11px] text-white"
              title="New Desktop Note (Ctrl+N)"
            >
              <Plus size={12} /> Note
            </button>
            <button
              onClick={() => {
                const next = !quickSettingsOpen;
                closeAllFlyouts();
                setQuickSettingsOpen(next);
              }}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-xl text-[11px] transition-colors ${
                quickSettingsOpen ? 'bg-white/25' : 'bg-white/10 hover:bg-white/20'
              }`}
              title="Quick Settings & Media Controls"
            >
              {quickStatus?.wifiConnected ?? isOnline ? <Wifi size={12} /> : <WifiOff size={12} className="text-rose-200" />}
              {quickStatus?.muted || volSlider === 0 ? <VolumeX size={12} /> : <Volume2 size={12} />}
              {batteryInfo && <span>{batteryInfo.level}%</span>}
            </button>
            <button
              onClick={() => triggerStudio('canvas', 'my-canvas')}
              className="w-7 h-7 rounded-xl flex items-center justify-center bg-white/12 hover:bg-white/22 text-white/90"
              title="Open Widget Engine · Studio v2.0 (Ctrl+,)"
            >
              <Sparkles size={14} />
            </button>
          </div>
        </>
      ) : (
        /* FULL TASKBAR MODE: Complete Windows-grade taskbar with Apps, Pinned, Live Previews, Tray & Show Desktop */
        <div
          onContextMenu={e => e.stopPropagation()}
          style={{ fontFamily: settings.activeFont || 'Inter' }}
          className="fixed bottom-0 left-0 right-0 h-11 z-40 pl-3 pr-0 flex items-center justify-between widget-glass border-t border-white/20 rounded-none"
        >
          {/* Left: Apps Button + Pinned Apps */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                setCalendarOpen(false);
                setQuickSettingsOpen(false);
                setHiddenTrayOpen(false);
                if (!appsMenuOpen) refreshSystemItems();
                setAppsMenuOpen(!appsMenuOpen);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                appsMenuOpen
                  ? 'bg-white/30 border-white/50 text-white shadow'
                  : 'bg-white/14 hover:bg-white/24 border-white/20 text-white'
              }`}
              title="Open Apps Launcher"
            >
              <LayoutGrid size={15} className="text-purple-100" />
              <span>Apps</span>
            </button>

            <div className="w-px h-5 bg-white/20 mx-1" />

            {pinnedAppsResolved.map(item => (
              <button
                key={item.id}
                onClick={() => handleLaunch(item)}
                onContextMenu={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  setTaskbarCtx({ x: e.clientX, y: e.clientY, pinned: { name: item.name, path: item.path } });
                }}
                className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-white/18 transition-all"
                title={`Open ${item.name} (Right-click for options)`}
              >
                <AppIconGlyph app={item} size={18} />
              </button>
            ))}
          </div>

          {/* Center: Running Windows with Real Icons, Active State, Hover Aero Preview & Context Menu */}
          <div className="flex-1 flex items-center gap-1.5 px-3 overflow-x-auto no-scrollbar">
            {runningWindows.slice(0, 10).map(win => (
              <button
                key={win.hwnd}
                onClick={() => handleRunningClick(win)}
                onMouseEnter={e => scheduleHoverPreview(win, e.currentTarget.getBoundingClientRect())}
                onMouseLeave={cancelHoverPreview}
                onContextMenu={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  setHoverPreview(null);
                  setTaskbarCtx({ x: e.clientX, y: e.clientY, win });
                }}
                className={`relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] max-w-[175px] shrink-0 transition-all ${
                  win.isActive && !win.isMinimized
                    ? 'bg-white/25 border-white/40 text-white font-medium'
                    : win.isMinimized
                    ? 'bg-white/[0.06] border-white/10 text-white/65 hover:bg-white/15'
                    : 'bg-white/12 border-white/15 text-white/90 hover:bg-white/20'
                }`}
                title={win.title}
              >
                <AppIconGlyph app={{ name: win.title, iconDataUrl: win.iconDataUrl }} size={14} />
                <span className="truncate">{win.title}</span>
                <span
                  className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 h-[2px] rounded-full transition-all ${
                    win.isActive && !win.isMinimized
                      ? 'w-6 bg-white'
                      : win.isMinimized
                      ? 'w-1.5 bg-white/45'
                      : 'w-3 bg-white/75'
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Right: Quick Note, Studio, Windows 11-Style System Tray, Quick Settings & Show Desktop Sliver */}
          <div className="flex items-center gap-1 shrink-0 h-full">
            <button
              onClick={triggerAddNote}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/12 hover:bg-white/22 border border-white/15 text-[11px] text-white"
              title="New Desktop Note (Ctrl+N)"
            >
              <Plus size={12} /> Note
            </button>

            <button
              onClick={() => triggerStudio('canvas', 'my-canvas')}
              className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/12 hover:bg-white/22 border border-white/15 text-white/90"
              title="Open Widget Engine · Studio v2.0 (Ctrl+,)"
            >
              <Sparkles size={13} />
            </button>

            <div className="w-px h-5 bg-white/15 mx-0.5" />

            {/* Hidden Tray Overflow Chevron (^) */}
            <button
              onClick={() => {
                const next = !hiddenTrayOpen;
                closeAllFlyouts();
                setHiddenTrayOpen(next);
              }}
              className={`w-6 h-8 rounded-lg flex items-center justify-center transition-colors ${
                hiddenTrayOpen ? 'bg-white/22 text-white' : 'text-white/80 hover:bg-white/12'
              }`}
              title="Show hidden icons"
            >
              <ChevronUp size={13} />
            </button>

            {/* Input Language & Region (ENG / US) */}
            <button
              onClick={() => launchExternalApp('Language Settings', 'ms-settings:regionlanguage')}
              className="px-1.5 py-0.5 rounded-lg hover:bg-white/12 text-center leading-tight"
              title="Active Input Language"
            >
              <div className="text-[10px] font-medium text-white">
                {quickStatus?.inputLang || 'ENG'}
              </div>
              <div className="text-[9.5px] text-white/75">{quickStatus?.inputRegion || 'US'}</div>
            </button>

            {/* Grouped Quick Settings Pill: Wi-Fi | Volume | Battery % */}
            <button
              onClick={() => {
                const next = !quickSettingsOpen;
                closeAllFlyouts();
                setQuickSettingsOpen(next);
              }}
              className={`flex items-center gap-2 px-2.5 h-8 rounded-lg transition-colors ${
                quickSettingsOpen ? 'bg-white/22' : 'hover:bg-white/12'
              }`}
              title="Quick Settings & Live Media (Wi-Fi, Bluetooth, Brightness, Volume)"
            >
              {quickStatus?.wifiConnected ?? isOnline ? (
                <Wifi size={13} className="text-white/90" />
              ) : (
                <WifiOff size={13} className="text-rose-200" />
              )}
              {quickStatus?.muted || volSlider === 0 ? (
                <VolumeX size={13} className="text-white/85" />
              ) : volSlider < 45 ? (
                <Volume1 size={13} className="text-white/90" />
              ) : (
                <Volume2 size={13} className="text-white/90" />
              )}
              {batteryInfo && (
                <span className="flex items-center gap-1 text-[10.5px] text-white/90 tabular-nums">
                  {batteryInfo.charging ? (
                    <BatteryCharging size={14} className="text-emerald-300" />
                  ) : (
                    <Battery size={14} />
                  )}
                  {batteryInfo.level}%
                </span>
              )}
            </button>

            {/* Stacked 2-Line Time & Date (16:56 / 10-12-2026) -> Calendar Flyout */}
            <button
              onClick={() => {
                const next = !calendarOpen;
                closeAllFlyouts();
                setCalendarOpen(next);
              }}
              className={`px-2 h-8 rounded-lg transition-colors text-right leading-tight flex flex-col justify-center ${
                calendarOpen ? 'bg-white/22' : 'hover:bg-white/12'
              }`}
              title="Date, Time & Calendar"
            >
              <div className="text-[11px] font-medium text-white tabular-nums">{clockText}</div>
              <div className="text-[10px] text-white/80 tabular-nums">{dateText}</div>
            </button>

            {/* Focus Assist / Notifications Bell */}
            <button
              onClick={() => updateSettings({ focusAssist: !settings.focusAssist })}
              className={`relative w-7 h-8 rounded-lg flex items-center justify-center transition-colors ${
                settings.focusAssist
                  ? 'bg-pink-400/30 text-pink-100'
                  : 'text-white/85 hover:bg-white/12'
              }`}
              title={
                settings.focusAssist
                  ? 'Focus Assist: On (Do Not Disturb)'
                  : 'Notifications & Focus Assist'
              }
            >
              {settings.focusAssist ? <BellOff size={13} /> : <Bell size={13} />}
              {settings.focusAssist && (
                <span className="text-[7px] font-bold absolute top-1.5 right-1">z</span>
              )}
            </button>

            {/* Far-Right Show Desktop Sliver */}
            <button
              onClick={handleShowDesktop}
              className="w-3 h-full border-l border-white/20 hover:bg-white/25 transition-colors ml-0.5"
              title="Show Desktop (Minimize / Restore All Windows)"
            />
          </div>
        </div>
      )}
    </>
  );
};
