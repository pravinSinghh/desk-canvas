import React, { useEffect, useRef } from 'react';
import { useNoteStore } from '../store/useNoteStore';
import { initTwilightHorizon } from '../wallpapers/TwilightHorizon';
import { initCosmicNebula } from '../wallpapers/CosmicNebula';
import { initMatrixRain } from '../wallpapers/MatrixRain';
import { initAuroraMesh } from '../wallpapers/AuroraMesh';
import { initSynthwaveHorizon } from '../wallpapers/SynthwaveHorizon';
import { initZenClock } from '../wallpapers/ZenClock';

function toSafeMediaUrl(filePath?: string): string | undefined {
  if (!filePath) return undefined;
  return `deskmedia://local?file=${encodeURIComponent(filePath)}`;
}

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

export const WallpaperCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const settings = useNoteStore(s => s.settings);
  const wallpaperPaused = useNoteStore(s => s.wallpaperPaused);
  const onBatteryPower = useNoteStore(s => s.onBatteryPower);

  const effectiveBatterySaver = settings.batterySaver && onBatteryPower;

  useEffect(() => {
    if (videoRef.current) {
      if (wallpaperPaused) videoRef.current.pause();
      else videoRef.current.play().catch(() => {});
    }
  }, [wallpaperPaused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || wallpaperPaused) return;

    let cleanup: (() => void) | undefined;

    switch (settings.wallpaperPreset) {
      case 'twilight':
        cleanup = initTwilightHorizon(canvas, {
          speed: settings.wallpaperSpeed,
          batterySaver: effectiveBatterySaver
        });
        break;
      case 'nebula':
        cleanup = initCosmicNebula(canvas, {
          density: settings.particleDensity,
          speed: settings.wallpaperSpeed
        });
        break;
      case 'matrix':
        cleanup = initMatrixRain(canvas, { speed: settings.wallpaperSpeed });
        break;
      case 'aurora':
        cleanup = initAuroraMesh(canvas, { speed: settings.wallpaperSpeed });
        break;
      case 'synthwave':
        cleanup = initSynthwaveHorizon(canvas, { speed: settings.wallpaperSpeed });
        break;
      case 'zen':
        cleanup = initZenClock(canvas, { font: settings.activeFont });
        break;
      default:
        break;
    }

    return () => {
      if (cleanup) cleanup();
    };
  }, [
    settings.wallpaperPreset,
    settings.wallpaperSpeed,
    settings.particleDensity,
    settings.activeFont,
    effectiveBatterySaver,
    wallpaperPaused
  ]);

  const videoSrc = toSafeMediaUrl(settings.wallpaperVideoPath);
  const safeCustomUrl = isSafeHttpUrl(settings.wallpaperCustomUrl) ? settings.wallpaperCustomUrl : undefined;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      style={{ opacity: settings.wallpaperOpacity }}
    >
      {settings.wallpaperPreset === 'video' && videoSrc ? (
        <video
          ref={videoRef}
          src={videoSrc}
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        />
      ) : settings.wallpaperPreset === 'custom_url' && safeCustomUrl ? (
        <iframe
          src={safeCustomUrl}
          sandbox="allow-scripts allow-same-origin"
          className="w-full h-full border-0 pointer-events-auto"
          title="Custom Live Wallpaper Shader"
        />
      ) : (
        <canvas ref={canvasRef} className="w-full h-full block" />
      )}
    </div>
  );
};
