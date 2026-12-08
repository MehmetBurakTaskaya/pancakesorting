import type { Palette } from './theme';
import { withAlpha } from './theme';

/**
 * Drawing a stack of pancakes seen slightly from above: each pancake is a short cylinder with
 * an elliptical top. Pancakes lie `thick` apart, so the top face of each one shows as a thin
 * crescent under the pancake above it, and as a rim where the one below is wider.
 */
export interface Layout {
  n: number;
  /** Centre of the stack. */
  cx: number;
  /** Centre of the top face of the bottom pancake. */
  baseY: number;
  thick: number;
  maxWidth: number;
  minWidth: number;
}

export const faceRadius = (thick: number) => thick * 0.36;
export const sideHeight = (thick: number) => thick * 0.64;

export function widthOf(layout: Layout, size: number): number {
  const { n, maxWidth, minWidth } = layout;
  if (n <= 1) return maxWidth;
  return minWidth + ((maxWidth - minWidth) * (Math.abs(size) - 1)) / (n - 1);
}

/** Centre of the top face of the pancake at position i, counted from 0 at the top. */
export function faceY(layout: Layout, i: number): number {
  return layout.baseY - (layout.n - 1 - i) * layout.thick;
}

/** Height where the spatula slides in under the pancake at position i. */
export function slotY(layout: Layout, i: number): number {
  return faceY(layout, i) + layout.thick * 0.98;
}

/** Middle of the visible side of the pancake at position i: where its number goes. */
export function bandY(layout: Layout, i: number): number {
  return faceY(layout, i) + faceRadius(layout.thick) + sideHeight(layout.thick) * 0.5;
}

