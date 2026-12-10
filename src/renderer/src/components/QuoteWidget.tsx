import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Edit3 } from 'lucide-react';
import { useNoteStore } from '../store/useNoteStore';
import { applyGridAndDocking } from '../utils/dragHelpers';

export const QuoteWidget: React.FC = () => {
  const {
    widgets,
    updateWidgetPos,
    quotes,
    activeQuoteIndex,
    cycleQuote,
    settings,
    dragModeActive,
    studioOpen,
    setGhostLine,
    setStudioOpen
  } = useNoteStore();

  const quoteRef = useRef<HTMLDivElement | null>(null);
  const pos = widgets.quote;

  useEffect(() => {
    if (!pos.visible || quotes.length <= 1 || studioOpen || dragModeActive) return;
    const speed = Math.max(0.4, settings.flowingTextSpeed || 1.0);
    const intervalMs = Math.round(24000 / speed);
    const timer = setInterval(() => {
      cycleQuote(1);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [pos.visible, quotes.length, studioOpen, dragModeActive, settings.flowingTextSpeed, cycleQuote]);

  if (!pos.visible || quotes.length === 0) return null;
  const quote = quotes[activeQuoteIndex % quotes.length] || quotes[0];

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!settings.enableDrag && !dragModeActive) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();

    const rect = quoteRef.current?.getBoundingClientRect();
    const elemW = rect?.width || 430;
    const elemH = rect?.height || 130;
    const initX = pos.x;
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
      updateWidgetPos('quote', next.x, next.y);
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
      ref={quoteRef}
      onMouseDown={handleMouseDown}
      onContextMenu={e => e.stopPropagation()}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        transform: `scale(${settings.textScale})`,
        transformOrigin: 'top left'
      }}
      className={`group fixed z-10 max-w-[430px] p-3 rounded-2xl transition-all ${
        dragModeActive
          ? 'border border-dashed border-white/40 bg-white/5 backdrop-blur-xs cursor-grab active:cursor-grabbing'
          : ''
      }`}
    >
      <blockquote
        style={{
          fontFamily: `"${settings.serifFont || 'Playfair Display'}", Georgia, serif`,
          fontWeight: Math.max(400, settings.fontWeight)
        }}
        className="text-[24px] leading-[1.35] text-white/95 drop-shadow-[0_4px_18px_rgba(8,5,25,0.65)]"
      >
        {quote.text}
      </blockquote>

      <div
        style={{ fontFamily: settings.activeFont || 'Inter' }}
        className="mt-3 flex items-center justify-between text-[12px] text-white/75"
      >
        <span>
          — {quote.author} · {quote.category}
        </span>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => cycleQuote(-1)}
            className="p-1 rounded-lg hover:bg-white/15 text-white/80"
            title="Previous Quote"
          >
            <ChevronLeft size={13} />
          </button>
          <button
            onClick={() => cycleQuote(1)}
            className="p-1 rounded-lg hover:bg-white/15 text-white/80"
            title="Next Quote"
          >
            <ChevronRight size={13} />
          </button>
          <button
            onClick={() => setStudioOpen(true, 'typography', 'quotes')}
            className="p-1 rounded-lg hover:bg-white/15 text-white/80"
            title="Customize Quotes & Typography"
          >
            <Edit3 size={12} />
          </button>
        </div>
      </div>
    </div>
  );
};
