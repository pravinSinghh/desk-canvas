import React, { useRef, useState } from 'react';
import { Check, Plus, Trash2, StickyNote } from 'lucide-react';
import { useNoteStore } from '../store/useNoteStore';
import { applyGridAndDocking } from '../utils/dragHelpers';

export const DailyFocusWidget: React.FC = () => {
  const {
    widgets,
    updateWidgetPos,
    dailyFocus,
    updateDailyFocus,
    toggleFocusTask,
    addFocusTask,
    deleteFocusTask,
    addScratchpadLine,
    deleteScratchpadLine,
    addNote,
    settings,
    dragModeActive,
    setGhostLine
  } = useNoteStore();

  const [newTask, setNewTask] = useState('');
  const [newScratch, setNewScratch] = useState('');
  const [addingTask, setAddingTask] = useState(false);
  const [addingScratch, setAddingScratch] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const pos = widgets.focus;
  if (!pos.visible) return null;

  const completedCount = dailyFocus.tasks.filter(t => t.completed).length;
  const totalCount = dailyFocus.tasks.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isAnchoredRight = pos.x === 0;

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!settings.enableDrag && !dragModeActive) return;
    if ((e.target as HTMLElement).closest('button, input, textarea')) return;
    e.stopPropagation();

    const rect = cardRef.current?.getBoundingClientRect();
    const elemW = rect?.width || 315;
    const elemH = rect?.height || 440;
    const initX = isAnchoredRight ? window.innerWidth - elemW - 28 : pos.x;
    const initY = pos.y;
    const startX = e.clientX;
    const startY = e.clientY;

    const onMove = (me: MouseEvent) => {
      const next = applyGridAndDocking(
        initX + (me.clientX - startX),
        initY + (me.clientY - startY),
        elemW,
        elemH,
        {
          snapToGrid: settings.snapToGrid,
          gridSize: settings.gridSize,
          edgeDocking: settings.edgeDocking
        }
      );
      if (settings.ghostLineHover || dragModeActive) {
        setGhostLine({ x: next.x, y: next.y });
      }
      updateWidgetPos('focus', next.x, next.y);
    };

    const onUp = () => {
      setGhostLine({ x: null, y: null });
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div
      ref={cardRef}
      onMouseDown={handleMouseDown}
      onContextMenu={e => e.stopPropagation()}
      style={{
        top: `${pos.y}px`,
        left: isAnchoredRight ? undefined : `${pos.x}px`,
        right: isAnchoredRight ? '28px' : undefined,
        fontFamily: settings.activeFont || 'Inter'
      }}
      className={`fixed z-20 w-[315px] rounded-2xl p-5 widget-glass text-white transition-shadow ${
        dragModeActive ? 'ring-1 ring-white/50 cursor-grab active:cursor-grabbing' : ''
      }`}
    >
      {/* Eyebrow */}
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold tracking-[0.16em] text-white/70 uppercase">
          {dailyFocus.eyebrow}
        </span>
        <button
          onClick={() => addNote(Math.max(40, window.innerWidth - 460), pos.y + 40)}
          className="text-[10px] flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-white/85 transition-colors"
          title="Pin New Desktop Note Icon"
        >
          <StickyNote size={10} /> + Note Icon
        </button>
      </div>

      {/* Work Highlight */}
      <div className="mt-3">
        <div className="text-[10px] font-semibold tracking-wider text-white/65 uppercase">
          WORK HIGHLIGHT:
        </div>
        <input
          type="text"
          value={dailyFocus.workHighlight}
          onChange={e => updateDailyFocus({ workHighlight: e.target.value })}
          className="mt-0.5 w-full bg-transparent text-[16px] font-bold text-white outline-none border-b border-transparent focus:border-white/35 transition-colors"
        />
      </div>

      {/* Progress Bar */}
      <div className="mt-3">
        <div className="relative w-full h-[5px] rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-white transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)] transition-all duration-300"
            style={{ left: `calc(${percent}% - 6px)` }}
          />
        </div>
        <div className="mt-1.5 text-[11px] text-white/75">{percent}% complete</div>
      </div>

      {/* Interactive Checklist */}
      <div className="mt-3.5 flex flex-col gap-2">
        {dailyFocus.tasks.map(task => (
          <div key={task.id} className="group flex items-start justify-between gap-2 text-[12px]">
            <button
              onClick={() => toggleFocusTask(task.id)}
              className="flex items-start gap-2.5 text-left flex-1"
            >
              <span
                className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  task.completed
                    ? 'bg-white text-[#2a1d54]'
                    : 'border border-white/55 text-transparent hover:border-white'
                }`}
              >
                <Check size={10} strokeWidth={3} />
              </span>
              <span
                className={`leading-snug transition-colors ${
                  task.completed ? 'text-white/95' : 'text-white/75 group-hover:text-white'
                }`}
              >
                {task.text}
              </span>
            </button>
            <button
              onClick={() => deleteFocusTask(task.id)}
              className="opacity-0 group-hover:opacity-100 text-white/45 hover:text-rose-300 transition-opacity p-0.5"
              title="Remove Task"
            >
              <Trash2 size={11} />
            </button>
          </div>
        ))}

        {addingTask ? (
          <form
            onSubmit={e => {
              e.preventDefault();
              addFocusTask(newTask);
              setNewTask('');
              setAddingTask(false);
            }}
            className="flex items-center gap-1.5 mt-1"
          >
            <input
              autoFocus
              value={newTask}
              onChange={e => setNewTask(e.target.value)}
              onBlur={() => {
                if (newTask.trim()) addFocusTask(newTask);
                setNewTask('');
                setAddingTask(false);
              }}
              placeholder="New focus task..."
              className="flex-1 bg-white/10 border border-white/25 rounded-lg px-2 py-1 text-[11px] text-white outline-none placeholder:text-white/45"
            />
          </form>
        ) : (
          <button
            onClick={() => setAddingTask(true)}
            className="flex items-center gap-1.5 text-[11px] text-white/55 hover:text-white/90 mt-0.5 w-fit transition-colors"
          >
            <Plus size={12} /> Add task
          </button>
        )}
      </div>

      {/* Notes & Scratchpad */}
      <div className="mt-4 pt-3 border-t border-white/15">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-semibold tracking-wider text-white/70 uppercase">
            NOTES & SCRATCHPAD
          </span>
          <button
            onClick={() => setAddingScratch(true)}
            className="text-white/60 hover:text-white transition-colors"
            title="Add Scratchpad Line"
          >
            <Plus size={12} />
          </button>
        </div>

        <ul className="flex flex-col gap-1.5 text-[11.5px] text-white/85">
          {dailyFocus.scratchpad.map((line, i) => (
            <li key={i} className="group flex items-start justify-between gap-2">
              <span className="leading-snug">• {line}</span>
              <button
                onClick={() => deleteScratchpadLine(i)}
                className="opacity-0 group-hover:opacity-100 text-white/45 hover:text-rose-300 transition-opacity shrink-0"
              >
                <Trash2 size={10} />
              </button>
            </li>
          ))}
        </ul>

        {addingScratch && (
          <form
            onSubmit={e => {
              e.preventDefault();
              addScratchpadLine(newScratch);
              setNewScratch('');
              setAddingScratch(false);
            }}
            className="mt-2"
          >
            <input
              autoFocus
              value={newScratch}
              onChange={e => setNewScratch(e.target.value)}
              onBlur={() => {
                if (newScratch.trim()) addScratchpadLine(newScratch);
                setNewScratch('');
                setAddingScratch(false);
              }}
              placeholder="Quick scratchpad note..."
              className="w-full bg-white/10 border border-white/25 rounded-lg px-2 py-1 text-[11px] text-white outline-none placeholder:text-white/45"
            />
          </form>
        )}
      </div>

      {/* Footer Tags */}
      <div className="mt-4 pt-2.5 border-t border-white/15 text-[10px] text-white/60">
        {dailyFocus.tags}
      </div>
    </div>
  );
};
