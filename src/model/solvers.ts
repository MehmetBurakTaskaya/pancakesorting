import { adjacent, firstUsefulFlip, flip, flipInPlace, gaps, type Stack } from './stack';

/** Length of the part of the stack that is not yet in its final place, counted from the top. */
export function unsortedLength(stack: Stack): number {
  let m = stack.length;
  while (m > 0 && stack[m - 1] === m) m--;
  return m;
}

/**
 * The method everyone finds first: bring the largest pancake that is not yet in place to the
 * top, then flip it down to where it belongs. Two flips per pancake at most, and the last two
 * pancakes need at most one between them, so an unburnt stack never takes more than 2n − 3.
 * A burnt pancake may also need turning over on top before it goes down: at most 3n − 2.
 */
export function simpleMethod(stack: Stack, burnt: boolean): number[] {
  let s = stack.slice();
  const flips: number[] = [];
  const go = (k: number) => {
    s = flip(s, k, burnt);
    flips.push(k);
  };
  for (let m = s.length; m >= (burnt ? 1 : 2); m--) {
    if (s[m - 1] === m) continue;
    const at = s.findIndex((v) => Math.abs(v) === m);
    if (at > 0) go(at + 1);
    // Burnt side up on top means burnt side down once it is flipped into place.
    if (burnt && s[0] === m) go(1);
    go(m);
  }
  return flips;
}

/** Whether putting the spatula under pancake k would close the gap just below it. */
function closesGap(s: Stack, k: number, burnt: boolean): boolean {
  const n = s.length;
  const below = k < n ? s[k] : n + 1;
  const top = burnt ? -s[0] : s[0];
  return !adjacent(s[k - 1], below, burnt) && adjacent(top, below, burnt);
}

function gapClosers(s: Stack, m: number, burnt: boolean): number[] {
  const out: number[] = [];
  for (let k = m; k >= firstUsefulFlip(burnt); k--) if (closesGap(s, k, burnt)) out.push(k);
  return out;
}

/**
 * Close a gap whenever one flip can, and never open one without a reason. When the largest
 * pancake still out of place is on top it goes straight down; when no flip closes a gap, the
 * largest pancake is brought up so that the next flip can. Among several flips that close a
 * gap it takes the one that leaves the most such flips for the next move. No guarantee: it is
 * the idea behind the better algorithms in its simplest form, not one of them.
 */
export function greedyMethod(stack: Stack, burnt: boolean): number[] {
  let s = stack.slice();
  const n = s.length;
  const flips: number[] = [];
  const go = (k: number) => {
    s = flip(s, k, burnt);
    flips.push(k);
  };
  for (let m = unsortedLength(s); m > 0; m = unsortedLength(s)) {
    if (flips.length > 4 * n + 8) {
      // Cannot happen (every round either closes a gap or puts a pancake in place), but a
      // safety net costs nothing.
      return flips.concat(simpleMethod(s, burnt));
    }
    if (s[0] === (burnt ? -m : m)) {
      go(m);
      continue;
    }
    if (burnt && s[0] === m) {
      go(1);
      continue;
    }
    const options = gapClosers(s, m, burnt);
    if (options.length > 0) {
      let best = options[0];
      let bestScore = -1;
      for (const k of options) {
        const next = flip(s, k, burnt);
        const score = gapClosers(next, unsortedLength(next), burnt).length;
        if (score > bestScore) {
          best = k;
          bestScore = score;
        }
      }
      go(best);
      continue;
    }
    go(s.findIndex((v) => Math.abs(v) === m) + 1);
  }
  return flips;
}

export interface Solution {
  /** The flips, as the number of pancakes above the spatula each time. */
  flips: number[];
  /** True when the search finished and no shorter sequence exists. */
  optimal: boolean;
  /** No sequence shorter than this exists; equal to flips.length when optimal. */
  lowerBound: number;
  /** Positions the search looked at. */
  nodes: number;
}

class OutOfBudget extends Error {}

/**
 * The fewest flips, by iterative-deepening A* with the gap count as its estimate. The gap
 * count never overestimates (a flip closes at most one gap), so the first sequence the search
 * finds is a shortest one. Flips that close a gap are tried first. If the search runs past
 * `budget` positions it stops and returns the greedy sequence with what it has proved.
 */
export function solveOptimal(stack: Stack, burnt: boolean, budget = 5e7): Solution {
  const n = stack.length;
  const s = Int8Array.from(stack);
  const path: number[] = [];
  const first = firstUsefulFlip(burnt);
  let nodes = 0;
  const start = gaps(stack, burnt);
  let bound = start;
  if (bound === 0) return { flips: [], optimal: true, lowerBound: 0, nodes: 1 };

  // How each flip would change the gap count, one row per depth of the search.
  const rows: Int8Array[] = [];
  let nextBound = Infinity;

  const search = (g: number, h: number, previous: number): boolean => {
    nodes++;
    if (h === 0) return true;
    if (nodes > budget) throw new OutOfBudget();
    const deltas = (rows[g] ??= new Int8Array(n + 1));
    const top = burnt ? -s[0] : s[0];
    for (let k = first; k <= n; k++) {
      const below = k < n ? s[k] : n + 1;
      deltas[k] =
        (adjacent(s[k - 1], below, burnt) ? 1 : 0) - (adjacent(top, below, burnt) ? 1 : 0);
    }
    // Flips that close a gap first, then those that leave the count alone, then the rest.
    for (let want = -1; want <= 1; want++) {
      for (let k = n; k >= first; k--) {
        if (deltas[k] !== want || k === previous) continue;
        const f = g + 1 + h + want;
        if (f > bound) {
          if (f < nextBound) nextBound = f;
          continue;
        }
        flipInPlace(s, k, burnt);
        path.push(k);
        if (search(g + 1, h + want, k)) return true;
        path.pop();
        flipInPlace(s, k, burnt);
      }
    }
    return false;
  };

  try {
    for (;;) {
      nextBound = Infinity;
      if (search(0, start, -1)) {
        return { flips: path.slice(), optimal: true, lowerBound: path.length, nodes };
      }
      bound = nextBound;
    }
  } catch (error) {
    if (!(error instanceof OutOfBudget)) throw error;
    const fallback = greedyMethod(stack, burnt);
    return { flips: fallback, optimal: false, lowerBound: bound, nodes };
  }
}
