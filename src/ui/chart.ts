import { niceStep, type Palette } from './theme';

export interface Frame {
  left: number;
  right: number;
  top: number;
  bottom: number;
  x: (v: number) => number;
  y: (v: number) => number;
}

export function makeFrame(
  width: number,
  height: number,
  pad: { left: number; right: number; top: number; bottom: number },
  xDomain: [number, number],
  yDomain: [number, number],
): Frame {
  const left = pad.left;
  const right = width - pad.right;
  const top = pad.top;
  const bottom = height - pad.bottom;
  const [x0, x1] = xDomain;
  const [y0, y1] = yDomain;
  return {
    left,
    right,
    top,
    bottom,
    x: (v) => left + ((v - x0) / (x1 - x0 || 1)) * (right - left),
    y: (v) => bottom - ((v - y0) / (y1 - y0 || 1)) * (bottom - top),
  };
}

/** Light horizontal grid with labels on the left, ticks and labels along the bottom. */
export function drawAxes(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  f: Frame,
  options: {
    xTicks: number[];
    yMax: number;
    yMaxTicks?: number;
    xLabel: string;
    yLabel: string;
    xFormat?: (v: number) => string;
    yFormat?: (v: number) => string;
  },
): void {
  const step = niceStep(options.yMax, options.yMaxTicks ?? 5);
  ctx.font = `500 11px ${p.fontSans}`;
  ctx.lineWidth = 1;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  for (let v = 0; v <= options.yMax + 1e-9; v += step) {
    const y = Math.round(f.y(v)) + 0.5;
    ctx.strokeStyle = p.line;
    ctx.beginPath();
    ctx.moveTo(f.left, y);
    ctx.lineTo(f.right, y);
    ctx.stroke();
    ctx.fillStyle = p.muted;
    const label = options.yFormat ? options.yFormat(v) : String(Math.round(v * 100) / 100);
    ctx.fillText(label, f.left - 6, y);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const v of options.xTicks) {
    const x = Math.round(f.x(v)) + 0.5;
    ctx.strokeStyle = p.muted;
    ctx.beginPath();
    ctx.moveTo(x, f.bottom);
    ctx.lineTo(x, f.bottom + 4);
    ctx.stroke();
    ctx.fillStyle = p.muted;
    ctx.fillText(options.xFormat ? options.xFormat(v) : String(v), x, f.bottom + 6);
  }
  ctx.strokeStyle = p.ink;
  ctx.beginPath();
  ctx.moveTo(f.left, Math.round(f.bottom) + 0.5);
  ctx.lineTo(f.right, Math.round(f.bottom) + 0.5);
  ctx.stroke();

  ctx.fillStyle = p.muted;
  ctx.font = `600 11px ${p.fontSans}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText(options.xLabel, f.right, f.bottom + 22);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(options.yLabel, f.left - 30 < 0 ? 0 : f.left - 30, f.top - 8);
}

/** Labels at the right end of lines, nudged apart so they never overlap. */
export function endLabels(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  x: number,
  items: { y: number; text: string; colour: string }[],
  gap = 14,
): void {
  const sorted = items.slice().sort((a, b) => a.y - b.y);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].y - sorted[i - 1].y < gap) sorted[i].y = sorted[i - 1].y + gap;
  }
  ctx.font = `650 11.5px ${p.fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (const item of sorted) {
    ctx.fillStyle = item.colour;
    ctx.fillText(item.text, x, item.y);
  }
}
