/**
 * Records the README media from the production build.
 *
 *   npm run build && npm run capture
 *
 * Needs a Chromium-based browser and ffmpeg. The browser is taken from CHROME_PATH, then
 * /usr/bin/google-chrome, then whatever playwright-core can find by itself.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve(new URL('..', import.meta.url).pathname);
const media = resolve(root, 'docs/media');
const tmp = resolve(tmpdir(), 'pancakesorting', 'capture');
const port = 4452;
const origin = `http://localhost:${port}/`;
const ffmpeg =
  process.env.FFMPEG_PATH ??
  (existsSync('/usr/local/bin/ffmpeg') ? '/usr/local/bin/ffmpeg' : 'ffmpeg');

const titleOf = (html) => /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? '';

async function launch() {
  const attempts = [
    process.env.CHROME_PATH && { executablePath: process.env.CHROME_PATH },
    existsSync('/usr/bin/google-chrome') && { executablePath: '/usr/bin/google-chrome' },
    { channel: 'chrome' },
    {},
  ].filter(Boolean);
  let lastError;
  for (const options of attempts) {
    try {
      return await chromium.launch({ ...options, args: ['--no-sandbox'] });
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`No usable browser found. Set CHROME_PATH.\n${lastError}`);
}

async function portInUse() {
  try {
    await fetch(origin);
    return true;
  } catch {
    return false;
  }
}

function startPreview() {
  // Vite is run directly, not through npx, so that killing this child stops the server.
  return spawn(
    process.execPath,
    [
      resolve(root, 'node_modules/vite/bin/vite.js'),
      'preview',
      '--port',
      String(port),
      '--strictPort',
    ],
    { cwd: root, stdio: 'ignore' },
  );
}

async function waitForServer(expected) {
  for (let i = 0; i < 50; i++) {
    try {
      const response = await fetch(origin);
      if (response.ok) {
        // Some other project on this port would otherwise be recorded without complaint.
        const served = titleOf(await response.text());
        if (served !== expected) {
          throw new Error(
            `Port ${port} serves "${served}", not "${expected}". Free the port and try again.`,
          );
        }
        return;
      }
    } catch (error) {
      if (String(error.message).startsWith('Port')) throw error;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Preview server did not start');
}

function frameDir(name) {
  const dir = resolve(tmp, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** The smallest box around a few elements, measured once so every frame has the same size. */
async function clipAround(page, selectors, margin = 0) {
  const boxes = [];
  for (const selector of selectors) boxes.push(await page.locator(selector).boundingBox());
  const x = Math.min(...boxes.map((b) => b.x)) - margin;
  const y = Math.min(...boxes.map((b) => b.y)) - margin;
  const right = Math.max(...boxes.map((b) => b.x + b.width)) + margin;
  const bottom = Math.max(...boxes.map((b) => b.y + b.height)) + margin;
  return {
    x: Math.max(0, Math.floor(x)),
    y: Math.max(0, Math.floor(y)),
    width: Math.ceil(right - x),
    height: Math.ceil(bottom - y),
  };
}

