// npm run check:layout - no screen scrolls sideways, and the masthead ends
// inside the page content, at every width and in both themes.
//
// Needs a browser, so it is not part of `npm test` or CI. It uses the installed
// Chrome, or Playwright's own Chromium (npx playwright install chromium).
import { fileURLToPath } from 'node:url';
import { build, preview } from 'vite';
import { chromium } from 'playwright';

const WIDTHS = [320, 375, 768, 1280];
const THEMES = ['dark', 'light'];
const AT_ONCE = 4;

const root = fileURLToPath(new URL('..', import.meta.url));

// Every kind of screen, through the app's own buttons. `check` is called on
// each one with its name.
async function visit(page, check) {
  // Clicks inside the page: nothing here is about hit testing, and it is many
  // times faster. `where` is a selector, `text` what the element contains.
  const click = async (where, text = '') => {
    await page.evaluate(
      ([where, text]) => {
        const found = [...document.querySelectorAll(where)].find((e) => e.textContent.includes(text));
        if (!found) throw new Error(`Nothing matches ${where} "${text}" on "${document.querySelector('h1')?.textContent}"`);
        found.click();
      },
      [where, text]
    );
    // Two frames: React has committed and the browser has laid it out.
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  };
  const button = (text) => click('main button', text);
  const pick = (text) => click('main .ct-pick', text);
  const top = (text) => click('.ct-topbar button', text);
  const count = () => page.locator('main .ct-card').count();
  const game = async (name) => {
    await click('header button');
    await click('.ct-game', name);
  };

  await check('welcome');

  for (const name of ['Compass bearings', 'Relative bearings']) {
    await game(name);
    await check(`${name}, menu`);
    await button('Start practice');
    await check(`${name}, question`);
    await click('main button[aria-label^="Point 3 "]');
    await check(`${name}, answered`);
    await button('Abandon');
    // Every setting changed: the longest menu, with its Reset link.
    for (const choice of ['No limit', '16', 'Turned']) await pick(choice);
    await check(`${name}, menu, all changed`);
    await button('Start practice');
    await check(`${name}, no limit`);
    await button('Finish');
    await check(`${name}, result`);
    await button('Back to the rose');
    await button('Start exam');
    await check(`${name}, exam`);
  }

  await game('Bells and time');
  await check('Bells, menu');
  for (const round of ['Bells to time', 'Time to bells', '24-hour clock']) {
    await pick(round);
    await button('Start practice');
    if (round === 'Time to bells') for (let i = 0; i < 8; i++) await button('Strike the bell');
    await check(`Bells, ${round}`);
    await button('Finish');
    await check('Bells, result');
    await button('Back to the menu');
  }
  await pick('2 min');
  await check('Bells, menu, all changed');
  await button('Start exam');
  await check('Bells, exam');

  await game('Semaphore');
  for (const chart of ['with the chart', 'without the chart']) {
    if (chart !== 'with the chart') for (const choice of ['Receive', 'Hidden', 'Short words', '60']) await pick(choice);
    for (const way of ['Receive', 'Send']) {
      const name = `Semaphore ${way}, ${chart}`;
      await pick(way);
      await check(`${name}, menu`);
      await button('Start practice');
      await check(`${name}, question`);
      if (way === 'Receive') await page.locator('#semaphore-text').fill('W');
      // Short words are sent a letter at a time.
      while ((await page.locator('.ct-feedbackbox').count()) === 0) {
        await click('.ct-semplay button[type="submit"]');
      }
      await check(`${name}, answered`);
      await button('Finish');
      await button('Back to the menu');
      await button('Start exam');
      await check(`${name}, exam`);
      // The shortest way to a result: every signal wrong, or no word read.
      for (let i = 0; i < 40 && (await page.locator('.ct-semresult').count()) === 0; i++) {
        await button(way === 'Send' ? 'Make this signal' : 'Send C');
      }
      await check(`${name}, exam result`);
      await button('Back to the menu');
    }
  }

  // Every picture drill on the page, whatever they are: all but the four games.
  await click('header button');
  const pictures = await page.evaluate(() =>
    [...document.querySelectorAll('.ct-game')]
      .map((t) => t.querySelector('.ct-section-title').textContent)
      .filter((name) => !['Compass bearings', 'Relative bearings', 'Bells and time', 'Semaphore'].includes(name))
  );
  for (const name of pictures) {
    await game(name);
    await check(`${name}, menu`);
    await button('Start practice');
    await check(`${name}, question`);
    await click('.ct-option');
    await check(`${name}, answered`);
    await button('Abandon');
    for (const choice of ['Endless', '20s', 'On']) await pick(choice);
    await check(`${name}, menu, all changed`);
    await button('Start practice');
    await button('Finish');
    await check(`${name}, result`);
    await button('Back to the menu');
    await button('Start exam');
    await check(`${name}, exam`);
  }

  await top('About');
  await check('About');
  await button('See the full photo credits');
  await check('Photo credits');
  await top('Settings');
  await check('Settings');

  // The syllabus, whatever is in it: each section, each card, a question of it
  // and, on the question bank, an answer.
  await top('Mastery');
  await check('Mastery');
  const open = (i) => page.evaluate((i) => document.querySelectorAll('main .ct-card')[i].click(), i);
  for (let s = 0, sections = await count(); s < sections; s++) {
    await top('Mastery');
    await open(s);
    await check(`section ${s + 1}`);
    for (let c = 0, cards = await count(); c < cards; c++) {
      await top('Mastery');
      await open(s);
      await open(c);
      const name = await page.locator('h1').textContent();
      await check(name);
      await button('Practice');
      await check(`${name}, question`);
      if (await page.locator('.ct-option').count()) {
        await click('.ct-option');
        await check(`${name}, answered`);
      }
    }
  }
  for (const competition of ['AMR', 'Rendezvous']) {
    await top('Mastery');
    await button(competition);
    await check(`Mastery, ${competition}`);
  }
  await top('Mastery');
  await button('All rules of the road');
  await check('All rules of the road');
}

