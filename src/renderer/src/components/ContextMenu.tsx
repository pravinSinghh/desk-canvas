import React, { useEffect } from 'react';
import { useNoteStore } from '../store/useNoteStore';
import {
  Plus,
  Trash2,
  Edit3,
  Lock,
  Unlock,
  Palette,
  Settings,
  Download,
  Copy,
  Move,
  Type,
  RotateCcw,
  Power
} from 'lucide-react';

export const ContextMenu: React.FC = () => {
  const {
    contextMenu,
    setContextMenu,
    addNote,
    deleteNote,
    duplicateNote,
    setActiveNote,
    notes,
    updateNote,
    setStudioOpen,
    autoArrangeNotes,
    lockAllNotes,
    dragModeActive,
    setDragModeActive,
    resetWidgetLayout
  } = useNoteStore();

  useEffect(() => {
    const handleGlobalClick = () => {
      if (contextMenu.visible) {
        setContextMenu({ ...contextMenu, visible: false });
      }
    };
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [contextMenu, setContextMenu]);

  if (!contextMenu.visible) return null;

  const targetNote = contextMenu.targetNoteId
    ? notes.find(n => n.id === contextMenu.targetNoteId)
    : null;

  // Keep menu inside viewport
  const menuX = Math.max(12, Math.min(contextMenu.x, window.innerWidth - 250));
  const menuY = Math.max(12, Math.min(contextMenu.y, window.innerHeight - 360));

  const closeMenu = () => setContextMenu({ ...contextMenu, visible: false });

  const handleExportAll = async (format: 'markdown' | 'txt' | 'json') => {
    closeMenu();
    if (window.electronAPI) {
      await window.electronAPI.exportNotes(format);
    } else {
      const exportData = JSON.stringify(notes, null, 2);
      const blob = new Blob([exportData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `desk_canvas_backup_${Date.now()}.json`;
      a.click();
    }
  };

  return (
    <div
      style={{ left: `${menuX}px`, top: `${menuY}px` }}
      className="fixed z-50 w-[238px] studio-glass rounded-2xl p-1.5 text-white text-xs anim-fade-in select-none"
      onClick={e => e.stopPropagation()}
    >
      {targetNote ? (
        <div className="flex flex-col gap-0.5">
          <div className="px-3 py-1.5 font-semibold text-purple-200 border-b border-white/15 truncate">
            {targetNote.title || 'Desktop Note'}
          </div>

          <button
            onClick={() => {
              setActiveNote(targetNote.id);
              closeMenu();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/15 transition-colors text-left"
          >
            <Edit3 size={13} className="text-purple-200" /> View / Edit Note
          </button>

          <button
            onClick={() => {
              setActiveNote(targetNote.id);
              closeMenu();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/15 transition-colors text-left"
          >
            <Type size={13} className="text-purple-200" /> Rename, Font & Size
          </button>

          <button
            onClick={() => {
              updateNote(targetNote.id, { isPinned: !targetNote.isPinned });
              closeMenu();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/15 transition-colors text-left"
          >
            {targetNote.isPinned ? (
              <Unlock size={13} className="text-amber-200" />
            ) : (
              <Lock size={13} className="text-amber-200" />
            )}
            {targetNote.isPinned ? 'Unlock Position' : 'Lock Position'}
          </button>

          <button
            onClick={() => {
              duplicateNote(targetNote.id);
              closeMenu();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/15 transition-colors text-left"
          >
            <Copy size={13} className="text-sky-200" /> Duplicate Note
          </button>

          <button
            onClick={() => handleExportAll('markdown')}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/15 transition-colors text-left"
          >
            <Download size={13} className="text-emerald-200" /> Export Notes (.md)
          </button>

          <div className="h-px bg-white/15 my-1" />

          <button
            onClick={() => {
              deleteNote(targetNote.id);
              closeMenu();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-500/25 text-rose-200 transition-colors text-left"
          >
            <Trash2 size={13} /> Delete Note
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-0.5">
          <button
            onClick={() => {
              addNote(contextMenu.x, contextMenu.y);
              closeMenu();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/15 font-medium transition-colors text-left"
          >
            <Plus size={13} className="text-purple-200" /> Add Note Here
          </button>

          <button
            onClick={() => {
              setDragModeActive(!dragModeActive);
              closeMenu();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/15 transition-colors text-left"
          >
            <Move size={13} className="text-purple-200" />
            {dragModeActive ? 'Lock Widget Layout' : 'Drag to Reposition Widgets'}
          </button>

          <div className="h-px bg-white/15 my-1" />

          <button
            onClick={() => {
              setStudioOpen(true, 'system', 'dashboard');
              closeMenu();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/15 transition-colors text-left"
          >
            <Palette size={13} className="text-purple-200" /> Live Wallpapers & Theme
          </button>

          <button
            onClick={() => {
              setStudioOpen(true, 'typography', 'quotes');
              closeMenu();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/15 transition-colors text-left"
          >
            <Type size={13} className="text-purple-200" /> Custom Fonts & Typography
          </button>

          <div className="px-3 pt-1.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-white/50">
            Arrange Note Icons
          </div>
          <div className="grid grid-cols-3 gap-1 px-1.5 pb-1">
            <button
              onClick={() => {
                autoArrangeNotes('grid');
                closeMenu();
              }}
              className="py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px]"
            >
              Grid
            </button>
            <button
              onClick={() => {
                autoArrangeNotes('circle');
                closeMenu();
              }}
              className="py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px]"
            >
              Circle
            </button>
            <button
              onClick={() => {
                autoArrangeNotes('cascade');
                closeMenu();
              }}
              className="py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px]"
            >
              Cascade
            </button>
          </div>

          <button
            onClick={() => {
              lockAllNotes();
              closeMenu();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/15 transition-colors text-left"
          >
            <Lock size={13} className="text-amber-200" /> Lock / Unlock Note Icons
          </button>

          <button
            onClick={() => {
              resetWidgetLayout();
              closeMenu();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/15 transition-colors text-left"
          >
            <RotateCcw size={13} className="text-white/75" /> Reset Widget Layout
          </button>

          <div className="h-px bg-white/15 my-1" />

          <button
            onClick={() => handleExportAll('markdown')}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/15 transition-colors text-left"
          >
            <Download size={13} className="text-emerald-200" /> Export Notes (Markdown)
          </button>

          <button
            onClick={() => {
              setStudioOpen(true, 'canvas', 'my-canvas');
              closeMenu();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/15 transition-colors text-left font-medium"
          >
            <Settings size={13} className="text-white/90" /> Open Studio v2.0
          </button>

          <button
            onClick={() => {
              closeMenu();
              window.electronAPI?.closeApp();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-500/25 text-rose-200 transition-colors text-left"
          >
            <Power size={13} /> Exit DeskCanvas
          </button>
        </div>
      )}
    </div>
  );
};
