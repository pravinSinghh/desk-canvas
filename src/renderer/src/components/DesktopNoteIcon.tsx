import React, { useState, useRef } from 'react';
import { DesktopNote } from '../types';
import { useNoteStore } from '../store/useNoteStore';
import { applyGridAndDocking } from '../utils/dragHelpers';
import { Sparkles, Hexagon, StickyNote, Feather, Pin, Award, Compass, Lock } from 'lucide-react';

interface Props {
  note: DesktopNote;
}

export const DesktopNoteIcon: React.FC<Props> = ({ note }) => {
  const { updateNote, setActiveNote, setContextMenu, settings, dragModeActive, setGhostLine } =
    useNoteStore();
  const [isDragging, setIsDragging] = useState(false);
  const movedRef = useRef(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    if (note.isPinned) return;
    if (!settings.enableDrag && !dragModeActive) return;

    e.stopPropagation();
    movedRef.current = false;
    setIsDragging(true);

    const startX = e.clientX;
    const startY = e.clientY;
    const initX = note.x;
    const initY = note.y;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        movedRef.current = true;
      }

      const next = applyGridAndDocking(initX + dx, initY + dy, 96, 96, {
        snapToGrid: settings.snapToGrid,
        gridSize: settings.gridSize,
        edgeDocking: settings.edgeDocking
      });

      if (settings.ghostLineHover || dragModeActive) {
        setGhostLine({ x: next.x, y: next.y });
      }
      updateNote(note.id, { x: next.x, y: next.y });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setGhostLine({ x: null, y: null });
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      targetNoteId: note.id
    });
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!movedRef.current) {
      setActiveNote(note.id);
    }
  };

  const renderIconGlyph = () => {
    const iconProps = { size: 22, color: note.color || '#e9d5ff', className: 'drop-shadow-md' };
    switch (note.iconShape) {
      case 'hexagon':
        return <Hexagon {...iconProps} />;
      case 'postit':
        return <StickyNote {...iconProps} />;
      case 'feather':
        return <Feather {...iconProps} />;
      case 'pin':
        return <Pin {...iconProps} />;
      case 'badge':
        return <Award {...iconProps} />;
      case 'origami':
        return <Compass {...iconProps} />;
      case 'orb':
      default:
        return <Sparkles {...iconProps} />;
    }
  };

  const getAnimationClass = () => {
    switch (note.iconAnimation) {
      case 'float':
        return 'anim-float';
      case 'pulse':
        return 'anim-pulse';
      case 'spin':
        return 'anim-spin';
      case 'glow':
        return 'anim-glow';
      default:
        return '';
    }
  };

  const previewLine = note.content.split('\n').find(l => l.trim().length > 0) || '';

  return (
    <div
      style={{
        left: `${note.x}px`,
        top: `${note.y}px`,
        fontFamily: note.fontFamily || settings.activeFont || 'Inter'
      }}
      className={`group fixed z-20 pointer-events-auto cursor-grab active:cursor-grabbing transition-transform duration-75 ${
        isDragging ? 'scale-105 z-30' : ''
      }`}
      onMouseDown={handleMouseDown}
      onContextMenu={handleContextMenu}
      onClick={handleClick}
    >
      <div className="relative flex flex-col items-center w-[108px]">
        {/* Frosted Lavender-Glass Icon Tile */}
        <div
          style={
            {
              backgroundColor: note.bgColor || 'rgba(67, 45, 118, 0.42)',
              borderColor: dragModeActive ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.24)',
              '--glow-color': note.color || '#c4b5fd'
            } as React.CSSProperties
          }
          className={`w-13 h-13 rounded-2xl flex items-center justify-center border backdrop-blur-xl shadow-lg transition-all duration-200 group-hover:scale-110 group-hover:border-white/45 ${getAnimationClass()}`}
        >
          {renderIconGlyph()}
          {note.isPinned && (
            <div className="absolute -top-1 -right-1 bg-amber-300 text-slate-950 p-0.5 rounded-full shadow">
              <Lock size={9} />
            </div>
          )}
        </div>

        {/* Title Pill */}
        <div className="mt-1.5 max-w-[120px] px-2.5 py-0.5 rounded-full pill-glass text-[11px] font-medium text-white/95 truncate text-center group-hover:border-white/40 transition-all">
          {note.title || 'Untitled Note'}
        </div>

        {/* Subtle Hover Content Preview */}
        {previewLine && !isDragging && (
          <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-1/2 -translate-x-1/2 top-full mt-1.5 w-48 px-2.5 py-1.5 rounded-xl studio-glass text-[10px] text-white/85 line-clamp-2 text-center z-40">
            {previewLine}
          </div>
        )}
      </div>
    </div>
  );
};
