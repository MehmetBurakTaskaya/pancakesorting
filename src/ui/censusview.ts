import census from '../data/census.json';
import type { Census } from '../model/census';
import { drawAxes, makeFrame } from './chart';
import { compact, fixed, int } from './format';
import { fitCanvas, withAlpha, type Palette } from './theme';

export const CENSUS = census as { unburnt: Census[]; burnt: Census[] };

export function censusFor(n: number, burnt: boolean): Census {
  const table = burnt ? CENSUS.burnt : CENSUS.unburnt;
  return table[Math.min(Math.max(n, 1), table.length) - 1];
}

export const censusMax = (burnt: boolean) => (burnt ? CENSUS.burnt : CENSUS.unburnt).length;

export interface CensusSummary {
  total: number;
  mean: number;
  max: number;
  hardestCount: number;
  exact: number;
  oneOff: number;
  peak: number;
}

export function summarise(c: Census): CensusSummary {
  const total = c.counts.reduce((a, b) => a + b, 0);
  const mean = c.counts.reduce((a, b, d) => a + b * d, 0) / total;
  const max = c.counts.length - 1;
  let peak = 0;
  c.counts.forEach((v, d) => {
    if (v > c.counts[peak]) peak = d;
  });
  return {
    total,
    mean,
    max,
    hardestCount: c.counts[max],
    exact: c.slack[0] / total,
    oneOff: (c.slack[1] ?? 0) / total,
    peak,
  };
}

const percent = (x: number) =>
  x === 0 ? 'none' : x < 0.001 ? `1 in ${int(Math.round(1 / x))}` : `${fixed(x * 100, 1)}%`;

export function readoutHtml(c: Census): string {
  const s = summarise(c);
  const name = c.burnt ? 'Burnt pancake number' : 'Pancake number';
  return `
    <div class="readout-main"><dt>${name} for ${c.n}</dt><dd>${s.max} flips</dd></div>
    <div><dt>Stacks</dt><dd>${int(s.total)}</dd></div>
    <div><dt>Stacks that need all ${s.max}</dt><dd>${int(s.hardestCount)}<small>${percent(s.hardestCount / s.total)}</small></dd></div>
    <div><dt>Average flips needed</dt><dd>${fixed(s.mean, 3)}</dd></div>
    <div><dt>Gap count exactly right</dt><dd>${percent(s.exact)}</dd></div>
    <div><dt>Gap count one short</dt><dd>${percent(s.oneOff)}</dd></div>`;
}

export function drawCensus(canvas: HTMLCanvasElement, p: Palette, c: Census): void {
  const width = canvas.clientWidth || 600;
  const height = Math.round(Math.min(320, Math.max(230, width * 0.42)));
  const ctx = fitCanvas(canvas, width, height);
  ctx.clearRect(0, 0, width, height);
  const s = summarise(c);
  const maxCount = Math.max(...c.counts);
  const f = makeFrame(
    width,
    height,
    { left: 44, right: 16, top: 30, bottom: 42 },
    [-0.5, s.max + 0.5],
    [0, maxCount * 1.08],
  );
  drawAxes(ctx, p, f, {
    xTicks: c.counts.map((_, d) => d),
    yMax: maxCount * 1.08,
    xLabel: 'flips needed',
    yLabel: 'stacks',
    yFormat: compact,
  });
  const slot = (f.x(1) - f.x(0)) * 0.72;
  c.counts.forEach((count, d) => {
    const x = f.x(d) - slot / 2;
    const top = f.y(count);
    const h = Math.max(count > 0 ? 2 : 0, f.bottom - top);
    ctx.fillStyle = d === s.max ? p.accent : withAlpha(p.lanes[2], d === s.peak ? 0.95 : 0.7);
    ctx.fillRect(x, f.bottom - h, slot, h);
    ctx.fillStyle = d === s.max ? p.accent : p.muted;
    ctx.font = `${d === s.max ? 700 : 500} 11px ${p.fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(compact(count), f.x(d), f.bottom - h - 3);
  });
  // The average, as a thin line.
  const x = f.x(s.mean);
  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, f.top - 6);
  ctx.lineTo(x, f.bottom);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = p.ink;
  ctx.font = `600 11px ${p.fontSans}`;
  ctx.textAlign = x > width - 90 ? 'right' : 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`average ${fixed(s.mean, 2)}`, x + (x > width - 90 ? -4 : 4), f.top - 10);
}

export function censusCaption(c: Census): string {
  return `How many of the ${int(summarise(c).total)} stacks of ${c.n} ${c.burnt ? 'burnt ' : ''}pancakes need each number of flips`;
}

export function censusNote(c: Census): string {
  const s = summarise(c);
  if (c.n === 1) {
    return c.burnt
      ? 'One pancake, burnt side up or down. Burnt side up takes one flip.'
      : 'One pancake is always sorted.';
  }
  const peakShare = c.counts[s.peak] / s.total;
  const hardest =
    s.hardestCount === 1
      ? `Exactly one stack needs all ${s.max}`
      : `${int(s.hardestCount)} stacks need all ${s.max} (${percent(s.hardestCount / s.total)})`;
  return (
    `Only the sorted stack needs no flips. The most common number is ${s.peak}, for ` +
    `${percent(peakShare)} of all stacks. ${hardest}: those are the hardest stacks, the last ` +
    `bar. The gap count you see while playing is exactly right for ${percent(s.exact)} of ` +
    `stacks and one short for another ${percent(s.oneOff)}.`
  );
}
