import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  StickyNote,
  Sliders,
  Plus,
  Move,
  Palette,
  Download,
  AppWindow,
  Rocket,
  FileText
} from 'lucide-react';
import { useNoteStore } from '../store/useNoteStore';

export const SearchBarWidget: React.FC = () => {
  const {
    widgets,
    notes,
    quotes,
    systemApps,
    runningWindows,
    refreshSystemItems,
    searchFocusTick,
    setActiveNote,
    setActiveQuoteIndex,
    addNote,
    setStudioOpen,
    dragModeActive,
    setDragModeActive,
    openCanvasApp,
    launchExternalApp,
    focusExternalWindow,
    displayInfo,
    settings
  } = useNoteStore();

  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchFocusTick > 0) {
      inputRef.current?.focus();
      setFocused(true);
      refreshSystemItems();
    }
  }, [searchFocusTick, refreshSystemItems]);

  const pos = widgets.search;

  const commands = useMemo(
    () => [
      {
        id: 'cmd-note',
        label: 'Create New Desktop Note Icon',
        icon: <Plus size={13} className="text-purple-200" />,
        run: () => addNote(window.innerWidth / 2 - 180, window.innerHeight / 2 - 60)
      },
      {
        id: 'cmd-studio',
        label: 'Open Widget Engine · Studio v2.0',
        icon: <Sliders size={13} className="text-purple-200" />,
        run: () => setStudioOpen(true, 'canvas', 'my-canvas')
      },
      {
        id: 'cmd-drag',
        label: dragModeActive ? 'Finish Dragging Widgets' : 'Toggle Drag to Reposition Mode',
        icon: <Move size={13} className="text-purple-200" />,
        run: () => setDragModeActive(!dragModeActive)
      },
      {
        id: 'cmd-wallpaper',
        label: 'Change Live Wallpaper & Desktop Layer Mode',
        icon: <Palette size={13} className="text-purple-200" />,
        run: () => setStudioOpen(true, 'system', 'dashboard')
      },
      {
        id: 'cmd-export',
        label: 'Export All Notes (Markdown)',
        icon: <Download size={13} className="text-purple-200" />,
        run: () => window.electronAPI?.exportNotes('markdown')
      }
    ],
    [addNote, setStudioOpen, dragModeActive, setDragModeActive]
  );

  if (!pos.visible) return null;

  const q = query.trim().toLowerCase();

  const matchedWindows = q
    ? runningWindows.filter(w => w.title.toLowerCase().includes(q)).slice(0, 6)
    : runningWindows.slice(0, 5);

  const matchedApps = q
    ? systemApps
        .filter(a => a.category !== 'Document' && a.name.toLowerCase().includes(q))
        .slice(0, 7)
    : systemApps.filter(a => a.category === 'System Tool' || a.category === 'Installed App').slice(0, 4);

  const matchedDocs = q
    ? systemApps.filter(a => a.category === 'Document' && a.name.toLowerCase().includes(q)).slice(0, 4)
    : [];

  const matchedNotes = q
    ? notes.filter(n => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
    : notes.slice(0, 3);

  const matchedQuotes = q
    ? quotes.filter(item => item.text.toLowerCase().includes(q) || item.author.toLowerCase().includes(q))
    : [];

  const matchedCommands = q ? commands.filter(c => c.label.toLowerCase().includes(q)) : commands.slice(0, 3);

  const canvasTools = useMemo(
    () => [
      { id: 'calculator' as const, label: 'Canvas Calculator (Themed)' },
      { id: 'notepad' as const, label: 'Canvas Quick Notepad (Themed)' },
      { id: 'files' as const, label: 'Canvas File Browser (Themed)' }
    ],
    []
  );

  const matchedCanvasTools = q
    ? canvasTools.filter(t => t.label.toLowerCase().includes(q))
    : [];

  const handleFocus = () => {
    setFocused(true);
    refreshSystemItems();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && q) {
      if (matchedCanvasTools.length > 0) {
        openCanvasApp(matchedCanvasTools[0].id);
      } else if (matchedWindows.length > 0) {
        focusExternalWindow(matchedWindows[0].title, matchedWindows[0].hwnd);
      } else if (matchedApps.length > 0) {
        launchExternalApp(matchedApps[0].name, matchedApps[0].path, matchedApps[0].iconDataUrl);
      } else if (matchedDocs.length > 0) {
        launchExternalApp(matchedDocs[0].name, matchedDocs[0].path);
      } else if (matchedNotes.length > 0) {
        setActiveNote(matchedNotes[0].id);
      } else if (matchedCommands.length > 0) {
        matchedCommands[0].run();
      }
      setQuery('');
      setFocused(false);
    }
  };

  const isFullTaskbar =
    Boolean(widgets.taskbar?.visible) &&
    settings.taskbarMode !== 'hidden' &&
    (settings.hideWindowsTaskbar ||
      settings.taskbarMode === 'full' ||
      (settings.taskbarMode === 'auto' &&
        (displayInfo.taskbarAutoHidden || settings.desktopMode === 'workerw')));

  return (
    <div
      onContextMenu={e => e.stopPropagation()}
      className={`fixed left-1/2 -translate-x-1/2 z-30 flex flex-col items-center transition-all ${
        isFullTaskbar ? 'bottom-14' : 'bottom-4'
      }`}
    >
      {(focused || q.length > 0) && (
        <div className="mb-2.5 w-[440px] max-w-[92vw] rounded-2xl studio-glass p-2 text-xs text-white anim-fade-in max-h-80 overflow-y-auto">
          {matchedCanvasTools.length > 0 && (
            <div className="mb-1.5">
              <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-purple-200/80 font-semibold">
                DeskCanvas Themed Apps
              </div>
              {matchedCanvasTools.map(tool => (
                <button
                  key={tool.id}
                  onMouseDown={() => {
                    openCanvasApp(tool.id);
                    setQuery('');
                    setFocused(false);
                  }}
                  className="w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left transition-colors"
                >
                  <span className="font-medium">{tool.label}</span>
                  <span className="text-[10px] text-purple-200">In-Canvas</span>
                </button>
              ))}
            </div>
          )}

          {matchedWindows.length > 0 && (
            <div className="mb-1.5">
              <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                Running Windows ({runningWindows.length})
              </div>
              {matchedWindows.map(w => (
                <button
                  key={w.hwnd}
                  onMouseDown={() => {
                    focusExternalWindow(w.title, w.hwnd);
                    setQuery('');
                    setFocused(false);
                  }}
                  className="w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <AppWindow size={13} className="text-emerald-200 shrink-0" />
                    <span className="truncate font-medium">{w.title}</span>
                  </span>
                  <span className="text-[10px] text-white/50 shrink-0">Switch</span>
                </button>
              ))}
            </div>
          )}

          {matchedApps.length > 0 && (
            <div className="mb-1.5">
              <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                Applications & Desktop
              </div>
              {matchedApps.map(appItem => (
                <button
                  key={appItem.id}
                  onMouseDown={() => {
                    launchExternalApp(appItem.name, appItem.path, appItem.iconDataUrl);
                    setQuery('');
                    setFocused(false);
                  }}
                  className="w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {appItem.iconDataUrl ? (
                      <img src={appItem.iconDataUrl} alt="" className="w-4 h-4 object-contain shrink-0" />
                    ) : (
                      <Rocket size={13} className="text-sky-200 shrink-0" />
                    )}
                    <span className="truncate font-medium">{appItem.name}</span>
                  </span>
                  <span className="text-[10px] text-white/50 shrink-0">{appItem.category}</span>
                </button>
              ))}
            </div>
          )}

          {matchedDocs.length > 0 && (
            <div className="mb-1.5">
              <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                Documents
              </div>
              {matchedDocs.map(doc => (
                <button
                  key={doc.id}
                  onMouseDown={() => {
                    launchExternalApp(doc.name, doc.path);
                    setQuery('');
                    setFocused(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left transition-colors"
                >
                  <FileText size={13} className="text-amber-200 shrink-0" />
                  <span className="truncate">{doc.name}</span>
                </button>
              ))}
            </div>
          )}

          {matchedNotes.length > 0 && (
            <div className="mb-1.5">
              <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                Desktop Notes
              </div>
              {matchedNotes.map(n => (
                <button
                  key={n.id}
                  onMouseDown={() => {
                    setActiveNote(n.id);
                    setQuery('');
                    setFocused(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left transition-colors"
                >
                  <StickyNote size={13} style={{ color: n.color }} />
                  <span className="truncate font-medium">{n.title}</span>
                </button>
              ))}
            </div>
          )}

          {matchedCommands.length > 0 && (
            <div className="mb-1">
              <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                Commands
              </div>
              {matchedCommands.map(cmd => (
                <button
                  key={cmd.id}
                  onMouseDown={() => {
                    cmd.run();
                    setQuery('');
                    setFocused(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left transition-colors"
                >
                  {cmd.icon}
                  <span>{cmd.label}</span>
                </button>
              ))}
            </div>
          )}

          {matchedQuotes.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                Quotes
              </div>
              {matchedQuotes.map(qt => (
                <button
                  key={qt.id}
                  onMouseDown={() => {
                    const idx = quotes.findIndex(x => x.id === qt.id);
                    if (idx >= 0) setActiveQuoteIndex(idx);
                    setQuery('');
                    setFocused(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl hover:bg-white/15 text-left truncate text-white/85"
                >
                  {qt.text} — {qt.author}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Search Pill */}
      <div className="w-[370px] max-w-[88vw] flex items-center gap-2.5 px-4 py-2.5 rounded-full pill-glass">
        <Search size={14} className="text-white/65 shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={handleFocus}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search apps, running windows, quotes, or notes..."
          className="w-full bg-transparent text-xs text-white placeholder:text-white/60 outline-none"
        />
      </div>
    </div>
  );
};
