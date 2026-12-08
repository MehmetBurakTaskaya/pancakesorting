import './styles.css';
import { BURNT_PANCAKE_NUMBERS } from './model/known';
import { shuffledStack } from './model/shuffle';
import { greedyMethod, simpleMethod, type Solution } from './model/solvers';
import { flip, gaps, isSorted, isStack } from './model/stack';
import { averagesCaption, averagesNote, drawAverages } from './ui/averagesview';
import { boundsLine, drawBounds } from './ui/boundsview';
import {
  censusCaption,
  censusFor,
  censusMax,
  censusNote,
  CENSUS,
  drawCensus,
  readoutHtml,
} from './ui/censusview';
import { int, plural } from './ui/format';
import { drawGrowth, growthNote } from './ui/growthview';
import { bandY } from './ui/pancakes';
import { Race } from './ui/raceview';
import { StackCanvas } from './ui/stackcanvas';
import { initTheme, readPalette } from './ui/theme';
import type { AverageRow, Reply, Request } from './worker/solve.worker';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const MIN_N = 2;
const MAX_N = 20;
const MAX_N_BURNT = 14;
const SOLVE_BUDGET = 5e7;
// Stack no. 42 is a typical ten: nine gaps, and the three methods need 17, 11 and 10 flips.
const DEFAULT_SEED = 42;

// ---------------------------------------------------------------------------------------------
// The search runs in a worker; answers are kept by stack so nothing is searched twice.

const solver = new Worker(new URL('./worker/solve.worker.ts', import.meta.url), {
  type: 'module',
});
let nextId = 1;
const pending = new Map<number, (s: Solution) => void>();
const solved = new Map<string, Solution>();
const keyOf = (stack: readonly number[], burnt: boolean) =>
  `${burnt ? 'b' : 'u'}${stack.join(',')}`;

solver.onmessage = (event: MessageEvent<Reply>) => {
  const reply = event.data;
  if (reply.type !== 'solved') return;
  pending.get(reply.id)?.(reply.solution);
  pending.delete(reply.id);
};

function solve(stack: readonly number[], burnt: boolean): Promise<Solution> {
  const key = keyOf(stack, burnt);
  const known = solved.get(key);
  if (known) return Promise.resolve(known);
  const id = nextId++;
  return new Promise((resolve) => {
    pending.set(id, (solution) => {
      solved.set(key, solution);
      resolve(solution);
    });
    solver.postMessage({
      type: 'solve',
      id,
      stack: stack.slice(),
      burnt,
      budget: SOLVE_BUDGET,
    } satisfies Request);
  });
}

// ---------------------------------------------------------------------------------------------
// State

interface Game {
  n: number;
  burnt: boolean;
  seed: number | null;
  start: number[];
  current: number[];
  history: number[];
  best: Solution | null;
  revealed: boolean;
  /** Playing a shortest solution by itself. */
  autoplay: boolean;
  hint: number | null;
  showGaps: boolean;
  /** Waiting for the search, for a hint or for Show me. */
  searching: boolean;
}

let palette = readPalette();
const game: Game = {
  n: 10,
  burnt: false,
  seed: DEFAULT_SEED,
  start: [],
  current: [],
  history: [],
  best: null,
  revealed: false,
  autoplay: false,
  hint: null,
  showGaps: true,
  searching: false,
};
let censusN = 10;
let boundsN = 100;
let autoplayToken = 0;

const stageSizing = (width: number, n: number) => ({
  thick: Math.max(14, Math.min(32, Math.floor(400 / n), Math.floor(width / 13))),
  spread: width < 520 ? 0.6 : 0.56,
});
const stage = new StackCanvas($<HTMLCanvasElement>('stack-canvas'), palette, stageSizing);

const race = new Race($('race-grid'), palette, [
  {
    title: 'Simple method',
    subtitle: 'largest to the top, then down into place',
    colour: 'var(--lane-1)',
  },
  { title: 'Greedy', subtitle: 'close a gap whenever one flip can', colour: 'var(--lane-2)' },
  { title: 'Fewest flips', subtitle: 'search, shortest first', colour: 'var(--lane-3)' },
]);

const maxN = () => (game.burnt ? MAX_N_BURNT : MAX_N);

// ---------------------------------------------------------------------------------------------
// Loading stacks

