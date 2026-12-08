/**
 * A stack of pancakes, listed from the top down. Pancake k has size k, so a sorted stack is
 * 1, 2, …, n with the smallest on top. In a burnt stack a pancake lying burnt side up is
 * stored with a minus sign, so the sorted stack has every number positive.
 */
export type Stack = readonly number[];

/** Put the spatula under the k-th pancake from the top and turn the k pancakes above over. */
export function flip(stack: Stack, k: number, burnt: boolean): number[] {
  const out = stack.slice();
  for (let i = 0; i < k; i++) out[i] = burnt ? -stack[k - 1 - i] : stack[k - 1 - i];
  return out;
}

/** The same flip, done in place on a typed array: the solvers make millions of them. */
export function flipInPlace(stack: Int8Array, k: number, burnt: boolean): void {
  for (let i = 0, j = k - 1; i < j; i++, j--) {
    const t = stack[i];
    stack[i] = stack[j];
    stack[j] = t;
  }
  if (burnt) for (let i = 0; i < k; i++) stack[i] = -stack[i];
}

export function sorted(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i + 1);
}

export function isSorted(stack: Stack): boolean {
  for (let i = 0; i < stack.length; i++) if (stack[i] !== i + 1) return false;
  return true;
}

/**
 * Whether two neighbours, `upper` lying on `lower`, belong together. Unburnt pancakes belong
 * together when their sizes differ by one, in either order; burnt ones only when they would
 * stay together in the sorted stack, which also fixes which way up they lie. The plate counts
 * as pancake n + 1.
 */
export function adjacent(upper: number, lower: number, burnt: boolean): boolean {
  return burnt ? lower - upper === 1 : Math.abs(upper - lower) === 1;
}

/**
 * Gaps: neighbouring pancakes, or the bottom pancake and the plate, that do not belong
 * together. A flip changes exactly one pair of neighbours (the two on either side of the
 * spatula), so it can close at most one gap, and the stack needs at least this many flips.
 */
export function gaps(stack: Stack, burnt: boolean): number {
  const n = stack.length;
  let count = 0;
  for (let i = 0; i < n; i++) {
    const below = i + 1 < n ? stack[i + 1] : n + 1;
    if (!adjacent(stack[i], below, burnt)) count++;
  }
  return count;
}

/** Where the spatula can go: under pancake 1 only makes sense when it can be turned over. */
export function firstUsefulFlip(burnt: boolean): number {
  return burnt ? 1 : 2;
}

/** Applies a list of flips and returns every stack along the way, the start included. */
export function replay(stack: Stack, flips: readonly number[], burnt: boolean): number[][] {
  const states = [stack.slice()];
  let current = stack.slice();
  for (const k of flips) {
    current = flip(current, k, burnt);
    states.push(current);
  }
  return states;
}

/** True when the list of numbers is a stack of pancakes 1 … n, each once, signs aside. */
export function isStack(values: readonly number[], burnt: boolean): boolean {
  const n = values.length;
  if (n < 1 || n > 30) return false;
  const seen = new Set<number>();
  for (const v of values) {
    if (!Number.isInteger(v) || v === 0) return false;
    if (!burnt && v < 0) return false;
    const size = Math.abs(v);
    if (size > n || seen.has(size)) return false;
    seen.add(size);
  }
  return true;
}
