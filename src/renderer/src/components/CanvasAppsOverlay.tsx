import React, { useEffect, useState } from 'react';
import {
  Calculator,
  FileText,
  Folder,
  FolderOpen,
  ArrowUp,
  Plus,
  X
} from 'lucide-react';
import { useNoteStore } from '../store/useNoteStore';
import { CanvasAppId, DirectoryEntryItem } from '../types';

interface WindowShellProps {
  id: CanvasAppId;
  title: string;
  icon: React.ReactNode;
  defaultX: number;
  defaultY: number;
  width: number;
  children: React.ReactNode;
}

const ThemedWindowShell: React.FC<WindowShellProps> = ({
  id,
  title,
  icon,
  defaultX,
  defaultY,
  width,
  children
}) => {
  const { closeCanvasApp, openCanvasApp, settings } = useNoteStore();
  const [pos, setPos] = useState({ x: defaultX, y: defaultY });

  const handleDragStart = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();
    openCanvasApp(id); // bring to front
    const sx = e.clientX;
    const sy = e.clientY;
    const ix = pos.x;
    const iy = pos.y;

    const onMove = (me: MouseEvent) => {
      setPos({
        x: Math.max(12, Math.min(window.innerWidth - width - 12, ix + (me.clientX - sx))),
        y: Math.max(12, Math.min(window.innerHeight - 120, iy + (me.clientY - sy)))
      });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div
      onMouseDown={() => openCanvasApp(id)}
      onClick={e => e.stopPropagation()}
      onContextMenu={e => e.stopPropagation()}
      style={{ left: `${pos.x}px`, top: `${pos.y}px`, width: `${width}px`, fontFamily: settings.activeFont || 'Inter' }}
      className="fixed z-45 studio-glass rounded-2xl overflow-hidden text-white anim-fade-in shadow-2xl"
    >
      {/* Frosted Titlebar */}
      <div
        onMouseDown={handleDragStart}
        className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/15 bg-white/[0.05] cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-white/95">
          {icon}
          <span>{title}</span>
        </div>
        <button
          onClick={() => closeCanvasApp(id)}
          className="p-1 rounded-lg hover:bg-white/15 text-white/70 hover:text-white transition-colors"
          title="Close"
        >
          <X size={13} />
        </button>
      </div>
      <div className="p-3.5">{children}</div>
    </div>
  );
};

const CanvasCalculatorWindow: React.FC = () => {
  const [display, setDisplay] = useState('0');
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [waitingNext, setWaitingNext] = useState(false);

  const inputDigit = (d: string) => {
    if (waitingNext) {
      setDisplay(d === '.' ? '0.' : d);
      setWaitingNext(false);
      return;
    }
    if (d === '.' && display.includes('.')) return;
    setDisplay(display === '0' && d !== '.' ? d : display + d);
  };

  const applyOp = (nextOp: string) => {
    const cur = parseFloat(display);
    if (acc === null) {
      setAcc(cur);
    } else if (op && !waitingNext) {
      const res =
        op === '+'
          ? acc + cur
          : op === '-'
          ? acc - cur
          : op === '×'
          ? acc * cur
          : op === '÷'
          ? cur === 0
            ? 0
            : acc / cur
          : cur;
      setAcc(res);
      setDisplay(String(Number(res.toFixed(8))));
    }
    setOp(nextOp === '=' ? null : nextOp);
    setWaitingNext(true);
  };

  const keys = [
    ['C', '±', '%', '÷'],
    ['7', '8', '9', '×'],
    ['4', '5', '6', '-'],
    ['1', '2', '3', '+'],
    ['0', '.', '⌫', '=']
  ];

  const handleKey = (k: string) => {
    if (/^[0-9.]$/.test(k)) return inputDigit(k);
    if (k === 'C') {
      setDisplay('0');
      setAcc(null);
      setOp(null);
      setWaitingNext(false);
      return;
    }
    if (k === '±') {
      setDisplay(String(-parseFloat(display || '0')));
      return;
    }
    if (k === '%') {
      setDisplay(String(parseFloat(display || '0') / 100));
      return;
    }
    if (k === '⌫') {
      setDisplay(display.length > 1 ? display.slice(0, -1) : '0');
      return;
    }
    applyOp(k);
  };

  return (
    <ThemedWindowShell
      id="calculator"
      title="Canvas Calculator"
      icon={<Calculator size={14} className="text-emerald-200" />}
      defaultX={Math.round(window.innerWidth / 2 - 140)}
      defaultY={160}
      width={280}
    >
      <div className="mb-3 px-3 py-2.5 rounded-xl bg-black/25 border border-white/15 text-right">
        <div className="text-[10px] text-white/50 h-4">{acc !== null && op ? `${acc} ${op}` : ''}</div>
        <div className="text-2xl font-light tracking-tight text-white truncate">{display}</div>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {keys.flat().map(k => {
          const isOp = ['÷', '×', '-', '+', '='].includes(k);
          return (
            <button
              key={k}
              onClick={() => handleKey(k)}
              className={`py-2.5 rounded-xl text-xs font-semibold transition-all ${
                k === '='
                  ? 'bg-white/30 hover:bg-white/40 text-white'
                  : isOp
                  ? 'bg-purple-400/25 hover:bg-purple-400/35 text-purple-100'
                  : 'bg-white/10 hover:bg-white/20 text-white/95'
              }`}
            >
              {k}
            </button>
          );
        })}
      </div>
    </ThemedWindowShell>
  );
};