function readQuery(): void {
  const q = new URLSearchParams(location.search);
  game.burnt = q.get('burnt') === '1';
  const listed = q
    .get('stack')
    ?.split(',')
    .map((v) => Number(v.trim()));
  if (listed && isStack(listed, game.burnt) && listed.length <= maxN()) {
    game.n = listed.length;
    game.seed = null;
    load(listed);
    return;
  }
  const n = Number(q.get('n'));
  if (Number.isInteger(n) && n >= MIN_N) game.n = Math.min(n, maxN());
  const seed = Number(q.get('seed'));
  game.seed = q.has('seed') && Number.isInteger(seed) && seed >= 0 ? seed : DEFAULT_SEED;
  load(shuffledStack(game.n, game.seed, game.burnt));
}

function load(stack: readonly number[]): void {
  stopAutoplay();
  game.start = stack.slice();
  game.current = stack.slice();
  game.n = stack.length;
  game.history = [];
  game.best = null;
  game.revealed = false;
  game.hint = null;
  stage.hint = null;
  stage.cursor = null;
  stage.set(game.current, game.burnt);
  document.body.classList.toggle('is-burnt', game.burnt);
  $('burnt').setAttribute('aria-pressed', String(game.burnt));
  $<HTMLInputElement>('seed').value = game.seed === null ? '' : String(game.seed);
  $('size').textContent = plural(game.n, 'pancake');
  update();

  const start = game.start.slice();
  const burnt = game.burnt;
  race.load(start, burnt, [
    { flips: simpleMethod(start, burnt), final: true },
    { flips: greedyMethod(start, burnt), final: true },
    { flips: greedyMethod(start, burnt), final: false },
  ]);
  solve(start, burnt).then((solution) => {
    if (keyOf(game.start, game.burnt) !== keyOf(start, burnt)) return;
    game.best = solution;
    race.update(2, solution.flips, true);
    update();
  });
}

function newStack(seed = Math.floor(Math.random() * 999999) + 1): void {
  game.seed = seed;
  load(shuffledStack(game.n, seed, game.burnt));
}

function setSize(n: number): void {
  const next = Math.max(game.burnt ? 1 : MIN_N, Math.min(maxN(), n));
  if (next === game.n) return;
  game.n = next;
  load(shuffledStack(next, game.seed ?? DEFAULT_SEED, game.burnt));
}

function setBurnt(burnt: boolean): void {
  game.burnt = burnt;
  game.n = Math.min(game.n, maxN());
  load(shuffledStack(game.n, game.seed ?? DEFAULT_SEED, burnt));
  censusN = Math.min(censusN, censusMax(burnt));
  if (burnt && censusN === censusMax(false)) censusN = censusMax(true);
  if (!burnt && censusN === censusMax(true)) censusN = censusMax(false);
  renderCensus();
  startAverages();
}

// ---------------------------------------------------------------------------------------------
// Playing

function doFlip(k: number, byHand = true): void {
  if (byHand) stopAutoplay();
  if (k < 1 || k > game.n || (!game.burnt && k === 1)) return;
  if (isSorted(game.current) && byHand) return;
  const from = game.current;
  const to = flip(from, k, game.burnt);
  game.history.push(k);
  game.current = to;
  game.hint = null;
  stage.hint = null;
  stage.push(from, k, to);
  update();
}

function undo(): void {
  stopAutoplay();
  const k = game.history.pop();
  if (k === undefined) return;
  const from = game.current;
  game.current = flip(from, k, game.burnt);
  game.hint = null;
  stage.hint = null;
  stage.push(from, k, game.current);
  update();
}

function restart(): void {
  stopAutoplay();
  game.current = game.start.slice();
  game.history = [];
  game.hint = null;
  stage.hint = null;
  stage.set(game.current, game.burnt);
  update();
}

async function hint(): Promise<void> {
  if (isSorted(game.current)) return;
  const at = keyOf(game.current, game.burnt);
  game.searching = true;
  update();
  const solution = await solve(game.current, game.burnt);
  game.searching = false;
  update();
  if (keyOf(game.current, game.burnt) !== at || solution.flips.length === 0) return;
  game.hint = solution.flips[0];
  stage.hint = game.hint;
  stage.draw();
  update();
}

function stopAutoplay(): void {
  if (!game.autoplay) return;
  game.autoplay = false;
  autoplayToken++;
  stage.onSettled = null;
  update();
}