function toGif(dir, output, { fps, width, colours = 64 }) {
  const filter =
    `fps=${fps},scale=${width}:-1:flags=lanczos,split[a][b];` +
    `[a]palettegen=max_colors=${colours}:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`;
  const result = spawnSync(
    ffmpeg,
    [
      '-y',
      '-framerate',
      String(fps),
      '-i',
      resolve(dir, '%04d.png'),
      '-vf',
      filter,
      '-loop',
      '0',
      output,
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  if (result.status !== 0) throw new Error(`ffmpeg failed:\n${result.stderr}`);
  return `${(statSync(output).size / 1e6).toFixed(2)} MB`;
}

function shooter(page, dir, clip) {
  let frame = 0;
  const shoot = async (times = 1) => {
    for (let i = 0; i < times; i++) {
      const path = resolve(dir, `${String(frame++).padStart(4, '0')}.png`);
      await page.screenshot({ path, clip });
    }
  };
  return { shoot, count: () => frame };
}

async function open(browser, options, query = '') {
  const context = await browser.newContext({ deviceScaleFactor: 1, ...options });
  const page = await context.newPage();
  await page.goto(origin + query);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  return { context, page };
}

const FIRST_FLIPS = [6, 5];

const verdict = (page) => page.locator('#verdict-line').textContent();

if (!existsSync(resolve(root, 'dist/index.html'))) {
  throw new Error('dist/ is missing. Run "npm run build" first.');
}
const expectedTitle = titleOf(readFileSync(resolve(root, 'dist/index.html'), 'utf8'));
if (await portInUse()) {
  await waitForServer(expectedTitle);
  throw new Error(`Port ${port} is already in use. Stop that server and try again.`);
}

const server = startPreview();
let browser;
try {
  await waitForServer(expectedTitle);
  browser = await launch();
  mkdirSync(media, { recursive: true });

  // Hero: the default stack. Two flips by hand with the spatula shown first, a hint, then
  // the page finishes it by itself along a shortest solution.
  {
    const { context, page } = await open(browser, {
      viewport: { width: 1100, height: 1100 },
      colorScheme: 'light',
    });
    await page.locator('.table').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(200);
    const clip = await clipAround(page, ['.table', '#verdict'], 4);
    const dir = frameDir('hero');
    const { shoot, count } = shooter(page, dir, clip);
    const canvas = page.locator('#stack-canvas');
    const box = await canvas.boundingBox();
    await shoot(10);
    const film = async (ms) => {
      const end = Date.now() + ms;
      while (Date.now() < end) await shoot();
    };
    // A flip by hand: point at pancake k from the top, wait, click.
    const byHand = async (k) => {
      const y = await page.evaluate((k) => window.pancakesorting.yOf(k), k);
      await page.mouse.move(box.x + box.width * 0.45, box.y + y);
      await shoot(6);
      await page.mouse.down();
      await page.mouse.up();
      await film(700);
      await page.mouse.move(box.x + 5, box.y + 5);
      await shoot(4);
    };
    // The first two flips of a shortest solution for stack no. 42.
    for (const k of FIRST_FLIPS) await byHand(k);
    await page.keyboard.press('h');
    await page.waitForTimeout(300);
    await shoot(10);
    await page.keyboard.press(' ');
    for (let i = 0; i < 400 && !(await verdict(page)).startsWith('Sorted'); i++) await shoot();
    await page.waitForTimeout(300);
    await shoot(24);
    const size = toGif(dir, resolve(media, 'hero.gif'), { fps: 12, width: 860, colours: 64 });
    console.log(`hero.gif: ${count()} frames, ${size}`);
    await context.close();
  }

  // The race on the default stack, dark.
  {
    const { context, page } = await open(browser, {
      viewport: { width: 1200, height: 1000 },
      colorScheme: 'dark',
    });
    await page.locator('#race').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(300);
    const clip = await clipAround(page, ['#race .panel-controls', '#race-grid'], 4);
    const dir = frameDir('race');
    const { shoot, count } = shooter(page, dir, clip);
    await shoot(8);
    await page.locator('#race-play').click();
    for (let i = 0; i < 600; i++) {
      await shoot();
      if ((await page.locator('#race-status').textContent()).startsWith('Done')) break;
    }
    await page.waitForTimeout(500);
    await shoot(24);
    const size = toGif(dir, resolve(media, 'race.gif'), { fps: 12, width: 900, colours: 64 });
    console.log(`race.gif: ${count()} frames, ${size}`);
    await context.close();
  }

  // Stills, with motion off.
  const still = async (colorScheme, query, selector, file, before) => {
    const { context, page } = await open(
      browser,
      { viewport: { width: 1360, height: 1000 }, colorScheme, reducedMotion: 'reduce' },
      query,
    );
    if (before) await before(page);
    await page.waitForTimeout(400);
    await page.locator(selector).screenshot({ path: resolve(media, file) });
    await context.close();
    console.log(file);
  };
  await still('light', '', '#census', 'census-light.png');
  await still('light', '', '#growth', 'growth-light.png');
  await still('dark', '', '#bounds', 'bounds-dark.png');
  await still('dark', '?stack=-3,1,-2,4,-6,5&burnt=1', '#stage', 'burnt-dark.png', async (page) => {
    await page.keyboard.press('2');
    await page.keyboard.press('h');
    await page.waitForTimeout(400);
  });

  // Social preview: the SVG is drawn inside the app's own page so that it gets the same fonts.
  {
    const { context, page } = await open(browser, { viewport: { width: 1280, height: 640 } });
    const svg = readFileSync(resolve(media, 'social-preview.svg'), 'utf8');
    await page.evaluate((markup) => {
      document.body.innerHTML = markup;
      document.body.style.margin = '0';
      document.body.style.overflow = 'hidden';
    }, svg);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.screenshot({ path: resolve(media, 'social-preview.png') });
    await page.screenshot({ path: resolve(root, 'public/social-preview.png') });
    await context.close();
    console.log('social-preview.png');
  }
} finally {
  await browser?.close();
  server.kill();
  rmSync(tmp, { recursive: true, force: true });
}