const CanvasNotepadWindow: React.FC = () => {
  const { addNote, updateNote, closeCanvasApp } = useNoteStore();
  const [text, setText] = useState(() => localStorage.getItem('desk_canvas_quickpad') || '');

  const handleChange = (val: string) => {
    setText(val);
    localStorage.setItem('desk_canvas_quickpad', val);
  };

  const handlePinAsNote = () => {
    const firstLine = text.split('\n').find(l => l.trim()) || 'Quick Pad Note';
    addNote(Math.round(window.innerWidth / 2 - 60), Math.round(window.innerHeight / 2 - 60));
    const latest = useNoteStore.getState().notes;
    const newest = latest[latest.length - 1];
    if (newest) {
      updateNote(newest.id, { title: firstLine.slice(0, 32), content: text || 'Empty note' });
    }
    closeCanvasApp('notepad');
  };

  return (
    <ThemedWindowShell
      id="notepad"
      title="Canvas Quick Notepad"
      icon={<FileText size={14} className="text-purple-200" />}
      defaultX={Math.round(window.innerWidth / 2 - 200)}
      defaultY={140}
      width={400}
    >
      <textarea
        value={text}
        onChange={e => handleChange(e.target.value)}
        placeholder="Type seamlessly in DeskCanvas's frosted lavender theme..."
        className="w-full h-52 bg-black/20 border border-white/15 rounded-xl p-3 text-xs text-white/95 outline-none focus:border-white/35 resize-none leading-relaxed"
      />
      <div className="mt-2.5 flex items-center justify-between text-[11px]">
        <span className="text-white/55">{text.length} chars · Auto-saved</span>
        <button
          onClick={handlePinAsNote}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white font-medium"
        >
          <Plus size={12} /> Save as Desktop Note
        </button>
      </div>
    </ThemedWindowShell>
  );
};

const CanvasFilesWindow: React.FC = () => {
  const { launchExternalApp } = useNoteStore();
  const [currentPath, setCurrentPath] = useState('');
  const [folders, setFolders] = useState<{ name: string; path: string }[]>([]);
  const [entries, setEntries] = useState<DirectoryEntryItem[]>([]);

  const loadDir = async (dir?: string) => {
    const res = await window.electronAPI?.listUserDirectory(dir);
    if (res) {
      setCurrentPath(res.currentPath);
      setFolders(res.folders);
      setEntries(res.entries);
    }
  };

  useEffect(() => {
    loadDir();
  }, []);

  const goParent = () => {
    if (!currentPath) return;
    const parts = currentPath.split(/[\\/]/).filter(Boolean);
    if (parts.length <= 2) return;
    parts.pop();
    loadDir(parts.join('\\'));
  };

  return (
    <ThemedWindowShell
      id="files"
      title="Canvas File Browser"
      icon={<FolderOpen size={14} className="text-amber-200" />}
      defaultX={Math.round(window.innerWidth / 2 - 240)}
      defaultY={130}
      width={480}
    >
      <div className="flex items-center gap-1.5 mb-2.5 overflow-x-auto">
        <button
          onClick={goParent}
          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 shrink-0"
          title="Up One Folder"
        >
          <ArrowUp size={12} />
        </button>
        {folders.map(f => (
          <button
            key={f.path}
            onClick={() => loadDir(f.path)}
            className={`px-2.5 py-1 rounded-lg text-[11px] shrink-0 transition-colors ${
              currentPath.toLowerCase() === f.path.toLowerCase()
                ? 'bg-white/25 text-white font-semibold'
                : 'bg-white/10 hover:bg-white/20 text-white/80'
            }`}
          >
            {f.name}
          </button>
        ))}
      </div>

      <div className="text-[10px] text-white/55 truncate mb-2 px-1">{currentPath}</div>

      <div className="max-h-60 overflow-y-auto flex flex-col gap-1 pr-1">
        {entries.length === 0 ? (
          <div className="py-8 text-center text-xs text-white/55">Folder is empty</div>
        ) : (
          entries.map(item => (
            <button
              key={item.path}
              onClick={() => {
                if (item.isDir) loadDir(item.path);
                else launchExternalApp(item.name, item.path);
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/15 text-left text-xs transition-colors"
            >
              {item.isDir ? (
                <Folder size={13} className="text-amber-200 shrink-0" />
              ) : (
                <FileText size={13} className="text-purple-200 shrink-0" />
              )}
              <span className="truncate">{item.name}</span>
            </button>
          ))
        )}
      </div>
    </ThemedWindowShell>
  );
};

export const CanvasAppsOverlay: React.FC = () => {
  const openCanvasApps = useNoteStore(s => s.openCanvasApps);
  if (openCanvasApps.length === 0) return null;

  return (
    <>
      {openCanvasApps.includes('calculator') && <CanvasCalculatorWindow />}
      {openCanvasApps.includes('notepad') && <CanvasNotepadWindow />}
      {openCanvasApps.includes('files') && <CanvasFilesWindow />}
    </>
  );
};