async function showMe(): Promise<void> {
  if (game.autoplay) {
    stopAutoplay();
    return;
  }
  if (isSorted(game.current)) restart();
  const token = ++autoplayToken;
  game.autoplay = true;
  game.searching = true;
  update();
  const solution = await solve(game.current, game.burnt);
  game.searching = false;
  if (token !== autoplayToken) return;
  const flips = solution.flips.slice();
  const next = () => {
    if (token !== autoplayToken) return;
    const k = flips.shift();
    if (k === undefined) {
      game.autoplay = false;
      stage.onSettled = null;
      update();
      return;
    }
    doFlip(k, false);
    if (stage.busy) return;
    // Without animation (reduced motion) the flips still go one per beat.
    window.setTimeout(next, 350);
  };
  stage.onSettled = () => window.setTimeout(next, 220);
  next();
}

// ---------------------------------------------------------------------------------------------
// Readouts

function sizeName(value: number): string {
  return game.burnt && value < 0 ? `${-value} (burnt side up)` : String(Math.abs(value));
}

function update(): void {
  const flips = game.history.length;
  const remaining = gaps(game.current, game.burnt);
  const sorted = isSorted(game.current);
  const simple = simpleMethod(game.start, game.burnt).length;
  const startGaps = gaps(game.start, game.burnt);
  const best = game.best;
  const bestCount = best ? best.flips.length : null;
  const showBest = game.revealed || (sorted && flips > 0);

  $('flips').textContent = String(flips);
  const marks: string[] = [];
  for (let i = 0; i < flips; i += 5) {
    const strokes = [];
    for (let j = i; j < Math.min(flips, i + 5); j++) {
      const over = bestCount !== null && best?.optimal && j >= bestCount;
      strokes.push(`<i${over ? ' class="is-over"' : ''}></i>`);
    }
    marks.push(`<span>${strokes.join('')}</span>`);
  }
  $('marks').innerHTML = marks.join('');

  $('to-go').innerHTML = sorted ? '0 <small>sorted</small>' : `${remaining} <small>or more</small>`;

  const bestEl = $('best');
  const reveal = $<HTMLButtonElement>('reveal');
  if (!best) {
    bestEl.innerHTML = showBest ? '<small>searching…</small>' : '?';
  } else if (!showBest) {
    bestEl.textContent = '?';
  } else if (best.optimal) {
    bestEl.textContent = String(bestCount);
  } else {
    bestEl.innerHTML = `≤ ${bestCount} <small>at least ${best.lowerBound}</small>`;
  }
  reveal.hidden = showBest;

  const simpleEl = $('simple');
  simpleEl.textContent = String(simple);
  simpleEl.classList.toggle('is-beaten', sorted && flips > 0 && flips < simple);

  // The verdict.
  const line = $('verdict-line');
  const detail = $('verdict-detail');
  const burntNote = game.burnt ? ' Every burnt side has to end up facing down.' : '';
  if (sorted && flips === 0) {
    line.textContent = 'This stack is already sorted.';
    detail.textContent = 'Press N for a new one.';
  } else if (sorted) {
    if (best && best.optimal && flips <= best.flips.length) {
      line.innerHTML = `Sorted in ${plural(flips, 'flip')}: <span class="is-best">as few as possible.</span>`;
    } else if (best && best.optimal) {
      line.textContent = `Sorted in ${plural(flips, 'flip')}. It can be done in ${best.flips.length}.`;
    } else {
      line.textContent = `Sorted in ${plural(flips, 'flip')}.`;
    }
    detail.textContent =
      `The simple method takes ${simple} for this stack, and its ${plural(startGaps, 'gap')} ` +
      `promised at least ${startGaps}. Undo to try again, or press N for a new stack.`;
  } else if (flips === 0 && game.searching) {
    line.textContent = 'Slide the spatula under a pancake to turn over everything above it.';
    detail.textContent = 'Looking for a shortest solution…';
  } else if (flips === 0 && game.hint) {
    line.textContent = 'Slide the spatula under a pancake to turn over everything above it.';
    detail.textContent = hintText(game.hint);
  } else if (flips === 0) {
    line.textContent = 'Slide the spatula under a pancake to turn over everything above it.';
    detail.textContent =
      `This stack has ${plural(remaining, 'gap')}, so it needs at least ${remaining} ` +
      `flip${remaining === 1 ? '' : 's'}; the simple method would take ${simple}.${burntNote}`;
  } else {
    line.textContent = `${plural(flips, 'flip')} so far, at least ${remaining} to go.`;
    if (game.searching) {
      detail.textContent = 'Looking for a shortest solution from here…';
    } else if (game.hint) {
      detail.textContent = hintText(game.hint);
    } else {
      detail.textContent =
        `A flip closes at most one gap, so ${flips + remaining} is the fewest this stack can ` +
        `still be finished in.${burntNote}`;
    }
  }

  $('show-me').textContent = game.autoplay ? 'Stop' : 'Show me';
  $<HTMLButtonElement>('undo').disabled = game.history.length === 0;
  $<HTMLButtonElement>('hint').disabled = sorted;
  $<HTMLButtonElement>('fewer').disabled = game.n <= (game.burnt ? 1 : MIN_N);
  $<HTMLButtonElement>('more').disabled = game.n >= maxN();
  $('gaps').setAttribute('aria-pressed', String(game.showGaps));
  stage.showGaps = game.showGaps;

  const order = game.current.map(sizeName).join(', ');
  $('stack-text').textContent = `From the top: ${order}.`;
  $('stack-canvas').setAttribute(
    'aria-label',
    `Stack of ${game.n} pancakes, from the top: ${order}`,
  );
  $('stack-canvas').classList.toggle('is-busy', game.autoplay);
  raceStatus();
}

