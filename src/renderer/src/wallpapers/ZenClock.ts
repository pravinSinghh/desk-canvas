export function initZenClock(canvas: HTMLCanvasElement, options: { font?: string }) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  const fontName = options.font || 'Outfit';

  const handleResize = () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  };
  window.addEventListener('resize', handleResize);

  let animId: number;
  let phase = 0;

  const render = () => {
    phase += 0.02;

    // Dark sleek gradient background
    const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 50, width / 2, height / 2, width * 0.8);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(1, '#020617');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Audio-reactive style sine waves behind clock
    ctx.lineWidth = 2;
    for (let wave = 0; wave < 3; wave++) {
      ctx.beginPath();
      ctx.strokeStyle = wave === 0 ? 'rgba(56, 189, 248, 0.25)' : wave === 1 ? 'rgba(168, 85, 247, 0.2)' : 'rgba(52, 211, 153, 0.2)';
      for (let x = 0; x < width; x += 10) {
        const y = height / 2 + Math.sin(x * 0.005 + phase + wave) * (40 + wave * 25);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Time Formatting
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const dateStr = now.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });

    // Draw Live Digital Clock
    ctx.shadowBlur = 30;
    ctx.shadowColor = '#38bdf8';
    ctx.fillStyle = '#ffffff';

    ctx.font = `600 ${Math.min(width * 0.12, 130)}px "${fontName}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${hours}:${minutes}:${seconds}`, width / 2, height / 2 - 20);

    ctx.shadowBlur = 10;
    ctx.font = `400 ${Math.min(width * 0.025, 24)}px "${fontName}", sans-serif`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText(dateStr, width / 2, height / 2 + 75);

    ctx.shadowBlur = 0;
    animId = requestAnimationFrame(render);
  };

  render();

  return () => {
    cancelAnimationFrame(animId);
    window.removeEventListener('resize', handleResize);
  };
}
