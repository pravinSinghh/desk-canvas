import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  MoreHorizontal,
  FolderOpen,
  Radio,
  Music2
} from 'lucide-react';
import { useNoteStore } from '../store/useNoteStore';
import { SystemMediaState } from '../types';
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
    wallpaperPaused,
    setGhostLine
  } = useNoteStore();

  const [localPlaying, setLocalPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [localElapsed, setLocalElapsed] = useState(0);
  const [volume, setVolume] = useState(0.65);
  const [muted, setMuted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tick, setTick] = useState(0);

  const [systemMedia, setSystemMedia] = useState<SystemMediaState | null>(null);
  const [syncedPosSec, setSyncedPosSec] = useState(0);
  const lastTrackKeyRef = useRef('');
  const lastReportedPosRef = useRef(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const oscNodesRef = useRef<OscillatorNode[]>([]);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const pos = widgets.music;
  const activeTrack = BUILTIN_TRACKS[trackIndex] || BUILTIN_TRACKS[0];

  const isSyncedActive = Boolean(settings.systemMediaSync && systemMedia?.available);
  const isPlaying = isSyncedActive ? systemMedia?.status === 'Playing' : localPlaying;

  // Poll Windows Global System Media Transport Controls (Chrome YouTube, Spotify, Edge, VLC, etc.)
  useEffect(() => {
    if (!pos.visible || wallpaperPaused || !window.electronAPI?.getSystemMedia) {
      return;
    }

    let cancelled = false;
    const poll = async () => {
      try {
        const res = await window.electronAPI!.getSystemMedia();
        if (cancelled || !res) return;
        setSystemMedia(res);

        const trackKey = `${res.source}|${res.title}|${res.artist}`;
        if (trackKey !== lastTrackKeyRef.current) {
          lastTrackKeyRef.current = trackKey;
          lastReportedPosRef.current = res.position;
          setSyncedPosSec(res.position);
        } else if (Math.abs(res.position - lastReportedPosRef.current) > 2.2) {
          lastReportedPosRef.current = res.position;
          setSyncedPosSec(res.position);
        }
      } catch {}
    };

    poll();
    const interval = setInterval(poll, settings.systemMediaSync ? 1600 : 3200);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [pos.visible, settings.systemMediaSync, wallpaperPaused]);

  // Waveform animation & smooth timeline progress tick (250ms)
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setTick(t => t + 1);
      if (isSyncedActive) {
        setSyncedPosSec(prev => {
          const maxD = systemMedia?.duration || 0;
          if (maxD > 0 && prev + 0.25 >= maxD) return maxD;
          return prev + 0.25;
        });
      } else {
        setLocalElapsed(prev => (prev + 1 >= activeTrack.duration * 4 ? 0 : prev + 1));
      }
    }, 250);
    return () => clearInterval(timer);
  }, [isPlaying, isSyncedActive, systemMedia?.duration, activeTrack.duration]);

  // Ambient Web Audio pad for built-in lofi tracks (disabled automatically while synced to external system audio)
  useEffect(() => {
    const shouldPlayLocal = localPlaying && !isSyncedActive;

    if (settings.musicTrackPath && audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
      if (shouldPlayLocal) audioRef.current.play().catch(() => {});
      else audioRef.current.pause();
      return;
    }

    if (shouldPlayLocal) {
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
      } catch {}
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
  }, [localPlaying, isSyncedActive, trackIndex, settings.musicTrackPath]);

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
    const safe = Math.max(0, Math.floor(s));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const elapsedSeconds = isSyncedActive ? Math.floor(syncedPosSec) : Math.floor(localElapsed / 4);
  const totalDuration = isSyncedActive ? Math.floor(systemMedia?.duration || 0) : activeTrack.duration;
  const remainingSeconds = Math.max(0, totalDuration - elapsedSeconds);

  const displayTitle = isSyncedActive
    ? systemMedia?.title || 'System Media Playing'
    : settings.musicTrackPath
    ? settings.musicTrackTitle
    : activeTrack.title;

  const displaySub = isSyncedActive
    ? [systemMedia?.artist, systemMedia?.source].filter(Boolean).join(' · ')
    : 'Local Ambient';

  const handleTogglePlay = async () => {
    if (isSyncedActive && window.electronAPI?.sendMediaCommand) {
      const next = await window.electronAPI.sendMediaCommand('TOGGLE');
      if (next) setSystemMedia(next);
    } else {
      setLocalPlaying(p => !p);
    }
  };

  const handlePrev = async () => {
    if (isSyncedActive && window.electronAPI?.sendMediaCommand) {
      const next = await window.electronAPI.sendMediaCommand('PREV');
      if (next) setSystemMedia(next);
    } else {
      setTrackIndex(i => (i - 1 + BUILTIN_TRACKS.length) % BUILTIN_TRACKS.length);
      setLocalElapsed(0);
    }
  };

  const handleNext = async () => {
    if (isSyncedActive && window.electronAPI?.sendMediaCommand) {
      const next = await window.electronAPI.sendMediaCommand('NEXT');
      if (next) setSystemMedia(next);
    } else {
      setTrackIndex(i => (i + 1) % BUILTIN_TRACKS.length);
      setLocalElapsed(0);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!settings.enableDrag && !dragModeActive) return;
    if ((e.target as HTMLElement).closest('button, input')) return;
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;
    const initX = pos.x;
    const initY = pos.y;
    const rect = cardRef.current?.getBoundingClientRect();
    const elemW = rect?.width || 344;
    const elemH = rect?.height || 132;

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
      updateSettings({ systemMediaSync: false, musicTrackPath: file, musicTrackTitle: name });
      setLocalElapsed(0);
      setLocalPlaying(true);
    }
  };

  const audioSrc = settings.musicTrackPath
    ? `deskmedia://local?file=${encodeURIComponent(settings.musicTrackPath)}`
    : undefined;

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
      className={`fixed z-20 w-[346px] rounded-2xl px-4 py-3 widget-glass text-white transition-shadow ${
        dragModeActive ? 'ring-1 ring-white/50 cursor-grab active:cursor-grabbing' : ''
      }`}
    >
      {audioSrc && <audio ref={audioRef} src={audioSrc} loop />}

      {/* Header with Album Art / Source Pill */}
      <div className="flex items-center justify-between gap-2 text-[11px] mb-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {isSyncedActive && systemMedia?.thumbnailDataUrl ? (
            <img
              src={systemMedia.thumbnailDataUrl}
              alt=""
              className="w-8 h-8 rounded-lg object-cover border border-white/25 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-white/12 border border-white/20 flex items-center justify-center shrink-0">
              {isSyncedActive ? (
                <Radio size={14} className={isPlaying ? 'text-emerald-200 animate-pulse' : 'text-purple-200'} />
              ) : (
                <Music2 size={14} className="text-purple-200" />
              )}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold text-white leading-tight" title={displayTitle}>
              {displayTitle}
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-white/65 truncate mt-0.5">
              {isSyncedActive && (
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isPlaying ? 'bg-emerald-300' : 'bg-amber-200'
                  }`}
                />
              )}
              <span className="truncate">{displaySub}</span>
            </div>
          </div>
        </div>

        <div className="relative shrink-0">
          <button
            onClick={() => setMenuOpen(v => !v)}
            className="p-1 rounded-lg hover:bg-white/15 text-white/75 hover:text-white transition-colors"
            title="Audio Source & Track Options"
          >
            <MoreHorizontal size={14} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-6 w-60 rounded-xl studio-glass p-1.5 z-50 text-xs anim-fade-in">
              <button
                onClick={() => {
                  updateSettings({ systemMediaSync: !settings.systemMediaSync });
                  setMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/15 flex items-center justify-between text-purple-100"
              >
                <span className="flex items-center gap-1.5">
                  <Radio size={12} /> Sync System Audio
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/15">
                  {settings.systemMediaSync ? 'ON' : 'OFF'}
                </span>
              </button>

              {settings.systemMediaSync && systemMedia && systemMedia.sessions.length > 0 && (
                <>
                  <div className="px-2.5 pt-1.5 pb-0.5 text-[9.5px] uppercase tracking-wider text-white/50">
                    Active Sources
                  </div>
                  {systemMedia.sessions.map(s => (
                    <button
                      key={`${s.rawSource}-${s.index}`}
                      onClick={async () => {
                        const updated = await window.electronAPI?.selectMediaSource(s.rawSource);
                        if (updated) setSystemMedia(updated);
                        setMenuOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/15 flex items-center justify-between gap-2 text-white/90"
                    >
                      <span className="truncate">{s.source}: {s.title || 'Media'}</span>
                      <span className="text-[9.5px] text-white/55 shrink-0">{s.status}</span>
                    </button>
                  ))}
                </>
              )}

              <div className="h-px bg-white/15 my-1" />
              <div className="px-2.5 pb-0.5 text-[9.5px] uppercase tracking-wider text-white/50">
                Built-in Ambient
              </div>
              {BUILTIN_TRACKS.map((tr, i) => (
                <button
                  key={tr.title}
                  onClick={() => {
                    updateSettings({
                      systemMediaSync: false,
                      musicTrackPath: undefined,
                      musicTrackTitle: tr.title
                    });
                    setTrackIndex(i);
                    setLocalElapsed(0);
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

      {/* Inline Audio Source Switcher Bar */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar mb-2 pb-0.5">
        {systemMedia?.sessions.map(s => {
          const active =
            isSyncedActive &&
            systemMedia.source === s.source &&
            (!systemMedia.title || !s.title || systemMedia.title === s.title);
          return (
            <button
              key={`${s.rawSource}-${s.index}`}
              onClick={async () => {
                if (!settings.systemMediaSync) {
                  updateSettings({ systemMediaSync: true });
                }
                const updated = await window.electronAPI?.selectMediaSource(s.rawSource);
                if (updated) setSystemMedia(updated);
              }}
              className={`px-2 py-0.5 rounded-full text-[9.5px] font-medium whitespace-nowrap transition-all border shrink-0 flex items-center gap-1 ${
                active
                  ? 'bg-white/25 border-white/45 text-white shadow-sm'
                  : 'bg-white/8 border-white/15 text-white/65 hover:text-white hover:bg-white/15'
              }`}
              title={`${s.source}: ${s.title || 'Media'} (${s.status})`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  s.status === 'Playing' ? 'bg-emerald-300' : 'bg-white/40'
                }`}
              />
              {s.source}
            </button>
          );
        })}
        <button
          onClick={() => updateSettings({ systemMediaSync: false })}
          className={`px-2 py-0.5 rounded-full text-[9.5px] font-medium whitespace-nowrap transition-all border shrink-0 ${
            !isSyncedActive
              ? 'bg-white/25 border-white/45 text-white shadow-sm'
              : 'bg-white/8 border-white/15 text-white/65 hover:text-white hover:bg-white/15'
          }`}
          title="Switch to Built-in Ambient Audio"
        >
          Built-in
        </button>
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
                  opacity: isPlaying ? 0.55 + dynamic * 0.45 : 0.55
                }}
              />
            );
          })}
        </div>
        <span className="text-[10px] font-mono text-white/70 tabular-nums w-10 text-right">
          {totalDuration > 0 ? `-${formatSec(remainingSeconds)}` : '--:--'}
        </span>
      </div>

      {/* Transport Controls */}
      <div className="flex items-center justify-between">
        <div className="w-20 text-[10px] text-white/60 truncate">
          {isSyncedActive ? `${systemMedia?.source} Sync` : 'Built-in'}
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={handlePrev}
            className="text-white/80 hover:text-white transition-colors"
            title="Previous Track"
          >
            <SkipBack size={14} fill="currentColor" />
          </button>
          <button
            onClick={handleTogglePlay}
            className="text-white hover:scale-110 transition-transform"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
          </button>
          <button
            onClick={handleNext}
            className="text-white/80 hover:text-white transition-colors"
            title="Next Track"
          >
            <SkipForward size={14} fill="currentColor" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 w-20 justify-end">
          {!isSyncedActive && (
            <>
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
            </>
          )}
        </div>
      </div>
    </div>
  );
};
