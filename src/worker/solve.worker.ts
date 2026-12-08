/// <reference lib="webworker" />
import { shuffledStack } from '../model/shuffle';
import { greedyMethod, simpleMethod, solveOptimal, type Solution } from '../model/solvers';
import { gaps } from '../model/stack';

/**
 * Two jobs, each in its own instance of this worker: the fewest flips for one stack, and
 * running averages over many random stacks for the chart under the race.
 */
export type Request =
  | { type: 'solve'; id: number; stack: number[]; burnt: boolean; budget: number }
  | { type: 'averages'; id: number; burnt: boolean; sizes: number[]; rounds: number[] }
  | { type: 'stop' };

export interface AverageRow {
  n: number;
  count: number;
  simple: number;
  greedy: number;
  best: number;
  gaps: number;
  /** Stacks where the search ran out of budget; counted with their greedy length. */
  unresolved: number;
}

export type Reply =
  | { type: 'solved'; id: number; solution: Solution }
  | { type: 'averages'; id: number; rows: AverageRow[]; done: boolean };

const scope = self as unknown as DedicatedWorkerGlobalScope;
let running = 0;

// Seeds for the averages start far away from the stack numbers people type in.
const SEED_OFFSET = 500000;

scope.onmessage = (event: MessageEvent<Request>) => {
  const message = event.data;
  if (message.type === 'solve') {
    const solution = solveOptimal(message.stack, message.burnt, message.budget);
    scope.postMessage({ type: 'solved', id: message.id, solution } satisfies Reply);
    return;
  }
  if (message.type === 'stop') {
    running = 0;
    return;
  }

  const { id, burnt, sizes, rounds } = message;
  running = id;
  const rows: AverageRow[] = sizes.map((n) => ({
    n,
    count: 0,
    simple: 0,
    greedy: 0,
    best: 0,
    gaps: 0,
    unresolved: 0,
  }));
  const sums = sizes.map(() => ({ simple: 0, greedy: 0, best: 0, gaps: 0 }));
  let round = 0;
  let index = 0;

  // One size at a time, a slice of stacks per message, so a new request can cut in.
  const step = () => {
    if (running !== id) return;
    const target = rounds[round];
    const row = rows[index];
    const sum = sums[index];
    const started = performance.now();
    while (row.count < target && performance.now() - started < 40) {
      const seed = SEED_OFFSET + row.count + 1;
      const stack = shuffledStack(row.n, seed, burnt);
      const best = solveOptimal(stack, burnt, 2e6);
      sum.simple += simpleMethod(stack, burnt).length;
      sum.greedy += greedyMethod(stack, burnt).length;
      sum.best += best.flips.length;
      sum.gaps += gaps(stack, burnt);
      if (!best.optimal) row.unresolved++;
      row.count++;
      row.simple = sum.simple / row.count;
      row.greedy = sum.greedy / row.count;
      row.best = sum.best / row.count;
      row.gaps = sum.gaps / row.count;
    }
    if (row.count >= target) {
      index++;
      if (index === rows.length) {
        index = 0;
        round++;
      }
    }
    const done = round >= rounds.length;
    scope.postMessage({ type: 'averages', id, rows, done } satisfies Reply);
    if (!done) setTimeout(step, 0);
  };
  step();
};
