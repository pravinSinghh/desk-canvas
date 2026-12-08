export function initCosmicNebula(canvas: HTMLCanvasElement, options: { density?: number; speed?: number; color?: string }) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  const particleCount = options.density || 90;
  const speedMultiplier = options.speed || 1.0;

  interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    color: string;
    alpha: number;
    pulseSpeed: number;
  }

  const particles: Particle[] = [];
  const colors = ['#38bdf8', '#818cf8', '#c084fc', '#f472b6', '#34d399'];

  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.8 * speedMultiplier,
      vy: (Math.random() - 0.5) * 0.8 * speedMultiplier,
      radius: Math.random() * 2.5 + 1,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: Math.random() * 0.7 + 0.3,
      pulseSpeed: (Math.random() * 0.02 + 0.005) * speedMultiplier
    });
  }

  let mouseX = width / 2;
  let mouseY = height / 2;

  const handleMouseMove = (e: MouseEvent) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  };
  window.addEventListener('mousemove', handleMouseMove);

  const handleResize = () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  };
  window.addEventListener('resize', handleResize);

  let animFrameId: number;

  const render = () => {
    ctx.fillStyle = 'rgba(10, 15, 29, 0.45)';
    ctx.fillRect(0, 0, width, height);

    // Draw Constellations & Gravitational pull
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;

      // Mouse gravity
      const dx = mouseX - p.x;
      const dy = mouseY - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 180) {
        const force = (180 - dist) / 180;
        p.x -= (dx / dist) * force * 1.5;
        p.y -= (dy / dist) * force * 1.5;
      }

      // Draw particle glow
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = p.color;
      ctx.fill();

      // Connect nearby particles
      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const pdx = p.x - p2.x;
        const pdy = p.y - p2.y;
        const pdist = Math.sqrt(pdx * pdx + pdy * pdy);
        if (pdist < 130) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = (130 - pdist) / 130 * 0.35;
          ctx.stroke();
          ctx.globalAlpha = 1.0;
        }
      }
    }

    ctx.shadowBlur = 0;
    animFrameId = requestAnimationFrame(render);
  };

  render();

  return () => {
    cancelAnimationFrame(animFrameId);
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('resize', handleResize);
  };
}
