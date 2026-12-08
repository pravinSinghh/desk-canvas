export function initAuroraMesh(canvas: HTMLCanvasElement, options: { speed?: number }) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  const speed = options.speed || 1.0;
  let time = 0;

  const handleResize = () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  };
  window.addEventListener('resize', handleResize);

  let animId: number;

  const render = () => {
    time += 0.006 * speed;
    ctx.clearRect(0, 0, width, height);

    // Deep dark background
    ctx.fillStyle = '#060913';
    ctx.fillRect(0, 0, width, height);

    // Render 3 flowing aurora waves
    const colors = [
      'rgba(56, 189, 248, 0.45)', // Cyan
      'rgba(168, 85, 247, 0.45)', // Purple
      'rgba(52, 211, 153, 0.35)'  // Emerald
    ];

    for (let waveIndex = 0; waveIndex < 3; waveIndex++) {
      ctx.beginPath();
      const waveColor = colors[waveIndex];

      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 15) {
        const y =
          height * 0.45 +
          Math.sin(x * 0.003 + time + waveIndex * 1.5) * 80 +
          Math.cos(x * 0.006 - time * 0.8) * 50 +
          waveIndex * 70;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();

      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, waveColor);
      gradient.addColorStop(1, 'rgba(15, 23, 42, 0)');

      ctx.fillStyle = gradient;
      ctx.fill();
    }

    animId = requestAnimationFrame(render);
  };

  render();

  return () => {
    cancelAnimationFrame(animId);
    window.removeEventListener('resize', handleResize);
  };
}
