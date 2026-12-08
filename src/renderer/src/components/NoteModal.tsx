import React, { useState } from 'react';
import { useNoteStore } from '../store/useNoteStore';
import { X, Lock, Unlock, Trash2, Palette, Type, Tag, Sparkles, Download, Copy } from 'lucide-react';

const BUILTIN_FONTS = [
  'Inter',
  'Playfair Display',
  'Outfit',
  'Fira Code',
  'JetBrains Mono',
  'Caveat',
  'Poppins',
  'Space Grotesk',
  'Cinzel'
];

const PRESET_COLORS = [
  '#c4b5fd',
  '#f0abfc',
  '#93c5fd',
  '#fda4af',
  '#fde68a',
  '#6ee7b7',
  '#a5f3fc',
  '#ffffff'
];

export const NoteModal: React.FC = () => {
  const { notes, activeNoteId, setActiveNote, updateNote, deleteNote, duplicateNote, settings } =
    useNoteStore();
  const [activeTab, setActiveTab] = useState<'content' | 'style'>('content');

  const note = notes.find(n => n.id === activeNoteId);
  if (!note) return null;

  const handleClose = () => setActiveNote(null);

  const handleExportSingleNote = () => {
    const text = `# ${note.title}\n\n${note.content}`;
    const blob = new Blob([text], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.title.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'note'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const allFonts = [...BUILTIN_FONTS, ...(settings.customFonts?.map(f => f.name) || [])];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm anim-fade-in"
      onClick={handleClose}
    >
      <div
        style={{
          width: `${Math.max(460, Math.min(760, note.width + 260))}px`,
          fontFamily: note.fontFamily || settings.activeFont || 'Inter'
        }}
        className="relative max-w-[92vw] studio-glass rounded-2xl overflow-hidden flex flex-col max-h-[84vh] text-white"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/15 bg-white/5">
          <div className="flex items-center gap-2.5 flex-1 min-w-0 pr-3">
            <span
              className="w-3 h-3 rounded-full shrink-0 shadow"
              style={{ backgroundColor: note.color || '#c4b5fd' }}
            />
            <input
              type="text"
              value={note.title}
              onChange={e => updateNote(note.id, { title: e.target.value })}
              className="w-full bg-transparent font-semibold text-base text-white outline-none border-b border-transparent focus:border-white/40 px-1"
              placeholder="Note Title..."
            />
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex bg-white/10 rounded-xl p-0.5 border border-white/15 mr-1">
              <button
                onClick={() => setActiveTab('content')}
                className={`px-3 py-1 text-[11px] font-medium rounded-lg transition-colors ${
                  activeTab === 'content' ? 'bg-white/25 text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                Content
              </button>
              <button
                onClick={() => setActiveTab('style')}
                className={`px-3 py-1 text-[11px] font-medium rounded-lg transition-colors flex items-center gap-1 ${
                  activeTab === 'style' ? 'bg-white/25 text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                <Palette size={11} /> Style & Font
              </button>
            </div>

            <button
              onClick={() => updateNote(note.id, { isPinned: !note.isPinned })}
              title={note.isPinned ? 'Unlock Position' : 'Lock Position'}
              className={`p-1.5 rounded-lg border transition-colors ${
                note.isPinned
                  ? 'bg-amber-400/20 text-amber-200 border-amber-300/40'
                  : 'bg-white/10 text-white/75 border-white/15 hover:text-white'
              }`}
            >
              {note.isPinned ? <Lock size={14} /> : <Unlock size={14} />}
            </button>

            <button
              onClick={() => duplicateNote(note.id)}
              title="Duplicate Note"
              className="p-1.5 rounded-lg bg-white/10 text-white/75 border border-white/15 hover:text-white transition-colors"
            >
              <Copy size={14} />
            </button>

            <button
              onClick={handleExportSingleNote}
              title="Export Note as Markdown"
              className="p-1.5 rounded-lg bg-white/10 text-white/75 border border-white/15 hover:text-white transition-colors"
            >
              <Download size={14} />
            </button>

            <button
              onClick={() => deleteNote(note.id)}
              title="Delete Note"
              className="p-1.5 rounded-lg bg-rose-500/20 text-rose-200 border border-rose-400/30 hover:bg-rose-500/35 transition-colors"
            >
              <Trash2 size={14} />
            </button>

            <button
              onClick={handleClose}
              className="p-1.5 rounded-lg bg-white/10 text-white/75 border border-white/15 hover:text-white transition-colors"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1">
          {activeTab === 'content' ? (
            <div className="flex flex-col gap-3">
              <textarea
                value={note.content}
                onChange={e => updateNote(note.id, { content: e.target.value })}
                placeholder="Write your note content here..."
                style={{
                  fontSize: `${note.fontSize || 14}px`,
                  minHeight: `${Math.max(220, note.height)}px`
                }}
                className="w-full bg-black/20 border border-white/15 rounded-xl p-4 text-white/95 outline-none focus:border-white/40 resize-none leading-relaxed"
              />

              <div className="flex items-center justify-between pt-2 border-t border-white/15 text-xs">
                <div className="flex items-center gap-2 flex-1">
                  <Tag size={13} className="text-white/60" />
                  <input
                    type="text"
                    value={note.tags.join(', ')}
                    onChange={e =>
                      updateNote(note.id, {
                        tags: e.target.value
                          .split(',')
                          .map(t => t.trim())
                          .filter(Boolean)
                      })
                    }
                    placeholder="Add tags separated by comma..."
                    className="w-full bg-transparent text-white/85 outline-none border-b border-transparent focus:border-white/30 py-0.5"
                  />
                </div>
                <span className="text-[10px] text-white/50 ml-3">
                  Updated {new Date(note.updatedAt).toLocaleTimeString()}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5 text-xs">
              {/* Font Picker */}
              <div>
                <label className="flex items-center gap-1.5 font-semibold text-white/80 uppercase tracking-wider mb-2">
                  <Type size={13} /> Font Family
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {allFonts.map(font => (
                    <button
                      key={font}
                      onClick={() => updateNote(note.id, { fontFamily: font })}
                      style={{ fontFamily: font }}
                      className={`px-3 py-2 rounded-xl border text-left transition-all ${
                        note.fontFamily === font
                          ? 'bg-white/25 border-white/60 text-white font-semibold'
                          : 'bg-white/5 border-white/15 text-white/75 hover:bg-white/10'
                      }`}
                    >
                      {font}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Size & Card Size */}
              <div className="grid grid-cols-2 gap-4">
                <div className="studio-card rounded-xl p-3">
                  <div className="flex justify-between text-white/80 mb-2">
                    <span>Font Size</span>
                    <span>{note.fontSize || 14}px</span>
                  </div>
                  <input
                    type="range"
                    min="11"
                    max="24"
                    value={note.fontSize || 14}
                    onChange={e => updateNote(note.id, { fontSize: parseInt(e.target.value, 10) })}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="studio-card rounded-xl p-3">
                  <div className="flex justify-between text-white/80 mb-2">
                    <span>Editor Height</span>
                    <span>{note.height}px</span>
                  </div>
                  <input
                    type="range"
                    min="180"
                    max="460"
                    step="10"
                    value={note.height}
                    onChange={e => updateNote(note.id, { height: parseInt(e.target.value, 10) })}
                    className="studio-slider w-full"
                  />
                </div>
              </div>

              {/* Color */}
              <div>
                <label className="flex items-center gap-1.5 font-semibold text-white/80 uppercase tracking-wider mb-2">
                  <Palette size={13} /> Icon Accent Color
                </label>
                <div className="flex items-center gap-2.5">
                  {PRESET_COLORS.map(c => (
                    <button
                      key={c}
                      onClick={() => updateNote(note.id, { color: c })}
                      style={{ backgroundColor: c }}
                      className={`w-7 h-7 rounded-full border-2 transition-transform ${
                        note.color === c ? 'scale-120 border-white shadow-lg' : 'border-transparent opacity-80'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Icon Shape */}
              <div>
                <label className="flex items-center gap-1.5 font-semibold text-white/80 uppercase tracking-wider mb-2">
                  <Sparkles size={13} /> Icon Shape
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['orb', 'hexagon', 'postit', 'feather', 'pin', 'badge', 'origami'] as const).map(
                    shape => (
                      <button
                        key={shape}
                        onClick={() => updateNote(note.id, { iconShape: shape })}
                        className={`py-2 capitalize rounded-xl border transition-all ${
                          note.iconShape === shape
                            ? 'bg-white/25 border-white/60 text-white font-semibold'
                            : 'bg-white/5 border-white/15 text-white/75 hover:bg-white/10'
                        }`}
                      >
                        {shape}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Icon Animation */}
              <div>
                <label className="font-semibold text-white/80 uppercase tracking-wider mb-2 block">
                  Icon Animation
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {(['float', 'pulse', 'glow', 'spin', 'none'] as const).map(anim => (
                    <button
                      key={anim}
                      onClick={() => updateNote(note.id, { iconAnimation: anim })}
                      className={`py-2 capitalize rounded-xl border transition-all ${
                        note.iconAnimation === anim
                          ? 'bg-white/25 border-white/60 text-white font-semibold'
                          : 'bg-white/5 border-white/15 text-white/75 hover:bg-white/10'
                      }`}
                    >
                      {anim}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
