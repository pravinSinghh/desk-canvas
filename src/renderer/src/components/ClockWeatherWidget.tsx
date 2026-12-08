import React, { useEffect, useRef, useState } from 'react';
import { Sun } from 'lucide-react';
import { useNoteStore } from '../store/useNoteStore';
import { applyGridAndDocking } from '../utils/dragHelpers';

export const ClockWeatherWidget: React.FC = () => {
  const { widgets, updateWidgetPos, settings, dragModeActive, setGhostLine } = useNoteStore();
  const [now, setNow] = useState(new Date());
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const pos = widgets.clock;
  if (!pos.visible) return null;

  const hours = String(now.getHours()).padStart(2, '0');
  const mins = String(now.getMinutes()).padStart(2, '0');
  const weekday = now
    .toLocaleDateString('en-US', { weekday: 'long' })
    .toUpperCase()
    .split('')
    .join(' ');
  const dateStr = now
    .toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    .toUpperCase();

  const isCenteredDefault = pos.x === 0;

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!settings.enableDrag && !dragModeActive) return;
    e.stopPropagation();

    const rect = boxRef.current?.getBoundingClientRect();
    const elemW = rect?.width || 360;
    const elemH = rect?.height || 180;
    const initX = isCenteredDefault ? window.innerWidth / 2 - elemW / 2 : pos.x;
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
      updateWidgetPos('clock', next.x, next.y);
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
      ref={boxRef}
      onMouseDown={handleMouseDown}
      onContextMenu={e => e.stopPropagation()}
      style={{
        top: `${pos.y}px`,
        left: isCenteredDefault ? '50%' : `${pos.x}px`,
        transform: isCenteredDefault
          ? `translateX(-50%) scale(${settings.textScale})`
          : `scale(${settings.textScale})`,
        fontFamily: settings.activeFont || 'Inter'
      }}
      className={`fixed z-10 flex flex-col items-center text-center select-none transition-shadow px-8 py-3 rounded-2xl ${
        dragModeActive
          ? 'border border-dashed border-white/40 bg-white/5 backdrop-blur-xs cursor-grab active:cursor-grabbing'
          : ''
      }`}
    >
      <div
        className="text-[84px] leading-none tracking-tight text-white drop-shadow-[0_6px_26px_rgba(25,10,60,0.35)]"
        style={{ fontWeight: Math.max(300, Math.min(700, settings.fontWeight + 100)) }}
      >
        {hours}:{mins}
      </div>

      <div
        className="mt-2 text-[22px] tracking-[0.28em] text-white/95 drop-shadow-sm"
        style={{ fontWeight: settings.fontWeight }}
      >
        {weekday}
      </div>

      <div className="mt-1.5 text-[13px] tracking-[0.14em] text-white/85 font-medium">
        {dateStr}
      </div>

      <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-white/80">
        <Sun size={12} className="text-amber-100" />
        <span>{settings.weatherText}</span>
      </div>

      <div className="mt-6 w-[380px] max-w-[60vw] h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />
    </div>
  );
};
