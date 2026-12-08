/**
 * Every stack of n pancakes, sorted by how many flips it needs: a breadth-first search from
 * the sorted stack. A flip undoes itself, so the distance from the sorted stack to a stack is
 * the number of flips that stack needs. Stacks are numbered by their Lehmer code (and, for
 * burnt pancakes, one bit per pancake for the side that is up).
 */

import { gaps } from './stack';

const factorials = [1];
for (let i = 1; i <= 12; i++) factorials.push(factorials[i - 1] * i);

export function stackCount(n: number, burnt: boolean): number {
  return factorials[n] * (burnt ? 2 ** n : 1);
}

export function rankOf(stack: ArrayLike<number>, burnt: boolean): number {
  const n = stack.length;
  let rank = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(stack[i]);
    let smaller = 0;
    for (let j = i + 1; j < n; j++) if (Math.abs(stack[j]) < a) smaller++;
    rank += smaller * factorials[n - 1 - i];
  }
  if (!burnt) return rank;
  let bits = 0;
  for (let i = 0; i < n; i++) if (stack[i] < 0) bits |= 1 << i;
  return rank * 2 ** n + bits;
}

export function stackOf(rank: number, n: number, burnt: boolean): number[] {
  let bits = 0;
  if (burnt) {
    bits = rank % 2 ** n;
    rank = Math.floor(rank / 2 ** n);
  }
  const pool = Array.from({ length: n }, (_, i) => i + 1);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const f = factorials[n - 1 - i];
    const index = Math.floor(rank / f);
    rank -= index * f;
    out.push(pool.splice(index, 1)[0]);
  }
  if (burnt) for (let i = 0; i < n; i++) if (bits & (1 << i)) out[i] = -out[i];
  return out;
}

export interface Census {
  n: number;
  burnt: boolean;
  /** counts[d] = number of stacks that need exactly d flips. */
  counts: number[];
  /** A few of the stacks that need the most flips, in rank order. */
  hardest: number[][];
  /**
   * slack[j] = number of stacks that need exactly j flips more than their gap count, the
   * lower bound the page shows while you play. slack[0] is how often that bound is exact.
   */
  slack: number[];
}

/** Breadth-first search over all stacks of n pancakes; fine up to n = 10, or 8 burnt. */
export function takeCensus(n: number, burnt: boolean, examples = 3): Census {
  const total = stackCount(n, burnt);
  const distance = new Uint8Array(total).fill(255);
  const queue = new Uint32Array(total);
  const start = Array.from({ length: n }, (_, i) => i + 1);
  const startRank = rankOf(start, burnt);
  distance[startRank] = 0;
  queue[0] = startRank;
  let head = 0;
  let tail = 1;
  const work = new Int8Array(n);
  const first = burnt ? 1 : 2;
  const slack: number[] = [];
  while (head < tail) {
    const rank = queue[head++];
    const d = distance[rank];
    const s = stackOf(rank, n, burnt);
    const extra = d - gaps(s, burnt);
    slack[extra] = (slack[extra] ?? 0) + 1;
    for (let k = first; k <= n; k++) {
      for (let i = 0; i < n; i++) work[i] = s[i];
      for (let i = 0; i < k; i++) work[i] = burnt ? -s[k - 1 - i] : s[k - 1 - i];
      const next = rankOf(work, burnt);
      if (distance[next] === 255) {
        distance[next] = d + 1;
        queue[tail++] = next;
      }
    }
  }
  const counts: number[] = [];
  for (let r = 0; r < total; r++) counts[distance[r]] = (counts[distance[r]] ?? 0) + 1;
  for (let d = 0; d < counts.length; d++) counts[d] ??= 0;
  const max = counts.length - 1;
  const hardest: number[][] = [];
  for (let r = 0; r < total && hardest.length < examples; r++) {
    if (distance[r] === max) hardest.push(stackOf(r, n, burnt));
  }
  for (let j = 0; j < slack.length; j++) slack[j] ??= 0;
  return { n, burnt, counts, hardest, slack };
}
