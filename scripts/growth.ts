/**
 * How the fewest flips grow with the number of pancakes, for the chart "More pancakes, more
 * flips": up to ten pancakes from the census (every stack, exact), from eleven to twenty from
 * 2,000 random stacks each (the page's stack numbers 1 to 2,000), solved exactly.
 *
 *   npm run growth
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import census from '../src/data/census.json';
import type { Census } from '../src/model/census';
import { shuffledStack } from '../src/model/shuffle';
import { solveOptimal } from '../src/model/solvers';

const root = resolve(new URL('..', import.meta.url).pathname);
const SAMPLES = 2000;

export interface GrowthRow {
  n: number;
  /** True when every stack was counted; false for a random sample. */
  exact: boolean;
  stacks: number;
  mean: number;
  p10: number;
  p50: number;
  p90: number;
  /** The most flips seen: the pancake number when exact, a lower bound on it otherwise. */
  max: number;
}

/** The q-quantile of a distribution given as counts per number of flips. */
function quantile(counts: number[], q: number): number {
  const total = counts.reduce((a, b) => a + b, 0);
  let seen = 0;
  for (let d = 0; d < counts.length; d++) {
    seen += counts[d];
    if (seen >= q * total) return d;
  }
  return counts.length - 1;
}

const rows: GrowthRow[] = [];
for (const c of (census as { unburnt: Census[] }).unburnt) {
  const stacks = c.counts.reduce((a, b) => a + b, 0);
  rows.push({
    n: c.n,
    exact: true,
    stacks,
    mean: c.counts.reduce((a, b, d) => a + b * d, 0) / stacks,
    p10: quantile(c.counts, 0.1),
    p50: quantile(c.counts, 0.5),
    p90: quantile(c.counts, 0.9),
    max: c.counts.length - 1,
  });
}
for (let n = rows.length + 1; n <= 20; n++) {
  const counts: number[] = [];
  for (let seed = 1; seed <= SAMPLES; seed++) {
    const solution = solveOptimal(shuffledStack(n, seed, false), false);
    if (!solution.optimal) throw new Error(`Search ran out of budget at n = ${n}, stack ${seed}`);
    const d = solution.flips.length;
    counts[d] = (counts[d] ?? 0) + 1;
  }
  for (let d = 0; d < counts.length; d++) counts[d] ??= 0;
  rows.push({
    n,
    exact: false,
    stacks: SAMPLES,
    mean: counts.reduce((a, b, d) => a + b * d, 0) / SAMPLES,
    p10: quantile(counts, 0.1),
    p50: quantile(counts, 0.5),
    p90: quantile(counts, 0.9),
    max: counts.length - 1,
  });
}

for (const r of rows) {
  console.log(
    `n=${String(r.n).padStart(2)} ${r.exact ? 'all   ' : 'sample'} mean ${r.mean.toFixed(3)} ` +
      `p10 ${r.p10} median ${r.p50} p90 ${r.p90} max ${r.max}`,
  );
}
writeFileSync(resolve(root, 'src/data/growth.json'), JSON.stringify(rows) + '\n');
console.log('src/data/growth.json written');
