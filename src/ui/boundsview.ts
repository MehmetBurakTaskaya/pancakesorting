import { BOUNDS, PANCAKE_NUMBERS } from '../model/known';
import { drawAxes, endLabels, makeFrame } from './chart';
import { fitCanvas, withAlpha, type Palette } from './theme';

const N_MAX = 100;
const KNOWN = PANCAKE_NUMBERS.length - 1;

/**
 * What can be said for n beyond the known values. Pancake numbers never go down as n grows
 * (take the largest pancake out of every stack along a sorting sequence and what is left is a
 * sorting sequence for the smaller stack), and two flips put the largest pancake on the plate,
 * so P(n) <= P(19) + 2(n - 19). For large n the published bounds take over.
 */
export function range(n: number): { low: number; high: number } {
  const p19 = PANCAKE_NUMBERS[KNOWN];
  return {
    low: Math.max(p19, Math.round((15 * n) / 14)),
    high: Math.min(p19 + 2 * (n - KNOWN), Math.round((18 * n) / 11)),
  };
}

const colourOf = (p: Palette, id: string) =>
  id === 'simple'
    ? p.muted
    : id === 'gates'
      ? p.lanes[1]
      : id === 'chitturi'
        ? p.lanes[0]
        : p.lanes[2];

/**
 * The known pancake numbers as dots, the four bounds as lines, and the band between the best
 * lower and the best upper bound shaded: the answer for large stacks lies somewhere in there.
 */
export function drawBounds(canvas: HTMLCanvasElement, p: Palette, n: number): void {
  const width = canvas.clientWidth || 700;
  const height = Math.round(Math.min(420, Math.max(280, width * 0.5)));
  const ctx = fitCanvas(canvas, width, height);
  ctx.clearRect(0, 0, width, height);
  const narrow = width < 560;
  const yMax = 200;
  const f = makeFrame(
    width,
    height,
    { left: 38, right: narrow ? 96 : 236, top: 28, bottom: 42 },
    [0, N_MAX],
    [0, yMax],
  );
  drawAxes(ctx, p, f, {
    xTicks: [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
    yMax,
    xLabel: 'pancakes',
    yLabel: 'flips the worst stack needs',
  });

  const upper = BOUNDS.find((b) => b.id === 'chitturi')!;
  // Where the answer lies, beyond what has been computed.
  ctx.fillStyle = withAlpha(p.accent, 0.1);
  ctx.beginPath();
  ctx.moveTo(f.x(KNOWN), f.y(PANCAKE_NUMBERS[KNOWN]));
  for (let m = KNOWN + 1; m <= N_MAX; m++) ctx.lineTo(f.x(m), f.y(range(m).high));
  for (let m = N_MAX; m > KNOWN; m--) ctx.lineTo(f.x(m), f.y(range(m).low));
  ctx.closePath();
  ctx.fill();

  const labels: { y: number; text: string; colour: string }[] = [];
  for (const b of BOUNDS) {
    const colour = colourOf(p, b.id);
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.lineWidth = b.id === 'simple' ? 1.25 : 2;
    if (b.id === 'simple' || b.id === 'gates') ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (let m = 1; m <= N_MAX; m++) {
      const x = f.x(m);
      const y = f.y(Math.max(0, b.at(m)));
      if (m === 1) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
    labels.push({
      y: f.y(b.at(N_MAX)),
      text: narrow ? b.label : `${b.label}  ${b.source}`,
      colour,
    });
  }
  endLabels(ctx, p, f.right + 8, labels, 15);

  // The pancake numbers that are known.
  ctx.fillStyle = p.ink;
  for (let m = 1; m < PANCAKE_NUMBERS.length; m++) {
    ctx.beginPath();
    ctx.arc(f.x(m), f.y(PANCAKE_NUMBERS[m]), 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = `600 11px ${p.fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('known exactly, 1 to 19', f.x(2), f.y(PANCAKE_NUMBERS[19]) - 12);
  ctx.fillStyle = p.accent;
  ctx.fillText('somewhere in here', f.x(58), f.y(upper.at(58)) + 26);

  // The cursor.
  const x = f.x(n);
  ctx.save();
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 3]);
  ctx.beginPath();
  ctx.moveTo(x, f.top);
  ctx.lineTo(x, f.bottom);
  ctx.stroke();
  ctx.restore();
  if (n < PANCAKE_NUMBERS.length) {
    ctx.fillStyle = p.ink;
    ctx.beginPath();
    ctx.arc(x, f.y(PANCAKE_NUMBERS[n]), 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, f.y(range(n).low));
    ctx.lineTo(x, f.y(range(n).high));
    ctx.stroke();
  }
}

/** The headline under the slider: a number when it is known, a range when it is not. */
export function boundsLine(n: number): string {
  const simple = Math.max(0, 2 * n - 3);
  const gates = Math.floor((5 * n + 5) / 3);
  if (n < PANCAKE_NUMBERS.length) {
    const value = PANCAKE_NUMBERS[n];
    const known =
      n === 1
        ? 'One pancake needs no flips at all.'
        : `${n} pancakes: the worst stack needs ${value} flip${value === 1 ? '' : 's'}, and no stack needs more.`;
    return (
      `${known}<small>Known exactly, from searches over every stack or cleverer ones. ` +
      `The simple method promises at most ${simple}.</small>`
    );
  }
  const { low, high } = range(n);
  if (n === KNOWN + 1) {
    return (
      `${n} pancakes: nobody knows.<small>It is ${low}, ${low + 1} or ${high}. Never fewer ` +
      `than for ${KNOWN} pancakes, and never more than two flips beyond: two flips put the ` +
      `largest pancake on the plate, and the ${KNOWN} above it need at most ${low}.</small>`
    );
  }
  return (
    `${n} pancakes: nobody knows.<small>Somewhere between about ${low} and about ${high} ` +
    `flips, from what is proved so far. Gates and Papadimitriou’s method never needs more than ${gates}; ` +
    `the simple method never more than ${simple}.</small>`
  );
}
