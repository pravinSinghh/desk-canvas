import React from 'react';
import { useNoteStore } from '../store/useNoteStore';

interface LivePreviewProps {
  environment?: 'home' | 'lock';
  title?: string;
  subtitle?: string;
  compact?: boolean;
  onClick?: () => void;
  showPhysicsGuides?: boolean;
  showAppOverlaySample?: boolean;
}

export const StudioLivePreview: React.FC<LivePreviewProps> = ({
  environment = 'home',
  title,
  subtitle,
  compact = false,
  onClick,
  showPhysicsGuides = false,
  showAppOverlaySample = false
}) => {
  const { settings, widgets, quotes, activeQuoteIndex, notes, displayInfo } = useNoteStore();
  const activeQuote = quotes[activeQuoteIndex % Math.max(1, quotes.length)];

  const isLock = environment === 'lock';
  const showWinTaskbar = !isLock && settings.desktopMode !== 'workerw' && !displayInfo.taskbarAutoHidden;

  const effectiveTaskbar: 'compact' | 'full' | 'hidden' = (() => {
    if (isLock) return 'hidden';
    if (!widgets.taskbar?.visible || settings.taskbarMode === 'hidden') return 'hidden';
    if (settings.taskbarMode === 'full') return 'full';
    if (settings.taskbarMode === 'compact') return 'compact';
    return displayInfo.taskbarAutoHidden || settings.desktopMode === 'workerw' ? 'full' : 'compact';
  })();

  const renderWallpaperBackdrop = () => {
    switch (settings.wallpaperPreset) {
      case 'matrix':
        return (
          <div className="absolute inset-0 bg-gradient-to-b from-[#041d15] to-[#02080a]">
            <div className="absolute inset-0 opacity-45 font-mono text-[6px] leading-none text-emerald-400 tracking-widest overflow-hidden select-none p-1">
              0101 1011 0010 1101 0110 1001 0101 1010 0011 1100 1010 0110
            </div>
          </div>
        );
      case 'nebula':
        return (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_35%_35%,#2e1b69_0%,#0b1026_70%)]">
            <svg viewBox="0 0 200 120" className="w-full h-full opacity-70">
              <line x1="30" y1="25" x2="78" y2="52" stroke="#7dd3fc" strokeWidth="0.6" />
              <line x1="78" y1="52" x2="145" y2="38" stroke="#c084fc" strokeWidth="0.6" />
              <line x1="78" y1="52" x2="118" y2="88" stroke="#38bdf8" strokeWidth="0.6" />
              <circle cx="30" cy="25" r="2.2" fill="#38bdf8" />
              <circle cx="78" cy="52" r="2.5" fill="#c084fc" />
              <circle cx="145" cy="38" r="2" fill="#f472b6" />
              <circle cx="118" cy="88" r="2" fill="#34d399" />
            </svg>
          </div>
        );
      case 'aurora':
        return (
          <div className="absolute inset-0 bg-[#060913]">
            <svg viewBox="0 0 200 120" preserveAspectRatio="none" className="w-full h-full">
              <path d="M0,75 Q55,35 110,68 T200,52 L200,120 L0,120 Z" fill="rgba(56,189,248,0.45)" />
              <path d="M0,90 Q70,48 135,78 T200,66 L200,120 L0,120 Z" fill="rgba(168,85,247,0.45)" />
            </svg>
          </div>
        );
      case 'synthwave':
        return (
          <div className="absolute inset-0 bg-gradient-to-b from-[#170736] via-[#5d156d] to-[#0a0319]">
            <div className="absolute left-1/2 -translate-x-1/2 top-5 w-10 h-10 rounded-full bg-gradient-to-b from-yellow-300 via-pink-500 to-purple-700 opacity-90" />
            <div className="absolute inset-x-0 bottom-0 h-10 border-t border-cyan-300/70 bg-[linear-gradient(90deg,rgba(0,240,255,0.22)_1px,transparent_1px),linear-gradient(rgba(0,240,255,0.22)_1px,transparent_1px)] bg-[length:14px_8px]" />
          </div>
        );
      case 'zen':
        return (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,#172554_0%,#020617_85%)]">
            <svg viewBox="0 0 200 120" preserveAspectRatio="none" className="w-full h-full opacity-50">
              <path d="M0,65 Q50,35 100,65 T200,65" fill="none" stroke="#38bdf8" strokeWidth="1.5" />
              <path d="M0,70 Q50,95 100,70 T200,70" fill="none" stroke="#a855f7" strokeWidth="1.2" />
            </svg>
          </div>
        );
      case 'video':
        return (
          <div className="absolute inset-0 bg-gradient-to-br from-[#3b1d70] via-[#271b59] to-[#0e0a27] flex items-center justify-center">
            <span className="text-[8px] px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-white/85">
              MP4 Video Loop
            </span>
          </div>
        );
      case 'custom_url':
        return (
          <div className="absolute inset-0 bg-gradient-to-br from-[#23194d] to-[#0f172a] flex items-center justify-center">
            <span className="text-[8px] px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-white/85">
              Web Shader URL
            </span>
          </div>
        );
      case 'twilight':
      default:
        return (
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, #8546d2 0%, #c86ee6 55%, #252673 76%, #0b0e2e 100%)'
            }}
          >
            <svg viewBox="0 0 200 110" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
              <circle cx="28" cy="18" r="0.8" fill="#fff" opacity="0.8" />
              <circle cx="164" cy="14" r="0.9" fill="#fff" opacity="0.7" />
              <circle cx="130" cy="24" r="0.6" fill="#fff" opacity="0.6" />
              <path
                d="M0,74 L24,50 L54,60 L92,70 L145,42 L176,34 L200,48 L200,110 L0,110 Z"
                fill="#37288a"
                opacity="0.9"
              />
              <path
                d="M0,84 Q45,78 88,100 L114,100 Q158,76 200,82 L200,110 L0,110 Z"
                fill="#0b0e2e"
              />
            </svg>
          </div>
        );
    }
  };

  const containerHeight = compact ? 'h-[118px]' : 'h-[156px]';

  return (
    <div
      onClick={onClick}
      className={`w-full text-center ${onClick ? 'cursor-pointer group' : ''}`}
    >
      <div
        className={`relative w-full ${containerHeight} rounded-xl overflow-hidden border border-white/25 shadow-lg ${
          onClick ? 'group-hover:border-white/55 transition-all' : ''
        }`}
      >
        {/* Dynamic Wallpaper Layer */}
        <div className="absolute inset-0" style={{ opacity: settings.wallpaperOpacity }}>
          {renderWallpaperBackdrop()}
        </div>

        {/* Snap-to-Grid Overlay Indicator */}
        {showPhysicsGuides && settings.snapToGrid && (
          <div
            className="absolute inset-0 pointer-events-none opacity-35"
            style={{
              backgroundImage:
                'radial-gradient(circle, rgba(255,255,255,0.65) 0.7px, transparent 0.7px)',
              backgroundSize: `${Math.max(8, Math.round(settings.gridSize / 1.6))}px ${Math.max(
                8,
                Math.round(settings.gridSize / 1.6)
              )}px`
            }}
          />
        )}

        {/* Edge Docking Brackets */}
        {showPhysicsGuides && settings.edgeDocking && (
          <div className="absolute inset-1.5 border border-dashed border-sky-200/40 rounded-lg pointer-events-none" />
        )}

        {/* Ambient Dimming behind Open External Apps Sample */}
        {showAppOverlaySample && settings.dimBehindExternalApps && (
          <div className="absolute inset-0 bg-[#0c0720]/45 backdrop-blur-[1px]" />
        )}

        {/* Simulated Widgets Layer */}
        <div className="relative z-10 w-full h-full p-2">
          {/* Music Card */}
          {!isLock && widgets.music.visible && (
            <div className="absolute top-2 left-2 w-16 h-6 rounded-md bg-white/18 border border-white/25 backdrop-blur-xs flex items-center px-1 gap-0.5">
              <div className="w-1 h-2 bg-white/80 rounded-full" />
              <div className="w-1 h-3.5 bg-white/90 rounded-full" />
              <div className="w-1 h-2.5 bg-white/75 rounded-full" />
              <div className="w-1 h-3 bg-white/85 rounded-full" />
              <span className="text-[5px] text-white/80 truncate ml-0.5">Lofi</span>
            </div>
          )}

          {/* Note Icons */}
          {!isLock && notes.length > 0 && (
            <div className="absolute top-10 left-2.5 flex flex-col gap-1">
              {notes.slice(0, 2).map(n => (
                <div
                  key={n.id}
                  className="w-4 h-4 rounded-md bg-white/18 border border-white/30 flex items-center justify-center"
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: n.color }} />
                </div>
              ))}
            </div>
          )}

          {/* Clock & Weather */}
          {(isLock || widgets.clock.visible) && (
            <div
              className="absolute top-2.5 left-1/2 -translate-x-1/2 flex flex-col items-center"
              style={{
                fontFamily: settings.activeFont || 'Inter',
                transform: `translateX(-50%) scale(${Math.min(1.12, Math.max(0.82, settings.textScale))})`
              }}
            >
              <div
                className="text-[20px] leading-none text-white drop-shadow"
                style={{ fontWeight: Math.min(700, settings.fontWeight + 100) }}
              >
                12:06
              </div>
              <div
                className="text-[6px] tracking-[0.22em] text-white/90 mt-0.5"
                style={{ fontWeight: settings.fontWeight }}
              >
                THURSDAY
              </div>
              <div className="text-[4.5px] text-white/70">18°C Clear</div>
            </div>
          )}

          {/* Quote Sample */}
          {(isLock ? settings.lockScreenSync : widgets.quote.visible) && activeQuote && (
            <div
              style={{
                fontFamily: `"${settings.serifFont}", Georgia, serif`,
                fontWeight: settings.fontWeight,
                transform: `scale(${Math.min(1.12, Math.max(0.85, settings.textScale))})`,
                transformOrigin: 'left bottom'
              }}
              className={`absolute left-3 max-w-[46%] text-left text-[6.5px] leading-tight text-white/95 drop-shadow ${
                showWinTaskbar ? 'bottom-7' : 'bottom-5'
              }`}
            >
              {activeQuote.text.slice(0, 56)}...
            </div>
          )}

          {/* Daily Focus Card */}
          {!isLock && widgets.focus.visible && (
            <div className="absolute top-5 right-2 w-[27%] h-[58%] rounded-md bg-white/16 border border-white/25 backdrop-blur-xs p-1 flex flex-col gap-0.5 text-left">
              <div className="text-[4px] tracking-wider text-white/70">01 / FOCUS</div>
              <div className="h-1 w-full rounded-full bg-white/25 overflow-hidden">
                <div className="h-full w-2/3 bg-white rounded-full" />
              </div>
              <div className="h-0.5 w-4/5 bg-white/45 rounded-full mt-0.5" />
              <div className="h-0.5 w-3/5 bg-white/35 rounded-full" />
              <div className="h-0.5 w-4/6 bg-white/30 rounded-full" />
            </div>
          )}

          {/* Ghost-Line Crosshair Sample */}
          {showPhysicsGuides && settings.ghostLineHover && (
            <>
              <div className="absolute top-0 bottom-0 left-[29%] border-l border-dashed border-white/60" />
              <div className="absolute left-0 right-0 top-[44%] border-t border-dashed border-white/60" />
            </>
          )}

          {/* Sample External App Window (for Transition/Dimming preview) */}
          {showAppOverlaySample && (
            <div className="absolute inset-x-8 top-4 bottom-6 rounded-lg bg-slate-900/90 border border-white/35 shadow-xl flex flex-col overflow-hidden">
              <div className="h-2.5 bg-slate-800 px-1.5 flex items-center justify-between">
                <span className="text-[4.5px] text-white/80">External App Window</span>
                <span className="text-[4.5px] text-white/50">● ● ●</span>
              </div>
              <div className="flex-1 flex items-center justify-center text-[6px] text-purple-200/90">
                {settings.smoothAppTransitions ? 'Smooth DeskCanvas Transition' : 'Standard Launch'}
              </div>
            </div>
          )}

          {/* DeskCanvas Search & Taskbar Layer */}
          {!isLock && effectiveTaskbar === 'compact' && (
            <>
              <div
                className={`absolute left-2 h-3 px-1.5 rounded-md bg-white/22 border border-white/30 flex items-center gap-0.5 ${
                  showWinTaskbar ? 'bottom-3' : 'bottom-1.5'
                }`}
              >
                <span className="text-[5px] text-white font-semibold">Apps</span>
              </div>
              {widgets.search.visible && (
                <div
                  className={`absolute left-1/2 -translate-x-1/2 w-20 h-3 rounded-full bg-white/20 border border-white/30 flex items-center justify-center ${
                    showWinTaskbar ? 'bottom-3' : 'bottom-1.5'
                  }`}
                >
                  <span className="text-[4.5px] text-white/75">Search...</span>
                </div>
              )}
              <div
                className={`absolute right-2 h-3 px-1.5 rounded-md bg-white/20 border border-white/30 flex items-center ${
                  showWinTaskbar ? 'bottom-3' : 'bottom-1.5'
                }`}
              >
                <span className="text-[5px] text-white">+ Note</span>
              </div>
            </>
          )}

          {!isLock && effectiveTaskbar === 'full' && (
            <>
              {widgets.search.visible && (
                <div
                  className={`absolute left-1/2 -translate-x-1/2 w-20 h-2.5 rounded-full bg-white/20 border border-white/30 flex items-center justify-center ${
                    showWinTaskbar ? 'bottom-5.5' : 'bottom-4'
                  }`}
                >
                  <span className="text-[4.5px] text-white/75">Search...</span>
                </div>
              )}
              <div
                className={`absolute inset-x-0 h-3 bg-white/22 border-t border-white/30 flex items-center justify-between px-1.5 ${
                  showWinTaskbar ? 'bottom-2' : 'bottom-0'
                }`}
              >
                <span className="text-[5px] font-semibold text-white">Apps · Windows</span>
                <span className="text-[4.5px] text-white/80">12:06</span>
              </div>
            </>
          )}

          {!isLock && effectiveTaskbar === 'hidden' && widgets.search.visible && (
            <div
              className={`absolute left-1/2 -translate-x-1/2 w-20 h-3 rounded-full bg-white/20 border border-white/30 flex items-center justify-center ${
                showWinTaskbar ? 'bottom-3' : 'bottom-1.5'
              }`}
            >
              <span className="text-[4.5px] text-white/75">Search...</span>
            </div>
          )}

          {/* Windows Default Taskbar Strip */}
          {showWinTaskbar && (
            <div className="absolute inset-x-0 bottom-0 h-2 bg-[#070918]/90 border-t border-white/15 flex items-center justify-center gap-1">
              <span className="w-1.5 h-1 rounded-xs bg-sky-400/80" />
              <span className="w-1.5 h-1 rounded-xs bg-white/50" />
              <span className="w-1.5 h-1 rounded-xs bg-purple-400/90" />
            </div>
          )}
        </div>
      </div>

      {title && <div className="mt-1.5 text-[11px] font-semibold text-white">{title}</div>}
      {subtitle && <div className="text-[10px] text-white/60">{subtitle}</div>}
    </div>
  );
};
