import type { AverageRow } from '../worker/solve.worker';
import { drawAxes, endLabels, makeFrame } from './chart';
import { fixed, int } from './format';
import { fitCanvas, withAlpha, type Palette } from './theme';

const NAMES = ['simple method', 'greedy', 'fewest', 'gap count'];

/** Average flips per method against the number of pancakes, from the worker's running sums. */
export function drawAverages(
  canvas: HTMLCanvasElement,
  p: Palette,
  rows: AverageRow[],
  burnt: boolean,
): void {
  const width = canvas.clientWidth || 600;
  const height = Math.round(Math.min(340, Math.max(240, width * 0.42)));
  const ctx = fitCanvas(canvas, width, height);
  ctx.clearRect(0, 0, width, height);
  const narrow = width < 520;
  const sizes = rows.map((r) => r.n);
  const nMin = Math.min(...sizes);
  const nMax = Math.max(...sizes);
  const yMax = burnt ? 3 * nMax : 2 * nMax;
  const f = makeFrame(
    width,
    height,
    { left: 36, right: narrow ? 92 : 118, top: 28, bottom: 42 },
    [nMin, nMax],
    [0, yMax],
  );
  drawAxes(ctx, p, f, {
    xTicks: sizes.filter((n) => n % (narrow ? 4 : 2) === 0 || n === nMin),
    yMax,
    xLabel: 'pancakes',
    yLabel: 'average flips',
  });

  // The worst case of the simple method, for scale.
  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = withAlpha(p.lanes[0], 0.6);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(f.x(nMin), f.y(burnt ? 3 * nMin - 2 : 2 * nMin - 3));
  ctx.lineTo(f.x(nMax), f.y(burnt ? 3 * nMax - 2 : 2 * nMax - 3));
  ctx.stroke();
  ctx.restore();

  const done = rows.filter((r) => r.count > 0);
  const series: { key: keyof AverageRow; colour: string; dashed?: boolean }[] = [
    { key: 'simple', colour: p.lanes[0] },
    { key: 'greedy', colour: p.lanes[1] },
    { key: 'best', colour: p.lanes[2] },
    { key: 'gaps', colour: p.accent, dashed: true },
  ];
  const labels: { y: number; text: string; colour: string }[] = [];
  series.forEach((s, index) => {
    if (done.length === 0) return;
    ctx.save();
    ctx.strokeStyle = s.colour;
    ctx.lineWidth = s.dashed ? 1.75 : 2.5;
    if (s.dashed) ctx.setLineDash([6, 4]);
    ctx.beginPath();
    done.forEach((r, i) => {
      const x = f.x(r.n);
      const y = f.y(r[s.key] as number);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
    if (!s.dashed) {
      ctx.fillStyle = s.colour;
      for (const r of done) {
        ctx.beginPath();
        ctx.arc(f.x(r.n), f.y(r[s.key] as number), 2.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const last = done[done.length - 1];
    labels.push({ y: f.y(last[s.key] as number), text: NAMES[index], colour: s.colour });
  });
  const lastX = done.length ? f.x(done[done.length - 1].n) + 8 : f.right + 8;
  endLabels(ctx, p, lastX, labels);

  ctx.fillStyle = withAlpha(p.lanes[0], 0.8);
  ctx.font = `500 11px ${p.fontSans}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(burnt ? 'worst case, 3n − 2' : 'worst case, 2n − 3', f.right, f.top - 2);
}

export function averagesCaption(rows: AverageRow[]): string {
  const counts = rows.map((r) => r.count);
  const least = Math.min(...counts);
  if (least === 0 && Math.max(...counts) === 0) return 'Average flips per method: counting…';
  return `Average flips per method, over ${int(least)} random stacks of each size so far`;
}

export function averagesNote(rows: AverageRow[], burnt: boolean): string {
  const row =
    rows
      .slice()
      .reverse()
      .find((r) => r.count >= 20) ?? null;
  if (!row) return '';
  const unresolved = rows.reduce((a, r) => a + r.unresolved, 0);
  const tail =
    unresolved > 0
      ? ` For ${int(unresolved)} stacks the search ran out of budget and its greedy length was counted instead.`
      : '';
  const extra = row.best - row.gaps;
  const closeness =
    extra < 1
      ? 'less than one flip more than that lower bound'
      : `${fixed(extra, 1)} flips more than that lower bound`;
  return (
    `At ${row.n} ${burnt ? 'burnt ' : ''}pancakes the simple method averages ` +
    `${fixed(row.simple, 1)} flips, the greedy one ${fixed(row.greedy, 1)} and the shortest ` +
    `solution ${fixed(row.best, 1)}. The gap count, which no solution can beat, averages ` +
    `${fixed(row.gaps, 1)}, so on a random stack the shortest solution takes ${closeness}, ` +
    `while the simple method takes ${fixed(row.simple / row.best, 2)} times as many flips as ` +
    `the shortest. The dotted line is the most the simple method can ever take.${tail}`
  );
}
