import React from 'react';
import { Sparkles } from 'lucide-react';
import { useNoteStore } from '../store/useNoteStore';

export const LaunchTransitionOverlay: React.FC = () => {
  const { launchingApp, canvasWindowFocused, settings } = useNoteStore();
  const showBackdropVeil = settings.dimBehindExternalApps && !canvasWindowFocused;

  return (
    <>
      {/* Subtle Ambient Focus Backdrop when an external Windows app is active in front */}
      <div
        className={`fixed inset-0 pointer-events-none z-25 bg-[#0c0720]/45 backdrop-blur-[2px] transition-opacity duration-500 ${
          showBackdropVeil ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Smooth App Launch / Switch Transition Card */}
      {launchingApp && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          <div
            style={{ fontFamily: settings.activeFont || 'Inter' }}
            className="studio-glass rounded-3xl px-7 py-5 flex items-center gap-4 text-white anim-fade-in shadow-2xl border border-white/30"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              {launchingApp.iconDataUrl ? (
                <img
                  src={launchingApp.iconDataUrl}
                  alt={launchingApp.name}
                  className="w-8 h-8 object-contain"
                />
              ) : (
                <Sparkles size={22} className="text-purple-200 animate-pulse" />
              )}
            </div>
            <div className="min-w-[180px] max-w-[300px]">
              <div className="text-[10px] uppercase tracking-[0.18em] text-purple-200/85 font-semibold">
                {launchingApp.actionLabel}
              </div>
              <div className="text-base font-semibold text-white truncate mt-0.5">
                {launchingApp.name}
              </div>
              <div className="mt-2 h-[3px] w-full rounded-full bg-white/15 overflow-hidden">
                <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-purple-300 via-white to-fuchsia-300 animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
