import React, { useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';
import { useNoteStore } from './store/useNoteStore';
import { WallpaperCanvas } from './components/WallpaperCanvas';
import { MusicPlayerWidget } from './components/MusicPlayerWidget';
import { ClockWeatherWidget } from './components/ClockWeatherWidget';
import { QuoteWidget } from './components/QuoteWidget';
import { DailyFocusWidget } from './components/DailyFocusWidget';
import { SearchBarWidget } from './components/SearchBarWidget';
import { DesktopNoteIcon } from './components/DesktopNoteIcon';
import { DesktopTaskbar } from './components/DesktopTaskbar';
import { CanvasAppsOverlay } from './components/CanvasAppsOverlay';
import { LaunchTransitionOverlay } from './components/LaunchTransitionOverlay';
import { NoteModal } from './components/NoteModal';
import { ContextMenu } from './components/ContextMenu';
import { StudioModal } from './components/StudioModal';

export const App: React.FC = () => {
  const {
    notes,
    loadInitialData,
    setContextMenu,
    dragModeActive,
    setDragModeActive,
    ghostLine,
    studioOpen,
    setStudioOpen,
    appsMenuOpen,
    setAppsMenuOpen,
    activeNoteId,
    setActiveNote,
    contextMenu,
    addNote,
    triggerSearchFocus,
    setWallpaperPaused,
    setOnBatteryPower,
    setOsDarkTheme,
    setCanvasWindowFocused,
    setDisplayInfo,
    applyWorkspaceSnapshot,
    widgets,
    settings
  } = useNoteStore();

  const isTaskbarView =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('view') === 'taskbar';

  const rootRef = useRef<HTMLDivElement | null>(null);
  const lastIgnoreRef = useRef<boolean>(false);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Subscribe to Main -> Renderer IPC events (Tray, Fullscreen/Suspend Pause, Theme, Battery, Cross-Window Sync)
  useEffect(() => {
    const unsubStudio = window.electronAPI?.onOpenStudio?.(() => {
      if (!isTaskbarView) setStudioOpen(true, 'canvas', 'my-canvas');
    });
    const unsubPause = window.electronAPI?.onWallpaperPaused?.(paused => {
      setWallpaperPaused(paused);
    });
    const unsubTheme = window.electronAPI?.onThemeChanged?.(isDark => {
      setOsDarkTheme(isDark);
    });
    const unsubPower = window.electronAPI?.onPowerChanged?.(onBattery => {
      setOnBatteryPower(onBattery);
    });
    const unsubDisplay = window.electronAPI?.onDisplayInfoChanged?.(info => {
      setDisplayInfo(info);
    });
    const unsubFocus = window.electronAPI?.onWindowFocusChanged?.(focused => {
      setCanvasWindowFocused(focused);
    });
    const unsubWs = window.electronAPI?.onWorkspaceUpdated?.(ws => {
      applyWorkspaceSnapshot(ws);
    });
    const unsubAddNote = window.electronAPI?.onTriggerAddNote?.(() => {
      if (!isTaskbarView) {
        addNote(Math.round(window.innerWidth / 2 - 60), Math.round(window.innerHeight / 2 - 60));
      }
    });
    return () => {
      unsubStudio?.();
      unsubPause?.();
      unsubTheme?.();
      unsubPower?.();
      unsubDisplay?.();
      unsubFocus?.();
      unsubWs?.();
      unsubAddNote?.();
    };
  }, [
    isTaskbarView,
    addNote,
    applyWorkspaceSnapshot,
    setStudioOpen,
    setWallpaperPaused,
    setOsDarkTheme,
    setOnBatteryPower,
    setDisplayInfo,
    setCanvasWindowFocused
  ]);

  // Auto Click-Through when Idle / hovering bare wallpaper background
  useEffect(() => {
    if (isTaskbarView) return;
    if (
      !settings.autoClickThrough ||
      studioOpen ||
      appsMenuOpen ||
      activeNoteId ||
      contextMenu.visible ||
      dragModeActive
    ) {
      if (lastIgnoreRef.current) {
        lastIgnoreRef.current = false;
        window.electronAPI?.setIgnoreMouseEvents(false);
      }
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const isBareBackground = target === rootRef.current;
      if (isBareBackground !== lastIgnoreRef.current) {
        lastIgnoreRef.current = isBareBackground;
        window.electronAPI?.setIgnoreMouseEvents(isBareBackground, true);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (lastIgnoreRef.current) {
        lastIgnoreRef.current = false;
        window.electronAPI?.setIgnoreMouseEvents(false);
      }
    };
  }, [settings.autoClickThrough, studioOpen, appsMenuOpen, activeNoteId, contextMenu.visible, dragModeActive]);

  // Conflict-free Desktop Application Keyboard Shortcuts (never blocks Alt+Tab or Alt+F4)
  useEffect(() => {
    if (isTaskbarView) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.tagName === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        triggerSearchFocus();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n' && !isEditingText) {
        e.preventDefault();
        addNote(Math.round(window.innerWidth / 2 - 60), Math.round(window.innerHeight / 2 - 60));
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault();
        setStudioOpen(true, 'canvas', 'my-canvas');
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDragModeActive(!dragModeActive);
        return;
      }
      if (e.key === 'Escape') {
        setDragModeActive(false);
        setStudioOpen(false);
        setAppsMenuOpen(false);
        setActiveNote(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTaskbarView, dragModeActive, setDragModeActive, setStudioOpen, setAppsMenuOpen, setActiveNote, addNote, triggerSearchFocus]);

  if (isTaskbarView) {
    return (
      <div
        style={{ fontFamily: settings.activeFont || 'Inter' }}
        className="w-screen h-screen bg-transparent overflow-hidden select-none text-white"
      >
        <DesktopTaskbar standalone />
      </div>
    );
  }

  const usingStandaloneTaskbar = Boolean(
    settings.hideWindowsTaskbar &&
      settings.taskbarMode !== 'hidden' &&
      widgets.taskbar?.visible !== false
  );

  const handleGlobalContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      targetNoteId: null
    });
  };

  return (
    <div
      ref={rootRef}
      style={{ fontFamily: settings.activeFont || 'Inter' }}
      className="relative w-screen h-screen overflow-hidden select-none bg-[#0d0a27] text-white"
      onContextMenu={handleGlobalContextMenu}
    >
      {/* Live Animated Wallpaper Layer */}
      <WallpaperCanvas />

      {/* Ghost-Line Alignment Guides during Dragging */}
      {(ghostLine.x !== null || ghostLine.y !== null) && (
        <div className="fixed inset-0 pointer-events-none z-25">
          {ghostLine.x !== null && (
            <div
              className="fixed top-0 bottom-0 w-px border-l border-dashed border-white/45"
              style={{ left: `${ghostLine.x}px` }}
            />
          )}
          {ghostLine.y !== null && (
            <div
              className="fixed left-0 right-0 h-px border-t border-dashed border-white/45"
              style={{ top: `${ghostLine.y}px` }}
            />
          )}
        </div>
      )}

      {/* Top-Center Drag / Reposition Pill */}
      <button
        onClick={() => setDragModeActive(!dragModeActive)}
        onContextMenu={e => e.stopPropagation()}
        className={`fixed top-5 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full pill-glass text-[11px] font-medium tracking-wide transition-all ${
          dragModeActive
            ? 'bg-white/30 text-white ring-1 ring-white/50'
            : 'text-white/85 hover:text-white hover:bg-white/20'
        }`}
        title="Click or press Ctrl+Shift+D to toggle widget repositioning"
      >
        {dragModeActive ? '· Dragging Active (Click or Esc to Lock) ·' : '· Drag to Reposition ·'}
      </button>

      {/* Desktop Widgets */}
      <MusicPlayerWidget />
      <ClockWeatherWidget />
      <QuoteWidget />
      <DailyFocusWidget />

      {/* Movable Animated Desktop Note Icons */}
      {notes.map(note => (
        <DesktopNoteIcon key={note.id} note={note} />
      ))}

      {/* Bottom Command & Search Bar */}
      <SearchBarWidget />

      {/* Built-in Frosted Taskbar (rendered inline only when standalone always-on-top taskbar isn't active) */}
      {!usingStandaloneTaskbar && <DesktopTaskbar />}

      {/* Warm Night Light Screen Tint */}
      {settings.nightLight && (
        <div className="fixed inset-0 pointer-events-none z-50 bg-amber-400/[0.13] transition-opacity duration-300" />
      )}

      {/* Bottom-Right Studio Sparkle Trigger (when taskbar dock is hidden) */}
      {(!widgets.taskbar?.visible || settings.taskbarMode === 'hidden') && (
        <button
          onClick={() => setStudioOpen(true, 'canvas', 'my-canvas')}
          onContextMenu={e => e.stopPropagation()}
          className="fixed bottom-6 right-7 z-30 w-9 h-9 rounded-full flex items-center justify-center text-white/65 hover:text-white hover:bg-white/15 transition-all"
          title="Open Widget Engine · Studio v2.0 (Ctrl+,)"
        >
          <Sparkles size={18} />
        </button>
      )}

      {/* Modals, Built-in Canvas Apps, Transitions & Context Menu */}
      <CanvasAppsOverlay />
      <LaunchTransitionOverlay />
      <NoteModal />
      <ContextMenu />
      <StudioModal />
    </div>
  );
};

export default App;
