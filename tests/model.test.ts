import { describe, expect, it } from 'vitest';
import { rankOf, stackCount, stackOf, takeCensus } from '../src/model/census';
import { shuffledStack } from '../src/model/shuffle';
import { greedyMethod, simpleMethod, solveOptimal, unsortedLength } from '../src/model/solvers';
import { flip, gaps, isSorted, isStack, replay } from '../src/model/stack';

const every = (n: number, burnt: boolean) =>
  Array.from({ length: stackCount(n, burnt) }, (_, r) => stackOf(r, n, burnt));

const distances = (n: number, burnt: boolean) => {
  // A plain breadth-first search, written separately from the census on purpose.
  const key = (s: number[]) => s.join(',');
  const start = Array.from({ length: n }, (_, i) => i + 1);
  const seen = new Map([[key(start), 0]]);
  let frontier = [start];
  for (let d = 1; frontier.length > 0; d++) {
    const next: number[][] = [];
    for (const s of frontier) {
      for (let k = burnt ? 1 : 2; k <= n; k++) {
        const t = flip(s, k, burnt);
        if (!seen.has(key(t))) {
          seen.set(key(t), d);
          next.push(t);
        }
      }
    }
    frontier = next;
  }
  return (s: number[]) => seen.get(key(s))!;
};

const sortsIt = (stack: number[], flips: number[], burnt: boolean) => {
  const states = replay(stack, flips, burnt);
  return isSorted(states[states.length - 1]);
};

describe('a flip', () => {
  it('turns the top k pancakes over and leaves the rest alone', () => {
    expect(flip([3, 1, 2, 4], 3, false)).toEqual([2, 1, 3, 4]);
    expect(flip([3, -1, 2, 4], 3, true)).toEqual([-2, 1, -3, 4]);
    expect(flip([2, 1], 1, true)).toEqual([-2, 1]);
  });

  it('undoes itself', () => {
    for (const burnt of [false, true]) {
      const s = shuffledStack(9, 4, burnt);
      for (let k = 1; k <= 9; k++) expect(flip(flip(s, k, burnt), k, burnt)).toEqual(s);
    }
  });
});

describe('gaps', () => {
  it('are zero exactly for the sorted stack', () => {
    for (const burnt of [false, true]) {
      for (const s of every(5, burnt)) expect(gaps(s, burnt) === 0).toBe(isSorted(s));
    }
  });

  it('count the plate as the pancake below the largest', () => {
    expect(gaps([3, 2, 1], false)).toBe(1);
    expect(gaps([1, 2, 3], false)).toBe(0);
    expect(gaps([-1], true)).toBe(1);
    expect(gaps([-2, -1, 3], true)).toBe(1);
  });
});

describe('the simple method', () => {
  it('sorts every stack within 2n − 3 flips, or 3n − 2 burnt', () => {
    for (let n = 2; n <= 7; n++) {
      for (const s of every(n, false)) {
        const flips = simpleMethod(s, false);
        expect(sortsIt(s, flips, false)).toBe(true);
        expect(flips.length).toBeLessThanOrEqual(2 * n - 3);
      }
    }
    for (let n = 1; n <= 5; n++) {
      for (const s of every(n, true)) {
        const flips = simpleMethod(s, true);
        expect(sortsIt(s, flips, true)).toBe(true);
        expect(flips.length).toBeLessThanOrEqual(3 * n - 2);
      }
    }
  });

  it('needs all 2n − 3 flips for some stacks', () => {
    const worst = Math.max(...every(7, false).map((s) => simpleMethod(s, false).length));
    expect(worst).toBe(11);
  });
});

describe('the greedy method', () => {
  it('sorts every small stack and stops', () => {
    for (let n = 1; n <= 7; n++) {
      for (const s of every(n, false)) expect(sortsIt(s, greedyMethod(s, false), false)).toBe(true);
    }
    for (let n = 1; n <= 5; n++) {
      for (const s of every(n, true)) expect(sortsIt(s, greedyMethod(s, true), true)).toBe(true);
    }
  });

  it('sorts large random stacks too', () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const burnt of [false, true]) {
        const s = shuffledStack(20, seed, burnt);
        const flips = greedyMethod(s, burnt);
        expect(sortsIt(s, flips, burnt)).toBe(true);
        expect(flips.length).toBeLessThanOrEqual(4 * 20 + 8);
      }
    }
  });
});

describe('the search for the fewest flips', () => {
  it('finds the true minimum for every stack of seven pancakes', () => {
    const exact = distances(7, false);
    for (const s of every(7, false)) {
      const solution = solveOptimal(s, false);
      expect(solution.optimal).toBe(true);
      expect(sortsIt(s, solution.flips, false)).toBe(true);
      expect(solution.flips.length).toBe(exact(s));
    }
  });

  it('finds the true minimum for every stack of five burnt pancakes', () => {
    const exact = distances(5, true);
    for (const s of every(5, true)) {
      const solution = solveOptimal(s, true);
      expect(solution.optimal).toBe(true);
      expect(sortsIt(s, solution.flips, true)).toBe(true);
      expect(solution.flips.length).toBe(exact(s));
    }
  });

  it('never beats the gap count and is never beaten by the other methods', () => {
    for (let seed = 1; seed <= 100; seed++) {
      for (const [n, burnt] of [
        [16, false],
        [10, true],
      ] as const) {
        const s = shuffledStack(n, seed, burnt);
        const best = solveOptimal(s, burnt).flips.length;
        expect(best).toBeGreaterThanOrEqual(gaps(s, burnt));
        expect(best).toBeLessThanOrEqual(greedyMethod(s, burnt).length);
        expect(best).toBeLessThanOrEqual(simpleMethod(s, burnt).length);
      }
    }
  });

  it('stops at its budget with an honest lower bound and a sequence that still works', () => {
    const s = shuffledStack(18, 3, true);
    const cut = solveOptimal(s, true, 50);
    expect(cut.optimal).toBe(false);
    expect(sortsIt(s, cut.flips, true)).toBe(true);
    const full = solveOptimal(s, true);
    expect(cut.lowerBound).toBeLessThanOrEqual(full.flips.length);
  });
});

describe('the census', () => {
  it('numbers stacks one to one', () => {
    for (const burnt of [false, true]) {
      for (let r = 0; r < stackCount(5, burnt); r++) {
        expect(rankOf(stackOf(r, 5, burnt), burnt)).toBe(r);
      }
    }
  });

  it('agrees with a plain search', () => {
    for (const burnt of [false, true]) {
      const n = burnt ? 4 : 6;
      const census = takeCensus(n, burnt);
      const exact = distances(n, burnt);
      const counts: number[] = [];
      for (const s of every(n, burnt)) counts[exact(s)] = (counts[exact(s)] ?? 0) + 1;
      expect(census.counts).toEqual(counts);
    }
  });
});

describe('helpers', () => {
  it('measures the unsorted part from the top', () => {
    expect(unsortedLength([2, 1, 3, 4])).toBe(2);
    expect(unsortedLength([1, 2, 3])).toBe(0);
    expect(unsortedLength([1, 2, 4, 3])).toBe(4);
  });

  it('draws the same valid, unsorted stack for the same seed', () => {
    for (const burnt of [false, true]) {
      for (let n = 2; n <= 20; n++) {
        const a = shuffledStack(n, 77, burnt);
        expect(a).toEqual(shuffledStack(n, 77, burnt));
        expect(isStack(a, burnt)).toBe(true);
        expect(isSorted(a)).toBe(false);
      }
    }
  });
});
