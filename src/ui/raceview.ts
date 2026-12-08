import { flip } from '../model/stack';
import { StackCanvas } from './stackcanvas';
import type { Palette } from './theme';

export interface Method {
  title: string;
  subtitle: string;
  colour: string;
}

interface Lane {
  method: Method;
  view: StackCanvas;
  flips: number[];
  done: number;
  stack: number[];
  count: HTMLElement;
  note: HTMLElement;
  final: boolean;
}

const laneSizing = (width: number, n: number) => ({
  thick: Math.max(8, Math.min(22, Math.floor(260 / n), Math.floor(width / 14))),
  spread: 0.66,
});

/** Three small stacks, one per method, flipped in step. */
export class Race {
  private lanes: Lane[] = [];
  private timer = 0;
  private start: number[] = [];
  private burnt = false;
  onChange: (() => void) | null = null;

  constructor(
    private readonly grid: HTMLElement,
    palette: Palette,
    methods: Method[],
  ) {
    for (const method of methods) {
      const box = document.createElement('div');
      box.className = 'lane';
      box.style.setProperty('--lane-colour', method.colour);
      box.innerHTML = `
        <h3>${method.title}<small>${method.subtitle}</small></h3>
        <canvas class="lane-canvas" role="img"></canvas>
        <p class="lane-tally"><span>flips</span><b>0</b></p>
        <p class="lane-note"></p>`;
      this.grid.append(box);
      const canvas = box.querySelector('canvas')!;
      canvas.setAttribute('aria-label', `${method.title}: the stack as this method flips it`);
      const view = new StackCanvas(canvas, palette, laneSizing);
      view.duration = 380;
      view.pauseBetween = 0;
      this.lanes.push({
        method,
        view,
        flips: [],
        done: 0,
        stack: [],
        count: box.querySelector('.lane-tally b')!,
        note: box.querySelector('.lane-note')!,
        final: false,
      });
    }
  }

  get playing(): boolean {
    return this.timer !== 0;
  }

  get finished(): boolean {
    return this.lanes.every((l) => l.done >= l.flips.length);
  }

  /** Hands the three methods a stack and their solutions; `final` marks an optimal one. */
  load(start: readonly number[], burnt: boolean, solutions: { flips: number[]; final: boolean }[]) {
    this.pause();
    this.start = start.slice();
    this.burnt = burnt;
    this.lanes.forEach((lane, i) => {
      lane.flips = solutions[i]?.flips ?? [];
      lane.final = solutions[i]?.final ?? true;
      lane.view.labels = start.length <= 14;
    });
    this.reset();
  }

  /** Replaces one lane's solution, for the search result that arrives later. */
  update(index: number, flips: number[], final: boolean): void {
    const lane = this.lanes[index];
    lane.flips = flips;
    lane.final = final;
    if (lane.done > 0) this.reset();
    else this.refresh();
  }

  reset(): void {
    this.pause();
    for (const lane of this.lanes) {
      lane.done = 0;
      lane.stack = this.start.slice();
      lane.view.set(lane.stack, this.burnt);
    }
    this.refresh();
  }

  step(): void {
    for (const lane of this.lanes) {
      if (lane.done >= lane.flips.length) continue;
      const k = lane.flips[lane.done++];
      const next = flip(lane.stack, k, this.burnt);
      lane.view.push(lane.stack, k, next);
      lane.stack = next;
    }
    this.refresh();
    if (this.finished) this.pause();
  }

  play(): void {
    if (this.finished) this.reset();
    if (this.timer) return;
    this.step();
    this.timer = window.setInterval(() => this.step(), 520);
    this.onChange?.();
  }

  pause(): void {
    if (this.timer) window.clearInterval(this.timer);
    this.timer = 0;
    this.onChange?.();
  }

  toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  setPalette(palette: Palette): void {
    for (const lane of this.lanes) lane.view.setPalette(palette);
  }

  redraw(): void {
    for (const lane of this.lanes) lane.view.draw();
  }

  totals(): number[] {
    return this.lanes.map((l) => l.flips.length);
  }

  private refresh(): void {
    for (const lane of this.lanes) {
      lane.count.textContent = String(lane.done);
      const total = lane.flips.length;
      if (!lane.final) {
        lane.note.textContent = 'Still searching; the greedy sequence stands in for now.';
      } else if (lane.done >= total) {
        lane.note.textContent =
          total === 0 ? 'Nothing to do: already sorted.' : `Done in ${total} flips.`;
      } else {
        lane.note.textContent = `${total - lane.done} to go of ${total}.`;
      }
    }
    this.onChange?.();
  }
}
