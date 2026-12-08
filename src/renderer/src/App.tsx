import React, { useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { useNoteStore } from './store/useNoteStore';
import { WallpaperCanvas } from './components/WallpaperCanvas';
import { MusicPlayerWidget } from './components/MusicPlayerWidget';
import { ClockWeatherWidget } from './components/ClockWeatherWidget';
import { QuoteWidget } from './components/QuoteWidget';
import { DailyFocusWidget } from './components/DailyFocusWidget';
import { SearchBarWidget } from './components/SearchBarWidget';
import { DesktopNoteIcon } from './components/DesktopNoteIcon';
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
    setStudioOpen,
    settings
  } = useNoteStore();

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Press Alt to toggle rearrange / drag mode (matches "Press Alt to rearrange")
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        e.preventDefault();
        setDragModeActive(!dragModeActive);
      }
      if (e.key === 'Escape') {
        setDragModeActive(false);
        setStudioOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dragModeActive, setDragModeActive, setStudioOpen]);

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
        title="Click or press Alt to toggle widget repositioning"
      >
        {dragModeActive ? '· Dragging Active (Click or Esc to Lock) ·' : '· Drag to Reposition ·'}
      </button>

      {/* Desktop Widgets matching Reference Aesthetic */}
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

      {/* Bottom-Right Studio Sparkle Trigger */}
      <button
        onClick={() => setStudioOpen(true, 'canvas', 'my-canvas')}
        onContextMenu={e => e.stopPropagation()}
        className="fixed bottom-6 right-7 z-30 w-9 h-9 rounded-full flex items-center justify-center text-white/65 hover:text-white hover:bg-white/15 transition-all"
        title="Open Widget Engine · Studio v2.0"
      >
        <Sparkles size={18} />
      </button>

      {/* Modals & Context Menu */}
      <NoteModal />
      <ContextMenu />
      <StudioModal />
    </div>
  );
};

export default App;
