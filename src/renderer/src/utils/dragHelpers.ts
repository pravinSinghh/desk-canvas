export function applyGridAndDocking(
  rawX: number,
  rawY: number,
  elemW: number,
  elemH: number,
  opts: { snapToGrid: boolean; gridSize: number; edgeDocking: boolean }
) {
  let x = rawX;
  let y = rawY;
  const maxW = Math.max(24, window.innerWidth - elemW - 12);
  const maxH = Math.max(24, window.innerHeight - elemH - 12);

  x = Math.max(12, Math.min(maxW, x));
  y = Math.max(12, Math.min(maxH, y));

  if (opts.snapToGrid && opts.gridSize > 1) {
    x = Math.round(x / opts.gridSize) * opts.gridSize;
    y = Math.round(y / opts.gridSize) * opts.gridSize;
  }

  if (opts.edgeDocking) {
    const dockThreshold = 26;
    if (x < dockThreshold) x = 24;
    if (y < dockThreshold) y = 24;
    if (Math.abs(x - maxW) < dockThreshold) x = maxW - 12;
    if (Math.abs(y - maxH) < dockThreshold) y = maxH - 12;
  }

  return { x, y };
}
