import { createRng } from './rng';
import { isSorted } from './stack';

/**
 * Stack number `seed` of n pancakes: a shuffle drawn from the seed alone, so a link with the
 * seed in it always opens the same stack. A burnt stack also gets a random side up for every
 * pancake. A stack that comes out sorted is drawn again.
 */
export function shuffledStack(n: number, seed: number, burnt: boolean): number[] {
  const rng = createRng(seed, n * 2 + (burnt ? 1 : 0));
  for (;;) {
    const stack = Array.from({ length: n }, (_, i) => i + 1);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      const t = stack[i];
      stack[i] = stack[j];
      stack[j] = t;
    }
    if (burnt) for (let i = 0; i < n; i++) if (rng.next() < 0.5) stack[i] = -stack[i];
    if (n < 2 && !burnt) return stack;
    if (!isSorted(stack)) return stack;
  }
}
