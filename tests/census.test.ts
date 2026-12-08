import { describe, expect, it } from 'vitest';
import census from '../src/data/census.json';
import { stackCount } from '../src/model/census';
import { PANCAKE_NUMBERS, BURNT_PANCAKE_NUMBERS } from '../src/model/known';
import { solveOptimal } from '../src/model/solvers';

describe('the stored census', () => {
  it('counts every stack once', () => {
    for (const table of [census.unburnt, census.burnt]) {
      for (const c of table) {
        const sum = c.counts.reduce((a, b) => a + b, 0);
        expect(sum).toBe(stackCount(c.n, c.burnt));
      }
    }
  });

  it('matches the published pancake numbers (OEIS A058986 and A078941)', () => {
    for (const c of census.unburnt) expect(c.counts.length - 1).toBe(PANCAKE_NUMBERS[c.n]);
    for (const c of census.burnt) expect(c.counts.length - 1).toBe(BURNT_PANCAKE_NUMBERS[c.n]);
  });

  it('lists hardest stacks that really need that many flips', () => {
    for (const table of [census.unburnt, census.burnt]) {
      for (const c of table) {
        for (const stack of c.hardest) {
          expect(solveOptimal(stack, c.burnt).flips.length).toBe(c.counts.length - 1);
        }
      }
    }
  });
});
