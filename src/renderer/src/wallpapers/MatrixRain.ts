export function initMatrixRain(canvas: HTMLCanvasElement, options: { speed?: number }) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  const fontSize = 16;
  let columns = Math.floor(width / fontSize);

  const characters = 'ｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ0123456789ABCDEF$#@%&*';
  const drops: number[] = new Array(columns).fill(1);

  const speedMultiplier = options.speed || 1.0;

  const handleResize = () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    columns = Math.floor(width / fontSize);
  };
  window.addEventListener('resize', handleResize);

  let animId: number;
  let lastTime = 0;

  const render = (time: number) => {
    if (time - lastTime < 33 / speedMultiplier) {
      animId = requestAnimationFrame(render);
      return;
    }
    lastTime = time;

    // Translucent dark fade for glowing trails
    ctx.fillStyle = 'rgba(5, 10, 15, 0.1)';
    ctx.fillRect(0, 0, width, height);

    ctx.font = `${fontSize}px "JetBrains Mono", monospace`;

    for (let i = 0; i < drops.length; i++) {
      const char = characters.charAt(Math.floor(Math.random() * characters.length));
      const x = i * fontSize;
      const y = drops[i] * fontSize;

      // Bright head character, glowing cyan/green body
      const isHead = Math.random() > 0.85;
      ctx.fillStyle = isHead ? '#ffffff' : '#00ff9d';
      ctx.shadowBlur = isHead ? 10 : 4;
      ctx.shadowColor = '#00ff9d';

      ctx.fillText(char, x, y);

      if (y > height && Math.random() > 0.975) {
        drops[i] = 0;
      }
      drops[i]++;
    }

    ctx.shadowBlur = 0;
    animId = requestAnimationFrame(render);
  };

  animId = requestAnimationFrame(render);

  return () => {
    cancelAnimationFrame(animId);
    window.removeEventListener('resize', handleResize);
  };
}
