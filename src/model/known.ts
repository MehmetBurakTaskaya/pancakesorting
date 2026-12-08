/**
 * What is known about the hardest stacks, for the chart of bounds. Indexed by the number of
 * pancakes; entry 0 is unused.
 */

/**
 * The pancake numbers: the most flips any stack of n pancakes can need. Known for n = 1 to
 * 19 (OEIS A058986); n = 18 and 19 are Cibulka (2011). Nobody knows the value for 20.
 */
export const PANCAKE_NUMBERS = [
  NaN,
  0,
  1,
  3,
  4,
  5,
  7,
  8,
  9,
  10,
  11,
  13,
  14,
  15,
  16,
  17,
  18,
  19,
  20,
  22,
];

/** The same for burnt pancakes, known for n = 1 to 17 (OEIS A078941). */
export const BURNT_PANCAKE_NUMBERS = [
  NaN,
  1,
  4,
  6,
  8,
  10,
  12,
  14,
  15,
  17,
  18,
  19,
  21,
  22,
  23,
  25,
  26,
  28,
];

export interface Bound {
  id: string;
  label: string;
  /** Who and when, for the chart's labels. */
  source: string;
  kind: 'upper' | 'lower';
  /** Flips as a function of n, drawn as a line. */
  at: (n: number) => number;
}

/** Bounds on the pancake number, unburnt. */
export const BOUNDS: Bound[] = [
  {
    id: 'simple',
    label: '2n − 3',
    source: 'simple method',
    kind: 'upper',
    at: (n) => 2 * n - 3,
  },
  {
    id: 'gates',
    label: '(5n + 5)/3',
    source: 'Gates & Papadimitriou 1979',
    kind: 'upper',
    at: (n) => (5 * n + 5) / 3,
  },
  {
    id: 'chitturi',
    label: '18n/11',
    source: 'Chitturi et al. 2009',
    kind: 'upper',
    at: (n) => (18 * n) / 11,
  },
  {
    id: 'heydari',
    label: '15n/14',
    source: 'Heydari & Sudborough 1997',
    kind: 'lower',
    at: (n) => (15 * n) / 14,
  },
];
