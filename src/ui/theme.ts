export interface Palette {
  paper: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  /** The simple method, the greedy method and the shortest solution, in that order. */
  lanes: [string, string, string];
  cake: {
    top: string;
    side: string;
    shade: string;
    edge: string;
    label: string;
    burnt: string;
    spot: string;
  };
  plate: string;
  plateEdge: string;
  spatula: string;
  spatulaEdge: string;
  fontSans: string;
  fontSerif: string;
}

export function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return {
    paper: read('--paper'),
    surface: read('--surface'),
    ink: read('--ink'),
    muted: read('--muted'),
    line: read('--line'),
    accent: read('--accent'),
    lanes: [read('--lane-1'), read('--lane-2'), read('--lane-3')],
    cake: {
      top: read('--cake-top'),
      side: read('--cake-side'),
      shade: read('--cake-shade'),
      edge: read('--cake-edge'),
      label: read('--cake-label'),
      burnt: read('--burnt'),
      spot: read('--burnt-spot'),
    },
    plate: read('--plate'),
    plateEdge: read('--plate-edge'),
    spatula: read('--spatula'),
    spatulaEdge: read('--spatula-edge'),
    fontSans: read('--font-sans'),
    fontSerif: read('--font-serif'),
  };
}

const STORAGE_KEY = 'theme';

/** Applies the stored or system theme and returns the function that flips it. */
export function initTheme(onChange: () => void): () => void {
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let chosen: string | null = null;
  try {
    chosen = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Private windows may refuse storage; the system setting decides then.
  }
  const apply = (theme: string) => {
    document.documentElement.dataset.theme = theme;
    onChange();
  };
  apply(chosen ?? (system.matches ? 'dark' : 'light'));
  system.addEventListener('change', (event) => {
    if (!chosen) apply(event.matches ? 'dark' : 'light');
  });
  return () => {
    chosen = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(STORAGE_KEY, chosen);
    } catch {
      // Still applies for this visit.
    }
    apply(chosen);
  };
}

/** Sizes the backing store for the screen's pixel ratio; drawing then uses CSS pixels. */
export function fitCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
): CanvasRenderingContext2D {
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  const w = Math.max(1, Math.round(width * ratio));
  const h = Math.max(1, Math.round(height * ratio));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    canvas.style.height = `${height}px`;
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

function channels(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const value = parseInt(full, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = channels(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** A step for axis ticks: 1, 2 or 5 times a power of ten, giving at most `max` ticks. */
export function niceStep(span: number, max: number): number {
  const raw = span / Math.max(1, max);
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const lead = raw / power;
  return (lead <= 1 ? 1 : lead <= 2 ? 2 : lead <= 5 ? 5 : 10) * power;
}
