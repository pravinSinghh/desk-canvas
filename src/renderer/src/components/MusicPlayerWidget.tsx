import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, MoreHorizontal, FolderOpen } from 'lucide-react';
import { useNoteStore } from '../store/useNoteStore';
import { applyGridAndDocking } from '../utils/dragHelpers';

const BUILTIN_TRACKS = [
  { title: 'Sunset Chill — Lofi Sessions', duration: 222, baseFreq: 196 },
  { title: 'Midnight Rain — Ambient Study', duration: 198, baseFreq: 174.61 },
  { title: 'Violet Horizon — Deep Focus', duration: 245, baseFreq: 220 }
];

const WAVE_BARS = [
  0.22, 0.35, 0.48, 0.3, 0.55, 0.72, 0.42, 0.68, 0.85, 0.5, 0.38, 0.62, 0.78, 0.92, 0.64, 0.44, 0.75,
  0.96, 0.82, 0.58, 0.7, 0.88, 0.65, 0.4, 0.56, 0.76, 0.52, 0.36, 0.6, 0.46, 0.32, 0.5, 0.42, 0.28,
  0.4, 0.34, 0.25, 0.3, 0.22, 0.18, 0.24, 0.16
];

export const MusicPlayerWidget: React.FC = () => {
  const {
    widgets,
    updateWidgetPos,
    settings,
    updateSettings,
    dragModeActive,
    setGhostLine
  } = useNoteStore();

  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [volume, setVolume] = useState(0.65);
  const [muted, setMuted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tick, setTick] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const oscNodesRef = useRef<OscillatorNode[]>([]);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const pos = widgets.music;
  const activeTrack = BUILTIN_TRACKS[trackIndex] || BUILTIN_TRACKS[0];
  const displayTitle = settings.musicTrackPath ? settings.musicTrackTitle : activeTrack.title;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setTick(t => t + 1);
      setElapsed(prev => (prev + 1 >= activeTrack.duration ? 0 : prev + 1));
    }, 250);
    return () => clearInterval(timer);
  }, [isPlaying, activeTrack.duration]);

  // Ambient Web Audio pad for built-in lofi tracks when no local audio file is loaded
  useEffect(() => {
    if (settings.musicTrackPath && audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
      if (isPlaying) audioRef.current.play().catch(() => {});
      else audioRef.current.pause();
      return;
    }

    if (isPlaying) {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = audioCtxRef.current || new AudioCtx();
        audioCtxRef.current = ctx;
        if (ctx.state === 'suspended') ctx.resume();

        const gain = ctx.createGain();
        gain.gain.value = muted ? 0 : volume * 0.045;
        gain.connect(ctx.destination);
        gainNodeRef.current = gain;

        const freqs = [activeTrack.baseFreq, activeTrack.baseFreq * 1.25, activeTrack.baseFreq * 1.5];
        const oscs = freqs.map((f, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx === 0 ? 'sine' : 'triangle';
          osc.frequency.value = f;
          osc.connect(gain);
          osc.start();
          return osc;
        });
        oscNodesRef.current = oscs;
      } catch {
        // Ignore audio context autoplay blocks
      }
    } else {
      oscNodesRef.current.forEach(o => {
        try {
          o.stop();
          o.disconnect();
        } catch {}
      });
      oscNodesRef.current = [];
    }

    return () => {
      oscNodesRef.current.forEach(o => {
        try {
          o.stop();
          o.disconnect();
        } catch {}
      });
      oscNodesRef.current = [];
    };
  }, [isPlaying, trackIndex, settings.musicTrackPath]);

  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = muted ? 0 : volume * 0.045;
    }
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  if (!pos.visible) return null;

  const formatSec = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const elapsedSeconds = Math.floor(elapsed / 4);
  const remainingSeconds = Math.max(0, activeTrack.duration - elapsedSeconds);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!settings.enableDrag && !dragModeActive) return;
    if ((e.target as HTMLElement).closest('button, input')) return;
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;
    const initX = pos.x;
    const initY = pos.y;
    const rect = cardRef.current?.getBoundingClientRect();
    const elemW = rect?.width || 336;
    const elemH = rect?.height || 124;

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
      updateWidgetPos('music', next.x, next.y);
    };

    const onUp = () => {
      setGhostLine({ x: null, y: null });
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleLoadLocalAudio = async () => {
    setMenuOpen(false);
    if (!window.electronAPI) return;
    const file = await window.electronAPI.openFileDialog('audio');
    if (file) {
      const name = file.split(/[\\/]/).pop()?.replace(/\.[^/.]+$/, '') || 'Local Audio';
      updateSettings({ musicTrackPath: file, musicTrackTitle: name });
      setElapsed(0);
      setIsPlaying(true);
    }
  };

  return (
    <div
      ref={cardRef}
      onMouseDown={handleMouseDown}
      onContextMenu={e => e.stopPropagation()}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        fontFamily: settings.activeFont || 'Inter'
      }}
      className={`fixed z-20 w-[336px] rounded-2xl px-4 py-3 widget-glass text-white transition-shadow ${
        dragModeActive ? 'ring-1 ring-white/50 cursor-grab active:cursor-grabbing' : ''
      }`}
    >
      {settings.musicTrackPath && <audio ref={audioRef} src={settings.musicTrackPath} loop />}

      {/* Header */}
      <div className="flex items-center justify-between text-[11px] mb-2">
        <div className="truncate pr-2 text-white/85">
          <span className="text-white/60">Now Playing: </span>
          <span className="font-semibold text-white">{displayTitle}</span>
        </div>
        <div className="relative">
          <button
            onClick={() => setMenuOpen(v => !v)}
            className="p-1 rounded-lg hover:bg-white/15 text-white/75 hover:text-white transition-colors"
            title="Audio Track Options"
          >
            <MoreHorizontal size={14} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-6 w-52 rounded-xl studio-glass p-1.5 z-50 text-xs anim-fade-in">
              {BUILTIN_TRACKS.map((tr, i) => (
                <button
                  key={tr.title}
                  onClick={() => {
                    updateSettings({ musicTrackPath: undefined, musicTrackTitle: tr.title });
                    setTrackIndex(i);
                    setElapsed(0);
                    setMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/15 truncate text-white/85"
                >
                  {tr.title}
                </button>
              ))}
              <div className="h-px bg-white/15 my-1" />
              <button
                onClick={handleLoadLocalAudio}
                className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/15 flex items-center gap-2 text-purple-200"
              >
                <FolderOpen size={12} /> Load Local Audio...
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Waveform Visualizer */}
      <div className="flex items-center gap-2.5 mb-2.5">
        <span className="text-[10px] font-mono text-white/70 tabular-nums w-8">
          {formatSec(elapsedSeconds)}
        </span>
        <div className="flex-1 flex items-center justify-between h-7 gap-[2px]">
          {WAVE_BARS.map((baseH, idx) => {
            const dynamic = isPlaying
              ? Math.max(0.15, Math.min(1, baseH + Math.sin(tick * 0.7 + idx * 0.65) * 0.28))
              : baseH;
            return (
              <div
                key={idx}
                className="w-[2px] rounded-full bg-white/85 transition-all duration-150"
                style={{
                  height: `${Math.round(dynamic * 24)}px`,
                  opacity: isPlaying ? 0.55 + dynamic * 0.45 : 0.65
                }}
              />
            );
          })}
        </div>
        <span className="text-[10px] font-mono text-white/70 tabular-nums w-10 text-right">
          -{formatSec(remainingSeconds)}
        </span>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="w-20" />
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              setTrackIndex(i => (i - 1 + BUILTIN_TRACKS.length) % BUILTIN_TRACKS.length);
              setElapsed(0);
            }}
            className="text-white/80 hover:text-white transition-colors"
            title="Previous Track"
          >
            <SkipBack size={14} fill="currentColor" />
          </button>
          <button
            onClick={() => setIsPlaying(p => !p)}
            className="text-white hover:scale-110 transition-transform"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
          </button>
          <button
            onClick={() => {
              setTrackIndex(i => (i + 1) % BUILTIN_TRACKS.length);
              setElapsed(0);
            }}
            className="text-white/80 hover:text-white transition-colors"
            title="Next Track"
          >
            <SkipForward size={14} fill="currentColor" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 w-20 justify-end">
          <button
            onClick={() => setMuted(m => !m)}
            className="text-white/75 hover:text-white"
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={muted ? 0 : volume}
            onChange={e => {
              setMuted(false);
              setVolume(parseFloat(e.target.value));
            }}
            className="studio-slider w-12"
          />
        </div>
      </div>
    </div>
  );
};
