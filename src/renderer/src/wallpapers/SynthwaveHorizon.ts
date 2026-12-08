export function initSynthwaveHorizon(canvas: HTMLCanvasElement, options: { speed?: number }) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  const speed = options.speed || 1.0;
  let offset = 0;

  const handleResize = () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  };
  window.addEventListener('resize', handleResize);

  let animId: number;

  const render = () => {
    offset = (offset + 1.2 * speed) % 40;

    // Dark night sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.65);
    skyGrad.addColorStop(0, '#0c0721');
    skyGrad.addColorStop(0.6, '#230b42');
    skyGrad.addColorStop(1, '#571868');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height * 0.65);

    // Glowing Synthwave Sun
    const sunY = height * 0.42;
    const sunRadius = 90;
    const sunGrad = ctx.createLinearGradient(0, sunY - sunRadius, 0, sunY + sunRadius);
    sunGrad.addColorStop(0, '#ffea00');
    sunGrad.addColorStop(0.5, '#ff0055');
    sunGrad.addColorStop(1, '#7a00ff');

    ctx.save();
    ctx.beginPath();
    ctx.arc(width / 2, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fillStyle = sunGrad;
    ctx.shadowBlur = 40;
    ctx.shadowColor = '#ff0055';
    ctx.fill();

    // Horizontal sun lines cuts
    for (let i = 0; i < 6; i++) {
      const cutY = sunY + 10 + i * 14;
      const cutHeight = 3 + i * 1.5;
      ctx.fillStyle = '#230b42';
      ctx.fillRect(width / 2 - sunRadius, cutY, sunRadius * 2, cutHeight);
    }
    ctx.restore();

    // Wireframe Ground Gradient
    const groundGrad = ctx.createLinearGradient(0, height * 0.65, 0, height);
    groundGrad.addColorStop(0, '#050212');
    groundGrad.addColorStop(1, '#1a0528');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, height * 0.65, width, height * 0.35);

    // 3D Perspective Wireframe Grid Lines
    const horizonY = height * 0.65;
    ctx.strokeStyle = '#00f0ff';
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#00f0ff';
    ctx.lineWidth = 1.5;

    // Vertical vanishing lines
    const centerX = width / 2;
    const lineCount = 28;
    for (let i = -lineCount; i <= lineCount; i++) {
      const xTop = centerX + i * 18;
      const xBottom = centerX + i * 75;
      ctx.beginPath();
      ctx.moveTo(xTop, horizonY);
      ctx.lineTo(xBottom, height);
      ctx.stroke();
    }

    // Moving horizontal grid lines
    for (let y = horizonY + offset; y < height; y += (y - horizonY) * 0.2 + 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    animId = requestAnimationFrame(render);
  };

  render();

  return () => {
    cancelAnimationFrame(animId);
    window.removeEventListener('resize', handleResize);
  };
}
