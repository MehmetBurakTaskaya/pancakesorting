/**
 * Counts every stack of up to ten pancakes (eight burnt) by the number of flips it needs and
 * writes the table the page shows to src/data/census.json.
 *
 *   npm run census
 *
 * Takes about a minute; most of it is the 10,321,920 burnt stacks of eight.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { takeCensus, type Census } from '../src/model/census';

const root = resolve(new URL('..', import.meta.url).pathname);
const out: { unburnt: Census[]; burnt: Census[] } = { unburnt: [], burnt: [] };

for (const [burnt, max] of [
  [false, 10],
  [true, 8],
] as const) {
  for (let n = 1; n <= max; n++) {
    const started = performance.now();
    const census = takeCensus(n, burnt);
    out[burnt ? 'burnt' : 'unburnt'].push(census);
    const seconds = ((performance.now() - started) / 1000).toFixed(1);
    console.log(
      `${burnt ? 'burnt  ' : 'unburnt'} n = ${String(n).padStart(2)}: hardest needs ` +
        `${census.counts.length - 1} flips (${seconds} s)`,
    );
  }
}

writeFileSync(resolve(root, 'src/data/census.json'), JSON.stringify(out) + '\n');
console.log('src/data/census.json written');
