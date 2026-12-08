import { adjacent } from '../model/stack';
import {
  bandY,
  drawGapMarks,
  drawSpatula,
  drawStack,
  faceRadius,
  sideHeight,
  slotY,
  widthOf,
  type FlipFrame,
  type Layout,
} from './pancakes';
import { fitCanvas, type Palette } from './theme';

interface Pending {
  from: number[];
  k: number;
  to: number[];
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A canvas showing one stack, with flips animated one after another. The stack it holds is
 * always the state after the last flip it was given; while flips are still being drawn the
 * picture lags behind it.
 */
export class StackCanvas {
  readonly canvas: HTMLCanvasElement;
  private stack: number[] = [];
  private burnt = false;
  private queue: Pending[] = [];
  private started = 0;
  private frame = 0;
  private palette: Palette;
  /** Called when the last queued flip has landed. */
  onSettled: (() => void) | null = null;
  duration = 430;
  pauseBetween = 90;
  showGaps = false;
  /** A suggested flip, drawn as an outline of the spatula. */
  hint: number | null = null;
  /** Where the spatula is, from pointer or keyboard. */
  cursor: number | null = null;
  /** Labels on the pancakes; off for very small drawings. */
  labels = true;

  constructor(
    canvas: HTMLCanvasElement,
    palette: Palette,
    private readonly sizing: (width: number, n: number) => { thick: number; spread: number },
  ) {
    this.canvas = canvas;
    this.palette = palette;
  }

  get busy(): boolean {
    return this.queue.length > 0;
  }

  get current(): readonly number[] {
    return this.stack;
  }

  setPalette(palette: Palette): void {
    this.palette = palette;
    this.draw();
  }

  /** Shows a stack at once, dropping any flips still being drawn. */
  set(stack: readonly number[], burnt: boolean): void {
    this.stack = stack.slice();
    this.burnt = burnt;
    this.queue = [];
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.draw();
  }

  /** Queues one flip from `from` to `to` for drawing. */
  push(from: readonly number[], k: number, to: readonly number[]): void {
    this.stack = to.slice();
    if (reducedMotion() || this.duration <= 0) {
      this.queue = [];
      this.draw();
      this.onSettled?.();
      return;
    }
    this.queue.push({ from: from.slice(), k, to: to.slice() });
    if (!this.frame) {
      this.started = performance.now();
      this.frame = requestAnimationFrame(this.tick);
    }
  }

  private tick = (now: number) => {
    const head = this.queue[0];
    if (!head) {
      this.frame = 0;
      this.draw();
      return;
    }
    const t = (now - this.started) / this.duration;
    if (t >= 1) {
      this.queue.shift();
      this.started = now + this.pauseBetween;
      if (this.queue.length === 0) {
        this.frame = 0;
        this.draw();
        this.onSettled?.();
        return;
      }
    }
    this.draw(t >= 1 || t < 0 ? null : { k: head.k, t, to: head.to }, head.from);
    this.frame = requestAnimationFrame(this.tick);
  };

  layout(): Layout {
    const width = this.canvas.clientWidth || 300;
    const n = Math.max(1, this.stack.length);
    const { thick, spread } = this.sizing(width, n);
    const maxWidth = Math.min(width * spread, 30 * thick, 460);
    const top = thick * 1.4 + 16 + faceRadius(thick) + 18;
    return {
      n,
      cx: width * 0.45,
      baseY: top + (n - 1) * thick,
      thick,
      maxWidth,
      minWidth: maxWidth * 0.3,
    };
  }

  height(layout: Layout): number {
    return layout.baseY + sideHeight(layout.thick) + layout.maxWidth * 0.15 + 30;
  }

  /** Which flip a point on the canvas asks for: the pancake under it, counted from the top. */
  hit(x: number, y: number): number | null {
    const layout = this.layout();
    const { n, cx, maxWidth } = layout;
    if (x < cx - maxWidth / 2 - 30) return null;
    let best = 0;
    let bestDistance = Infinity;
    for (let i = 0; i < n; i++) {
      const d = Math.abs(bandY(layout, i) - y);
      if (d < bestDistance) {
        best = i;
        bestDistance = d;
      }
    }
    if (bestDistance > layout.thick * 1.2) return null;
    return best + 1;
  }

  draw(flip: FlipFrame | null = null, from: readonly number[] | null = null): void {
    const layout = this.layout();
    const width = this.canvas.clientWidth || 300;
    const ctx = fitCanvas(this.canvas, width, this.height(layout));
    const p = this.palette;
    ctx.clearRect(0, 0, width, this.height(layout));
    const shown = from ?? this.stack;
    const idle = !flip && this.queue.length === 0;
    const handleX = width - 10;

    if (this.showGaps && idle) {
      drawGapMarks(ctx, p, layout, shown, (a, b) => !adjacent(a, b, this.burnt));
    }
    const spatula = flip
      ? { k: flip.k, handleX }
      : idle && this.cursor
        ? { k: this.cursor, handleX }
        : null;
    drawStack(ctx, p, layout, shown, this.burnt, { flip, spatula, labels: this.labels });

    if (idle && this.hint && this.hint !== this.cursor && this.hint <= shown.length) {
      // The suggestion is an outline on top, so it stays visible wherever the pointer is.
      const tip = layout.cx - widthOf(layout, shown[this.hint - 1]) * 0.18;
      drawSpatula(ctx, p, tip, slotY(layout, this.hint - 1), handleX, { ghost: p.lanes[2] });
    }

    const label = idle ? (this.cursor ?? this.hint) : null;
    if (label) {
      const y = slotY(layout, label - 1);
      ctx.fillStyle = label === this.hint && label !== this.cursor ? p.lanes[2] : p.ink;
      ctx.font = `650 12px ${p.fontSans}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      const text = label === this.hint && label !== this.cursor ? `try ${label}` : `flip ${label}`;
      ctx.fillText(text, handleX, y - 12);
    }
  }
}