function hintText(k: number): string {
  return (
    `Hint: put the spatula under pancake ${sizeName(game.current[k - 1])}, the ` +
    `${ordinal(k)} from the top, and flip ${k}.`
  );
}

function ordinal(k: number): string {
  const s = k % 100 >= 11 && k % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][k % 10] ?? 'th');
  return `${k}${s}`;
}

// ---------------------------------------------------------------------------------------------
// The race and the averages

function raceStatus(): void {
  const totals = race.totals();
  $('race-play').textContent = race.playing ? 'Pause' : race.finished ? 'Race again' : 'Race';
  $('race-status').textContent = race.finished
    ? `Done: ${totals[0]}, ${totals[1]} and ${totals[2]} flips.`
    : `On your stack of ${game.n}: the three need ${totals[0]}, ${totals[1]} and ${
        game.best ? totals[2] : '…'
      } flips.`;
}
race.onChange = raceStatus;

const averager = new Worker(new URL('./worker/solve.worker.ts', import.meta.url), {
  type: 'module',
});
let averagesId = 0;
let averageRows: AverageRow[] = [];

function startAverages(): void {
  const burnt = game.burnt;
  const sizes = burnt
    ? Array.from({ length: 11 }, (_, i) => i + 2)
    : Array.from({ length: 17 }, (_, i) => i + 3);
  averagesId++;
  averageRows = sizes.map((n) => ({
    n,
    count: 0,
    simple: 0,
    greedy: 0,
    best: 0,
    gaps: 0,
    unresolved: 0,
  }));
  averager.postMessage({ type: 'stop' } satisfies Request);
  averager.postMessage({
    type: 'averages',
    id: averagesId,
    burnt,
    sizes,
    rounds: [20, 100, 400, 1000],
  } satisfies Request);
  renderAverages();
}

averager.onmessage = (event: MessageEvent<Reply>) => {
  const reply = event.data;
  if (reply.type !== 'averages' || reply.id !== averagesId) return;
  averageRows = reply.rows;
  scheduleAverages();
};

let averagesFrame = 0;
function scheduleAverages(): void {
  if (averagesFrame) return;
  averagesFrame = requestAnimationFrame(() => {
    averagesFrame = 0;
    renderAverages();
  });
}

function renderAverages(): void {
  drawAverages($<HTMLCanvasElement>('averages-canvas'), palette, averageRows, game.burnt);
  $('averages-caption').textContent = averagesCaption(averageRows);
  $('averages-note').textContent = averagesNote(averageRows, game.burnt);
}

// ---------------------------------------------------------------------------------------------
// The census and the bounds

