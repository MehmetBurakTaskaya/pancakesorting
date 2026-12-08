/**
 * The figures quoted in the README.
 *
 *   npm run measure
 *
 * Random stacks are drawn with the page's own shuffle, from stack number 1 upwards, so every
 * figure here can be reproduced by opening the same stack in the page.
 */
import census from '../src/data/census.json';
import type { Census } from '../src/model/census';
import { shuffledStack } from '../src/model/shuffle';
import { greedyMethod, simpleMethod, solveOptimal } from '../src/model/solvers';
import { gaps } from '../src/model/stack';

const tables = census as { unburnt: Census[]; burnt: Census[] };
const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
const fmt = new Intl.NumberFormat('en-US');

console.log('## Census');
for (const [name, table] of [
  ['unburnt', tables.unburnt],
  ['burnt', tables.burnt],
] as const) {
  for (const c of table) {
    const total = c.counts.reduce((a, b) => a + b, 0);
    const mean = c.counts.reduce((a, b, d) => a + b * d, 0) / total;
    const max = c.counts.length - 1;
    console.log(
      `${name} n=${String(c.n).padStart(2)}  stacks ${fmt.format(total).padStart(10)}  ` +
        `P=${String(max).padStart(2)}  hardest ${fmt.format(c.counts[max]).padStart(6)} ` +
        `(${pct(c.counts[max] / total)})  mean ${mean.toFixed(3)}  gap exact ${pct(c.slack[0] / total)}  ` +
        `+1 ${pct((c.slack[1] ?? 0) / total)}  max slack ${c.slack.length - 1}  ` +
        `example ${JSON.stringify(c.hardest[0])}`,
    );
  }
}

console.log('\n## The simple method on the hardest stacks of ten');
for (const stack of tables.unburnt[9].hardest) {
  console.log(
    `${JSON.stringify(stack)}: simple ${simpleMethod(stack, false).length}, ` +
      `greedy ${greedyMethod(stack, false).length}, fewest ${solveOptimal(stack, false).flips.length}`,
  );
}

console.log('\n## Random stacks');
for (const [n, burnt, count] of [
  [10, false, 10000],
  [20, false, 2000],
  [10, true, 2000],
] as const) {
  let simple = 0;
  let greedy = 0;
  let best = 0;
  let gapSum = 0;
  let greedyOptimal = 0;
  let gapExact = 0;
  let worstSlack = 0;
  let unresolved = 0;
  const nodes: number[] = [];
  const started = performance.now();
  for (let seed = 1; seed <= count; seed++) {
    const stack = shuffledStack(n, seed, burnt);
    const s = solveOptimal(stack, burnt);
    const g = greedyMethod(stack, burnt).length;
    const gap = gaps(stack, burnt);
    if (!s.optimal) unresolved++;
    simple += simpleMethod(stack, burnt).length;
    greedy += g;
    best += s.flips.length;
    gapSum += gap;
    if (g === s.flips.length) greedyOptimal++;
    if (gap === s.flips.length) gapExact++;
    worstSlack = Math.max(worstSlack, s.flips.length - gap);
    nodes.push(s.nodes);
  }
  nodes.sort((a, b) => a - b);
  const seconds = (performance.now() - started) / 1000;
  console.log(
    `${burnt ? 'burnt' : 'unburnt'} n=${n}, stacks 1..${count}: simple ${(simple / count).toFixed(2)}, ` +
      `greedy ${(greedy / count).toFixed(2)}, fewest ${(best / count).toFixed(2)}, gaps ${(gapSum / count).toFixed(2)}; ` +
      `greedy optimal ${pct(greedyOptimal / count)}, gap count exact ${pct(gapExact / count)}, ` +
      `worst slack ${worstSlack}; search positions median ${nodes[count >> 1]}, ` +
      `99th percentile ${nodes[Math.floor(count * 0.99)]}, max ${nodes[count - 1]}; ` +
      `unresolved ${unresolved}; ${seconds.toFixed(1)} s`,
  );
}

console.log('\n## The page’s first stack (ten pancakes, stack no. 1)');
const first = shuffledStack(10, 1, false);
console.log(
  `${JSON.stringify(first)}: gaps ${gaps(first, false)}, simple ${simpleMethod(first, false).length}, ` +
    `greedy ${greedyMethod(first, false).length}, fewest ${solveOptimal(first, false).flips.length}`,
);
