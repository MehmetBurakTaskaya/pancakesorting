import growth from '../data/growth.json';
import { PANCAKE_NUMBERS } from '../model/known';
import { drawAxes, endLabels, makeFrame } from './chart';
import { fixed, int } from './format';
import { fitCanvas, withAlpha, type Palette } from './theme';

interface GrowthRow {
  n: number;
  exact: boolean;
  stacks: number;
  mean: number;
  p10: number;
  p50: number;
  p90: number;
  max: number;
}

export const GROWTH = growth as GrowthRow[];
const N_MAX = GROWTH[GROWTH.length - 1].n;
const LAST_EXACT = GROWTH.filter((r) => r.exact).pop()!.n;

/**
 * The fewest flips against the number of pancakes: the middle 80% of stacks as a band, the
 * average as a line, and the worst stack (the pancake number) as dots, with the open value at
 * twenty as a bar. Up to ten pancakes every stack is counted; beyond, a random sample.
 */
export function drawGrowth(canvas: HTMLCanvasElement, p: Palette): void {
  const width = canvas.clientWidth || 700;
  const height = Math.round(Math.min(400, Math.max(270, width * 0.48)));
  const ctx = fitCanvas(canvas, width, height);
  ctx.clearRect(0, 0, width, height);
  const narrow = width < 560;
  const yMax = 25;
  const f = makeFrame(
    width,
    height,
    { left: 34, right: narrow ? 104 : 178, top: 28, bottom: 42 },
    [0.5, N_MAX + 0.5],
    [0, yMax],
  );
  drawAxes(ctx, p, f, {
    xTicks: GROWTH.filter((r) => r.n === 1 || r.n % (narrow ? 5 : 2) === 0).map((r) => r.n),
    yMax,
    xLabel: 'pancakes',
    yLabel: 'fewest flips needed',
  });

  // One flip per pancake, for scale.
  ctx.save();
  ctx.setLineDash([2, 4]);
  ctx.strokeStyle = p.muted;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(f.x(1), f.y(1));
  ctx.lineTo(f.x(N_MAX), f.y(N_MAX));
  ctx.stroke();
  ctx.restore();

  // Where the counted stacks end and the sampled ones begin.
  const seam = f.x(LAST_EXACT + 0.5);
  ctx.save();
  ctx.strokeStyle = p.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(seam, f.top);
  ctx.lineTo(seam, f.bottom);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = p.muted;
  ctx.font = `500 11px ${p.fontSans}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'right';
  ctx.fillText('every stack', seam - 6, f.top + 2);
  ctx.textAlign = 'left';
  ctx.fillText('2,000 random stacks each', seam + 6, f.top + 2);

  // The middle 80% of stacks.
  const band = p.lanes[2];
  ctx.fillStyle = withAlpha(band, 0.2);
  ctx.beginPath();
  GROWTH.forEach((r, i) => (i === 0 ? ctx.moveTo : ctx.lineTo).call(ctx, f.x(r.n), f.y(r.p90)));
  for (let i = GROWTH.length - 1; i >= 0; i--) ctx.lineTo(f.x(GROWTH[i].n), f.y(GROWTH[i].p10));
  ctx.closePath();
  ctx.fill();

  // The average.
  ctx.strokeStyle = band;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  GROWTH.forEach((r, i) => (i === 0 ? ctx.moveTo : ctx.lineTo).call(ctx, f.x(r.n), f.y(r.mean)));
  ctx.stroke();
  ctx.fillStyle = band;
  for (const r of GROWTH) {
    ctx.beginPath();
    ctx.arc(f.x(r.n), f.y(r.mean), 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // The hardest of the sample, which falls short of the true worst case.
  ctx.strokeStyle = p.muted;
  ctx.lineWidth = 1.25;
  for (const r of GROWTH.filter((g) => !g.exact)) {
    ctx.beginPath();
    ctx.arc(f.x(r.n), f.y(r.max), 3.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The pancake numbers, and the open one.
  ctx.fillStyle = p.accent;
  for (let n = 1; n < PANCAKE_NUMBERS.length && n <= N_MAX; n++) {
    ctx.beginPath();
    ctx.arc(f.x(n), f.y(PANCAKE_NUMBERS[n]), 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const open = PANCAKE_NUMBERS.length;
  if (open <= N_MAX) {
    const low = PANCAKE_NUMBERS[open - 1];
    const x = f.x(open);
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, f.y(low));
    ctx.lineTo(x, f.y(low + 2));
    ctx.stroke();
    ctx.fillStyle = p.accent;
    ctx.font = `800 13px ${p.fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('?', x, f.y(low + 2) - 4);
  }

  const last = GROWTH[GROWTH.length - 1];
  endLabels(ctx, p, f.right + 10, [
    {
      y: f.y(PANCAKE_NUMBERS[PANCAKE_NUMBERS.length - 1] + 1),
      text: 'worst stack',
      colour: p.accent,
    },
    { y: f.y(last.max), text: narrow ? 'hardest drawn' : 'hardest of the sample', colour: p.muted },
    { y: f.y(last.mean), text: 'average', colour: band },
    {
      y: f.y((last.p10 + last.p50) / 2) + 6,
      text: narrow ? 'middle 80%' : 'middle 80% of stacks',
      colour: band,
    },
  ]);
}

export function growthNote(): string {
  const at = (n: number) => GROWTH.find((r) => r.n === n)!;
  const five = at(5);
  const ten = at(10);
  const last = GROWTH[GROWTH.length - 1];
  const slope = (last.mean - five.mean) / (last.n - five.n);
  const known = PANCAKE_NUMBERS.length - 1;
  return (
    `Each extra pancake costs a typical stack ${fixed(slope, 2)} more flips on average, from ` +
    `${fixed(five.mean, 2)} at ${five.n} to ${fixed(last.mean, 2)} at ${last.n}: the fewest ` +
    `flips are close to the number of pancakes minus one, and that is also the median from four ` +
    `pancakes on. The worst stack pulls away slowly, ${ten.max} flips for ${ten.n} pancakes ` +
    `(${fixed(ten.max - ten.mean, 1)} more than average) and ${PANCAKE_NUMBERS[known]} for ` +
    `${known} (${fixed(PANCAKE_NUMBERS[known] - at(known).mean, 1)} more). Random stacks hardly ` +
    `ever find it: the hardest of ${int(last.stacks)} random stacks of ${last.n} needed ` +
    `${last.max}, while the worst needs at least ${PANCAKE_NUMBERS[known]}.`
  );
}