function renderCensus(): void {
  const c = censusFor(censusN, game.burnt);
  $('census-size').textContent = plural(c.n, 'pancake');
  $<HTMLButtonElement>('census-fewer').disabled = censusN <= 1;
  $<HTMLButtonElement>('census-more').disabled = censusN >= censusMax(game.burnt);
  $('census-mode').textContent = game.burnt
    ? `Burnt pancakes, up to ${censusMax(true)}. The Burnt pancakes button above switches back.`
    : `Up to ${censusMax(false)} pancakes; the Burnt pancakes button above switches to the burnt version.`;
  $('census-readout').innerHTML = readoutHtml(c);
  $('census-caption').textContent = censusCaption(c);
  $('census-canvas').setAttribute('aria-label', censusCaption(c));
  drawCensus($<HTMLCanvasElement>('census-canvas'), palette, c);
  $('census-note').textContent = censusNote(c);

  const max = c.counts.length - 1;
  const one = c.hardest.length === 1;
  const underline = c.burnt ? ' Underlined numbers lie burnt side up.' : '';
  $('hardest-title').textContent =
    c.n === 1
      ? ''
      : one
        ? `The hardest stack of ${c.n}, the only one that needs ${plural(max, 'flip')}.${underline} Try it:`
        : `Some of the hardest stacks of ${c.n}, ${max} flips each.${underline} Try one:`;
  const list = $('hardest-list');
  list.innerHTML = '';
  if (c.n === 1) return;
  for (const stack of c.hardest) {
    const li = document.createElement('li');
    const code = document.createElement('code');
    code.textContent = stack.map((v) => (v < 0 ? `${-v}̲` : String(v))).join(' ');
    code.setAttribute('aria-label', `From the top: ${stack.map(sizeName).join(', ')}`);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Flip this one';
    button.addEventListener('click', () => {
      game.seed = null;
      load(stack);
      $('stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    li.append(code, button);
    list.append(li);
  }
}

function renderGrowth(): void {
  drawGrowth($<HTMLCanvasElement>('growth-canvas'), palette);
  $('growth-note').textContent = growthNote();
}

function renderBounds(): void {
  $('bounds-n-value').textContent = String(boundsN);
  $('bounds-line').innerHTML = boundsLine(boundsN);
  drawBounds($<HTMLCanvasElement>('bounds-canvas'), palette, boundsN);
  const burntKnown = BURNT_PANCAKE_NUMBERS.length - 1;
  $('bounds-note').textContent =
    'Dots: the pancake numbers that are known. Lines: the simple method’s 2n − 3 and the ' +
    'published bounds (the upper ones are guarantees of an algorithm, the lower one comes ' +
    'from a family of stacks proved to need that many). The shaded band is what is still ' +
    `open. For burnt pancakes the worst cases are known up to ${burntKnown} and lie between ` +
    '3n/2 and 2n − 2.';
}

// ---------------------------------------------------------------------------------------------
// Wiring

function presets(name: string): void {
  if (name === 'ten') {
    if (game.burnt) game.burnt = false;
    game.n = 10;
    newStack();
  } else if (name === 'hardest') {
    game.burnt = false;
    const pool = CENSUS.unburnt[9].hardest;
    game.seed = null;
    load(pool[Math.floor(Math.random() * pool.length)]);
  } else if (name === 'burnt') {
    game.burnt = true;
    game.seed = null;
    load([-1, -2, -3, -4, -5, -6]);
  } else if (name === 'twenty') {
    game.burnt = false;
    game.n = 20;
    newStack();
  }
  document.body.classList.toggle('is-burnt', game.burnt);
  censusN = Math.min(censusN, censusMax(game.burnt));
  renderCensus();
  startAverages();
}

const canvas = $<HTMLCanvasElement>('stack-canvas');
const pointToFlip = (event: PointerEvent | MouseEvent): number | null => {
  const rect = canvas.getBoundingClientRect();
  const k = stage.hit(event.clientX - rect.left, event.clientY - rect.top);
  if (k === null || (!game.burnt && k === 1)) return null;
  return k;
};
canvas.addEventListener('pointermove', (event) => {
  const k = stage.busy || game.autoplay ? null : pointToFlip(event);
  if (k !== stage.cursor) {
    stage.cursor = k;
    stage.draw();
  }
});
canvas.addEventListener('pointerleave', () => {
  stage.cursor = null;
  stage.draw();
});
canvas.addEventListener('click', (event) => {
  const k = pointToFlip(event);
  if (k !== null) {
    doFlip(k);
    stage.cursor = null;
  }
});

$('new-stack').addEventListener('click', () => newStack());
$('undo').addEventListener('click', undo);
$('hint').addEventListener('click', () => void hint());
$('show-me').addEventListener('click', () => void showMe());
$('restart').addEventListener('click', restart);
$('fewer').addEventListener('click', () => setSize(game.n - 1));
$('more').addEventListener('click', () => setSize(game.n + 1));
$('burnt').addEventListener('click', () => setBurnt(!game.burnt));
$('gaps').addEventListener('click', () => {
  game.showGaps = !game.showGaps;
  update();
  stage.draw();
});
$('reveal').addEventListener('click', () => {
  game.revealed = true;
  update();
});
$<HTMLInputElement>('seed').addEventListener('change', (event) => {
  const value = Number((event.target as HTMLInputElement).value);
  if (Number.isInteger(value) && value >= 0) newStack(value);
});
document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((button) => {
  button.addEventListener('click', () => presets(button.dataset.preset!));
});
$('copy-link').addEventListener('click', async () => {
  const q = new URLSearchParams();
  if (game.seed === null) q.set('stack', game.start.join(','));
  else {
    q.set('n', String(game.n));
    q.set('seed', String(game.seed));
  }
  if (game.burnt) q.set('burnt', '1');
  const url = `${location.origin}${location.pathname}?${q}`;
  history.replaceState(null, '', `?${q}`);
  const button = $('copy-link');
  try {
    await navigator.clipboard.writeText(url);
    button.textContent = 'Link copied';
  } catch {
    button.textContent = 'Link is in the address bar';
  }
  window.setTimeout(() => (button.textContent = 'Copy link to this stack'), 1800);
});

$('race-play').addEventListener('click', () => race.toggle());
$('race-step').addEventListener('click', () => {
  race.pause();
  race.step();
});
$('race-reset').addEventListener('click', () => race.reset());

$('census-fewer').addEventListener('click', () => {
  censusN = Math.max(1, censusN - 1);
  renderCensus();
});
$('census-more').addEventListener('click', () => {
  censusN = Math.min(censusMax(game.burnt), censusN + 1);
  renderCensus();
});

$<HTMLInputElement>('bounds-n').addEventListener('input', (event) => {
  boundsN = Number((event.target as HTMLInputElement).value);
  renderBounds();
});

const dialog = $<HTMLDialogElement>('shortcuts');
$('shortcuts-open').addEventListener('click', () => dialog.showModal());

const toggleTheme = initTheme(() => {
  palette = readPalette();
  $('theme-label').textContent =
    document.documentElement.dataset.theme === 'dark' ? 'Light' : 'Dark';
  redrawAll();
});
$('theme-toggle').addEventListener('click', toggleTheme);

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target as HTMLElement;
  if (target.closest('input, select, textarea') || dialog.open) return;
  const key = event.key;
  if (/^[0-9]$/.test(key)) {
    doFlip(key === '0' ? 10 : Number(key));
  } else if (key === 'ArrowUp' || key === 'ArrowDown') {
    event.preventDefault();
    const lowest = game.burnt ? 1 : 2;
    const at = stage.cursor ?? (key === 'ArrowDown' ? lowest - 1 : game.n + 1);
    stage.cursor = Math.max(lowest, Math.min(game.n, at + (key === 'ArrowDown' ? 1 : -1)));
    stage.draw();
  } else if (key === 'Enter' && stage.cursor && target === document.body) {
    doFlip(stage.cursor);
  } else if (key === 'u' || key === 'U' || key === 'Backspace') {
    undo();
  } else if (key === 'h' || key === 'H') {
    void hint();
  } else if (key === ' ') {
    if (target.closest('button')) return;
    event.preventDefault();
    void showMe();
  } else if (key === 'r' || key === 'R') {
    restart();
  } else if (key === 'n' || key === 'N') {
    newStack();
  } else if (key === '[') {
    setSize(game.n - 1);
  } else if (key === ']') {
    setSize(game.n + 1);
  } else if (key === 'b' || key === 'B') {
    setBurnt(!game.burnt);
  } else if (key === 'g' || key === 'G') {
    game.showGaps = !game.showGaps;
    update();
    stage.draw();
  } else if (key === 'p' || key === 'P') {
    race.toggle();
  } else if (key === 't' || key === 'T') {
    toggleTheme();
  } else if (key === '?') {
    dialog.showModal();
  } else {
    return;
  }
});

function redrawAll(): void {
  stage.setPalette(palette);
  race.setPalette(palette);
  renderAverages();
  renderCensus();
  renderGrowth();
  renderBounds();
}

let resizeFrame = 0;
new ResizeObserver(() => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => {
    stage.draw();
    race.redraw();
    renderAverages();
    renderCensus();
    renderGrowth();
    renderBounds();
  });
}).observe(document.querySelector('.layout')!);

// Expose a little for the capture script and the curious: the state, and where pancake k
// from the top is drawn on the canvas.
Object.assign(window, {
  pancakesorting: { game, int, yOf: (k: number) => bandY(stage.layout(), k - 1) },
});

readQuery();
censusN = censusMax(game.burnt);
renderCensus();
renderGrowth();
renderBounds();
startAverages();
document.fonts?.ready.then(redrawAll);
