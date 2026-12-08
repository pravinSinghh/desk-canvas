export function initTwilightHorizon(
  canvas: HTMLCanvasElement,
  options: { speed?: number; batterySaver?: boolean }
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  const speed = options.speed ?? 1.0;
  const targetFpsInterval = options.batterySaver ? 1000 / 30 : 1000 / 60;

  interface Star {
    x: number;
    y: number;
    r: number;
    phase: number;
    twinkleSpeed: number;
  }

  interface Cloud {
    x: number;
    y: number;
    scale: number;
    speed: number;
    alpha: number;
  }

  const stars: Star[] = Array.from({ length: 75 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.52,
    r: Math.random() * 1.6 + 0.5,
    phase: Math.random() * Math.PI * 2,
    twinkleSpeed: 0.015 + Math.random() * 0.025
  }));

  const clouds: Cloud[] = [
    { x: 0.08, y: 0.14, scale: 1.0, speed: 0.00004, alpha: 0.24 },
    { x: 0.34, y: 0.08, scale: 0.85, speed: 0.00003, alpha: 0.18 },
    { x: 0.68, y: 0.16, scale: 1.15, speed: 0.00005, alpha: 0.22 },
    { x: 0.92, y: 0.07, scale: 1.25, speed: 0.000035, alpha: 0.28 },
    { x: 0.18, y: 0.44, scale: 0.95, speed: 0.000025, alpha: 0.22 },
    { x: 0.72, y: 0.46, scale: 1.1, speed: 0.00003, alpha: 0.26 }
  ];

  let time = 0;
  let shipOffset = 0.435;
  let lastRender = 0;
  let animId = 0;

  const handleResize = () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  };
  window.addEventListener('resize', handleResize);

  const drawCloud = (cx: number, cy: number, scale: number, alpha: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.fillStyle = `rgba(245, 210, 255, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(-120, 20);
    ctx.arc(-65, 6, 34, Math.PI * 0.9, Math.PI * 1.95);
    ctx.arc(-15, -10, 44, Math.PI * 1.05, Math.PI * 1.95);
    ctx.arc(48, 0, 38, Math.PI * 1.1, Math.PI * 1.98);
    ctx.arc(92, 12, 22, Math.PI * 1.15, Math.PI * 2);
    ctx.lineTo(135, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const drawPineTree = (x: number, baseY: number, treeH: number, color: string) => {
    ctx.fillStyle = color;
    const tiers = 4;
    for (let t = 0; t < tiers; t++) {
      const tierTop = baseY - treeH + t * (treeH * 0.2);
      const tierBottom = tierTop + treeH * 0.38;
      const halfW = (treeH * 0.14) * (1 + t * 0.42);
      ctx.beginPath();
      ctx.moveTo(x, tierTop);
      ctx.lineTo(x + halfW, tierBottom);
      ctx.lineTo(x - halfW, tierBottom);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(x - treeH * 0.025, baseY - treeH * 0.14, treeH * 0.05, treeH * 0.16);
  };

  const drawShip = (sx: number, sy: number, bob: number, scale: number) => {
    ctx.save();
    ctx.translate(sx, sy + bob);
    ctx.rotate(Math.sin(time * 1.1) * 0.018);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#0c1033';

    // Hull
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.lineTo(44, 0);
    ctx.lineTo(32, 16);
    ctx.lineTo(-30, 16);
    ctx.closePath();
    ctx.fill();

    // Bowsprit
    ctx.strokeStyle = '#0c1033';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(40, 2);
    ctx.lineTo(66, -12);
    ctx.stroke();

    // Masts
    ctx.lineWidth = 2.2;
    [-18, 4, 24].forEach((mx, idx) => {
      const mh = idx === 1 ? 66 : idx === 0 ? 54 : 46;
      ctx.beginPath();
      ctx.moveTo(mx, 2);
      ctx.lineTo(mx, -mh);
      ctx.stroke();

      // Sails
      ctx.beginPath();
      ctx.moveTo(mx, -mh + 6);
      ctx.quadraticCurveTo(mx - 16, -mh + 22, mx - 2, -10);
      ctx.lineTo(mx + 12, -14);
      ctx.quadraticCurveTo(mx + 6, -mh + 18, mx, -mh + 6);
      ctx.fill();
    });

    // Reflection on water
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#090c26';
    ctx.fillRect(-28, 20, 60, 4);
    ctx.fillRect(-18, 28, 40, 3);
    ctx.restore();
  };

  const render = (now: number) => {
    animId = requestAnimationFrame(render);
    if (now - lastRender < targetFpsInterval) return;
    lastRender = now;

    time += 0.015 * speed;

    // 1. Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.72);
    skyGrad.addColorStop(0, '#8546d2');
    skyGrad.addColorStop(0.45, '#b667e4');
    skyGrad.addColorStop(0.85, '#df93e9');
    skyGrad.addColorStop(1, '#f3bcf0');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Central atmospheric glow
    const glow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.36,
      width * 0.02,
      width * 0.5,
      height * 0.38,
      width * 0.45
    );
    glow.addColorStop(0, 'rgba(255, 224, 252, 0.45)');
    glow.addColorStop(0.6, 'rgba(218, 134, 244, 0.16)');
    glow.addColorStop(1, 'rgba(133, 70, 210, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height * 0.75);

    // 2. Twinkling Stars
    for (const s of stars) {
      const alpha = 0.25 + 0.65 * Math.abs(Math.sin(time * s.twinkleSpeed * 40 + s.phase));
      ctx.fillStyle = `rgba(255, 250, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Drifting Clouds
    for (const c of clouds) {
      c.x += c.speed * speed;
      if (c.x > 1.15) c.x = -0.15;
      drawCloud(c.x * width, c.y * height, c.scale * (width / 1440), c.alpha);
    }

    // 4. Far Mountain Range (Violet & Magenta Sunlit Ridges)
    ctx.fillStyle = '#4e2fa6';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.64);
    ctx.lineTo(width * 0.09, height * 0.45);
    ctx.lineTo(width * 0.2, height * 0.51);
    ctx.lineTo(width * 0.31, height * 0.48);
    ctx.lineTo(width * 0.43, height * 0.6);
    ctx.lineTo(width * 0.58, height * 0.62);
    ctx.lineTo(width * 0.73, height * 0.43);
    ctx.lineTo(width * 0.87, height * 0.32);
    ctx.lineTo(width, height * 0.44);
    ctx.lineTo(width, height * 0.78);
    ctx.lineTo(0, height * 0.78);
    ctx.closePath();
    ctx.fill();

    // Magenta Ridges Highlight
    ctx.fillStyle = '#8b32d9';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.62);
    ctx.lineTo(width * 0.09, height * 0.45);
    ctx.lineTo(width * 0.14, height * 0.52);
    ctx.lineTo(width * 0.05, height * 0.65);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(width * 0.73, height * 0.43);
    ctx.lineTo(width * 0.87, height * 0.32);
    ctx.lineTo(width * 0.91, height * 0.42);
    ctx.lineTo(width * 0.77, height * 0.5);
    ctx.closePath();
    ctx.fill();

    // 5. Mid-ground Indigo Mountain Layer
    ctx.fillStyle = '#252673';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.66);
    ctx.lineTo(width * 0.12, height * 0.56);
    ctx.lineTo(width * 0.28, height * 0.69);
    ctx.lineTo(width * 0.47, height * 0.72);
    ctx.lineTo(width * 0.64, height * 0.66);
    ctx.lineTo(width * 0.79, height * 0.51);
    ctx.lineTo(width, height * 0.48);
    ctx.lineTo(width, height * 0.84);
    ctx.lineTo(0, height * 0.84);
    ctx.closePath();
    ctx.fill();

    // 6. Reflective Lake Horizon
    const lakeTop = height * 0.71;
    const lakeGrad = ctx.createLinearGradient(0, lakeTop, 0, height);
    lakeGrad.addColorStop(0, '#5f5ab8');
    lakeGrad.addColorStop(0.28, '#2d2c7a');
    lakeGrad.addColorStop(1, '#10123d');
    ctx.fillStyle = lakeGrad;
    ctx.fillRect(0, lakeTop, width, height - lakeTop);

    // Subtle shimmer path on water
    for (let i = 0; i < 16; i++) {
      const y = lakeTop + 10 + i * 11;
      const w = Math.max(20, 260 - i * 11 + Math.sin(time * 2 + i) * 18);
      ctx.fillStyle = `rgba(218, 175, 255, ${0.18 - i * 0.008})`;
      ctx.fillRect(width * 0.48 - w / 2 + Math.sin(time + i) * 6, y, w, 2);
    }

    // 7. Animated Sailing Ship on Lake
    shipOffset += 0.000018 * speed;
    if (shipOffset > 0.62) shipOffset = 0.34;
    const shipBob = Math.sin(time * 1.4) * 3;
    drawShip(width * shipOffset, height * 0.765, shipBob, Math.min(1.15, width / 1280));

    // 8. Foreground Midnight Hills
    ctx.fillStyle = '#0c0f33';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.73);
    ctx.quadraticCurveTo(width * 0.22, height * 0.76, width * 0.44, height * 0.94);
    ctx.lineTo(width * 0.56, height * 0.94);
    ctx.quadraticCurveTo(width * 0.78, height * 0.72, width, height * 0.74);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#060822';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.85);
    ctx.quadraticCurveTo(width * 0.2, height * 0.82, width * 0.36, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(width, height * 0.82);
    ctx.quadraticCurveTo(width * 0.78, height * 0.81, width * 0.62, height);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // 9. Foreground Pine Trees framing left & right
    const treeSpecs = [
      { x: 0.03, y: 0.99, h: 170, c: '#05071b' },
      { x: 0.095, y: 0.99, h: 250, c: '#040618' },
      { x: 0.16, y: 0.98, h: 115, c: '#070a24' },
      { x: 0.70, y: 0.82, h: 52, c: '#0e133b' },
      { x: 0.825, y: 0.97, h: 135, c: '#060920' },
      { x: 0.94, y: 0.98, h: 185, c: '#040618' }
    ];
    for (const t of treeSpecs) {
      drawPineTree(t.x * width, t.y * height, t.h * (height / 900), t.c);
    }
  };

  animId = requestAnimationFrame(render);

  return () => {
    cancelAnimationFrame(animId);
    window.removeEventListener('resize', handleResize);
  };
}