async function sweep(browser, url, width, theme) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const problems = [];
  let screens = 0;
  try {
    await context.addInitScript((theme) => {
      const key = 'nauticalmaster:charttable:prefs';
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ theme }));
    }, theme);
    const page = await context.newPage();
    await page.goto(url);
    await page.waitForSelector('h1');
    await page.evaluate(() => document.fonts.ready);
    await visit(page, async (name) => {
      screens += 1;
      const { scroll, masthead } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth - innerWidth,
        masthead:
          document.querySelector('.ct-topbar').getBoundingClientRect().right -
          document.querySelector('.ct-sheet').getBoundingClientRect().right,
      }));
      if (scroll > 0) problems.push(`${name}: scrolls sideways by ${scroll}px`);
      if (masthead > 0.5) problems.push(`${name}: masthead ${masthead.toFixed(1)}px past the content`);
    });
  } catch (error) {
    problems.push(`stopped after ${screens} screens: ${error.message.split('\n')[0]}`);
  } finally {
    await context.close();
  }
  return { screens, problems };
}

await build({ root, logLevel: 'warn' });
const server = await preview({ root, logLevel: 'warn', preview: { port: 4399 } });
let browser;
let failed = false;
let total = 0;
try {
  browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
  const jobs = WIDTHS.flatMap((width) => THEMES.map((theme) => ({ width, theme })));
  const worker = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { screens, problems } = await sweep(browser, server.resolvedUrls.local[0], job.width, job.theme);
      total += screens;
      if (problems.length > 0) failed = true;
      console.log(`${job.width}px ${job.theme}: ${screens} screens, ${problems.length} problems`);
      for (const p of problems.slice(0, 5)) console.log(`  ${p}`);
      if (problems.length > 5) console.log(`  and ${problems.length - 5} more`);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
} finally {
  await browser?.close();
  await server.close();
}
console.log(`${total} screens checked: ${failed ? 'FAILED' : 'all fit'}`);
process.exitCode = failed ? 1 : 0;
