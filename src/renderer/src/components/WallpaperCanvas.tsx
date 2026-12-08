import React, { useEffect, useRef } from 'react';
import { useNoteStore } from '../store/useNoteStore';
import { initTwilightHorizon } from '../wallpapers/TwilightHorizon';
import { initCosmicNebula } from '../wallpapers/CosmicNebula';
import { initMatrixRain } from '../wallpapers/MatrixRain';
import { initAuroraMesh } from '../wallpapers/AuroraMesh';
import { initSynthwaveHorizon } from '../wallpapers/SynthwaveHorizon';
import { initZenClock } from '../wallpapers/ZenClock';

export const WallpaperCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const settings = useNoteStore(s => s.settings);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cleanup: (() => void) | undefined;

    switch (settings.wallpaperPreset) {
      case 'twilight':
        cleanup = initTwilightHorizon(canvas, {
          speed: settings.wallpaperSpeed,
          batterySaver: settings.batterySaver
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
    settings.batterySaver
  ]);

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      style={{ opacity: settings.wallpaperOpacity }}
    >
      {settings.wallpaperPreset === 'video' && settings.wallpaperVideoPath ? (
        <video
          ref={videoRef}
          src={settings.wallpaperVideoPath}
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        />
      ) : settings.wallpaperPreset === 'custom_url' && settings.wallpaperCustomUrl ? (
        <iframe
          src={settings.wallpaperCustomUrl}
          className="w-full h-full border-0 pointer-events-auto"
          title="Custom Live Wallpaper Shader"
        />
      ) : (
        <canvas ref={canvasRef} className="w-full h-full block" />
      )}
    </div>
  );
};