/** A little deterministic scatter of char marks, the same for a given pancake every time. */
function charMarks(size: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  let x = (size * 2654435761) >>> 0;
  const next = () => {
    x = (Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return x / 4294967296;
  };
  for (let i = 0; i < 6; i++)
    out.push([next() * 1.6 - 0.8, next() * 1.2 - 0.6, 0.05 + next() * 0.07]);
  return out;
}

export interface PancakeStyle {
  labels: boolean;
  /** 0 to 1: how much of the label to show, for fading it during a flip. */
  labelAlpha?: number;
  outline?: string;
}

/**
 * One pancake. `y` is the centre of its top face. `value` is its size, negative when the
 * burnt side is up; `burnt` says whether the stack has burnt sides at all. With `upsideDown`
 * the pancake is drawn as seen while it is being turned over, top face underneath.
 */
export function drawPancake(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  cx: number,
  y: number,
  width: number,
  thick: number,
  value: number,
  burnt: boolean,
  style: PancakeStyle,
): void {
  const rx = width / 2;
  const ry = faceRadius(thick);
  const side = sideHeight(thick);
  const left = cx - rx;
  const right = cx + rx;
  const bottom = y + side;
  const burntUp = burnt && value < 0;
  const burntDown = burnt && value > 0;

  // The side: from the left end of the top face down, round the front of the bottom face,
  // and back up.
  ctx.beginPath();
  ctx.moveTo(left, y);
  ctx.lineTo(left, bottom);
  ctx.ellipse(cx, bottom, rx, ry, 0, Math.PI, 0, true);
  ctx.lineTo(right, y);
  ctx.closePath();
  const sideFill = ctx.createLinearGradient(left, 0, right, 0);
  sideFill.addColorStop(0, p.cake.shade);
  sideFill.addColorStop(0.28, p.cake.side);
  sideFill.addColorStop(0.62, p.cake.side);
  sideFill.addColorStop(1, p.cake.shade);
  ctx.fillStyle = sideFill;
  ctx.fill();

  if (burntDown) {
    // Burnt side down: a charred rim along the bottom edge, below the number.
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    ctx.rect(left - 2, y - ry - 2, width + 4, side + 2 * ry + 4);
    ctx.ellipse(cx, bottom - thick * 0.13, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip('evenodd');
    ctx.fillStyle = p.cake.burnt;
    ctx.beginPath();
    ctx.ellipse(cx, bottom, rx + 1, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.strokeStyle = style.outline ?? p.cake.edge;
  ctx.lineWidth = Math.max(1, thick * 0.055);
  ctx.beginPath();
  ctx.moveTo(left, y);
  ctx.lineTo(left, bottom);
  ctx.ellipse(cx, bottom, rx, ry, 0, Math.PI, 0, true);
  ctx.lineTo(right, y);
  ctx.stroke();

  // The top face.
  ctx.beginPath();
  ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
  if (burntUp) {
    ctx.fillStyle = p.cake.burnt;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = p.cake.spot;
    for (const [dx, dy, r] of charMarks(Math.abs(value))) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * rx * 0.7, y + dy * ry, r * rx, r * ry * 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    const faceFill = ctx.createRadialGradient(cx, y, 0, cx, y, rx);
    faceFill.addColorStop(0, p.cake.top);
    faceFill.addColorStop(0.85, p.cake.top);
    faceFill.addColorStop(1, p.cake.side);
    ctx.fillStyle = faceFill;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (style.labels && (style.labelAlpha ?? 1) > 0.02) {
    ctx.save();
    ctx.globalAlpha = style.labelAlpha ?? 1;
    ctx.fillStyle = p.cake.label;
    ctx.font = `700 ${Math.round(Math.min(thick * 0.6, 17))}px ${p.fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.abs(value)), cx, y + ry + side * 0.5 + 0.5);
    ctx.restore();
  }
}

export function drawPlate(ctx: CanvasRenderingContext2D, p: Palette, layout: Layout): void {
  const { cx, baseY, thick, maxWidth } = layout;
  const y = baseY + sideHeight(thick) + faceRadius(thick) * 0.55;
  const rx = maxWidth * 0.62 + 18;
  const ry = Math.max(8, maxWidth * 0.075);
  ctx.fillStyle = withAlpha(p.plateEdge, 0.35);
  ctx.beginPath();
  ctx.ellipse(cx, y + ry * 0.55, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.plate;
  ctx.strokeStyle = p.plateEdge;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, y - ry * 0.08, rx * 0.8, ry * 0.68, 0, 0, Math.PI * 2);
  ctx.strokeStyle = withAlpha(p.plateEdge, 0.6);
  ctx.stroke();
}

/** The spatula, coming in from the right with its blade tip at (tipX, y). */
export function drawSpatula(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  tipX: number,
  y: number,
  handleX: number,
  options: { ghost?: string; alpha?: number } = {},
): void {
  ctx.save();
  ctx.globalAlpha = options.alpha ?? 1;
  const bladeEnd = Math.min(handleX - 30, tipX + Math.max(90, (handleX - tipX) * 0.55));
  if (options.ghost) {
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = options.ghost;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(tipX, y - 3, bladeEnd - tipX, 6, 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(bladeEnd + 12, y - 5, handleX - bladeEnd - 12, 10, 5);
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.fillStyle = p.spatula;
  ctx.strokeStyle = p.spatulaEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(tipX + 3, y - 2.5);
  ctx.lineTo(bladeEnd, y - 3.5);
  ctx.lineTo(bladeEnd, y + 3.5);
  ctx.lineTo(tipX + 3, y + 2.5);
  ctx.quadraticCurveTo(tipX - 1, y, tipX + 3, y - 2.5);
  ctx.fill();
  ctx.stroke();
  // The neck, a little raised, and the handle.
  ctx.beginPath();
  ctx.moveTo(bladeEnd, y - 2);
  ctx.lineTo(bladeEnd + 14, y - 6);
  ctx.lineTo(bladeEnd + 14, y - 2);
  ctx.lineTo(bladeEnd, y + 2);
  ctx.fill();
  ctx.fillStyle = p.spatulaEdge;
  ctx.beginPath();
  ctx.roundRect(bladeEnd + 12, y - 9, handleX - bladeEnd - 12, 9, 4.5);
  ctx.fill();
  ctx.restore();
}

/** Short red bars to the left of the stack, one at every gap. */
export function drawGapMarks(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  layout: Layout,
  stack: readonly number[],
  isGap: (upper: number, lower: number) => boolean,
): void {
  const { n, cx, maxWidth, thick } = layout;
  const x = cx - maxWidth / 2 - 22;
  ctx.save();
  ctx.strokeStyle = p.accent;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2.5, thick * 0.14);
  for (let i = 0; i < n; i++) {
    const below = i + 1 < n ? stack[i + 1] : n + 1;
    if (!isGap(stack[i], below)) continue;
    const y = i + 1 < n ? slotY(layout, i) : faceY(layout, n - 1) + thick * 0.95;
    const w = widthOf(layout, stack[i]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 12, y);
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(x + 16, y);
    ctx.lineTo(cx - w / 2 - 2, y);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export interface FlipFrame {
  /** Pancakes above the spatula, being turned over. */
  k: number;
  /** 0 at the start of the flip, 1 when the block lands. */
  t: number;
  /** The stack once the flip is done. */
  to: readonly number[];
}

/**
 * The stack with an optional flip in progress. The block above the spatula is lifted on an
 * arc and squashed to nothing vertically, which reads as a turn about a horizontal axis; at
 * the moment it is edge-on the old block is swapped for the turned one, which then opens out
 * again. Numbers fade while the block is nearly edge-on.
 */
export function drawStack(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  layout: Layout,
  stack: readonly number[],
  burnt: boolean,
  options: {
    flip?: FlipFrame | null;
    /** Spatula under this many pancakes from the top (and the block above it raised a hair). */
    spatula?: { k: number; handleX: number; ghost?: string; alpha?: number } | null;
    labels?: boolean;
  } = {},
): void {
  const { n, cx, thick } = layout;
  const labels = options.labels ?? true;
  const flip = options.flip ?? null;
  const spatula = options.spatula ?? null;
  const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  drawPlate(ctx, p, layout);

  const raised = spatula && !spatula.ghost ? spatula.k : 0;
  const blockSize = flip ? flip.k : raised;
  const t = flip ? ease(flip.t) : 0;
  const lift = flip ? Math.sin(Math.PI * t) * (thick * 1.4 + 16) : raised ? 3 : 0;
  const squash = Math.max(0.0001, Math.abs(Math.cos(Math.PI * t)));
  const block = flip && t >= 0.5 ? flip.to : stack;

  // Everything under the block first, bottom up.
  for (let i = n - 1; i >= blockSize; i--) {
    drawPancake(ctx, p, cx, faceY(layout, i), widthOf(layout, stack[i]), thick, stack[i], burnt, {
      labels,
    });
  }

  if (spatula && spatula.k >= 1 && spatula.k <= n) {
    const y = slotY(layout, spatula.k - 1) - (flip ? lift * 0.85 : raised ? 3 : 0);
    const tip = cx - widthOf(layout, stack[spatula.k - 1]) * 0.18;
    drawSpatula(ctx, p, tip, y, spatula.handleX, {
      ghost: spatula.ghost,
      alpha: flip ? Math.max(0, 1 - flip.t * 1.6) : spatula.alpha,
    });
  }

  if (blockSize === 0) return;
  const top = faceY(layout, 0) - faceRadius(thick);
  const bottom = faceY(layout, blockSize - 1) + sideHeight(thick) + faceRadius(thick);
  const pivot = (top + bottom) / 2;
  ctx.save();
  ctx.translate(0, -lift);
  ctx.translate(cx, pivot);
  ctx.scale(1, squash);
  ctx.translate(-cx, -pivot);
  for (let i = blockSize - 1; i >= 0; i--) {
    drawPancake(ctx, p, cx, faceY(layout, i), widthOf(layout, block[i]), thick, block[i], burnt, {
      labels: false,
    });
  }
  ctx.restore();
  if (labels) {
    // Numbers stay upright: drawn where each pancake is, not through the squash.
    const alpha = flip ? Math.max(0, (squash - 0.35) / 0.65) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.cake.label;
    ctx.font = `700 ${Math.round(Math.min(thick * 0.6, 17))}px ${p.fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < blockSize; i++) {
      const y = pivot + (bandY(layout, i) - pivot) * squash - lift;
      ctx.fillText(String(Math.abs(block[i])), cx, y + 0.5);
    }
    ctx.restore();
  }
}
