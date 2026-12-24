// npm run check:layout - no screen scrolls sideways, and the masthead ends
// inside the page content, at every width and in both themes.
//
// Needs a browser, so it is not part of `npm test` or CI. It uses the installed
// Chrome, or Playwright's own Chromium (npx playwright install chromium).
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, preview } from 'vite';
import { chromium } from 'playwright';

const WIDTHS = [320, 375, 768, 1280];
const THEMES = ['dark', 'light'];
const AT_ONCE = 4;

const root = fileURLToPath(new URL('..', import.meta.url));

// Every kind of screen, through the app's own buttons. `check` is called on
// each one with its name. The Mastery page and its topic screens are hidden for
// now (src/lib/features.ts), so they are walked in a second copy of the app
// built with them on (`visitMastery`), and nowhere else.
const buttons = (page) => {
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
  return { click, button, pick, top, count, game };
};

async function visit(page, check) {
  const { click, button, pick, top, game } = buttons(page);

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

  // Flag hoists: each kind of practice, then one whole exam.
  const openBook = () => page.evaluate(() => (document.querySelector('.ct-book').open = true));
  for (const skill of ['Read', 'Hoist', 'Decode']) {
    const name = `Flag hoists, ${skill}`;
    await game('Flag hoists');
    await pick(skill);
    await check(`${name}, menu`);
    await button('Start practice');
    await check(`${name}, question`);
    await openBook();
    await check(`${name}, question, book open`);
    if (skill === 'Read') await page.locator('#hoist-code').fill('W');
    if (skill === 'Hoist') for (const n of [23, 1, 38, 40]) await click(`.ct-locker button:nth-child(${n})`);
    await check(`${name}, half done`);
    await click(skill === 'Decode' ? '.ct-option' : '.ct-semplay button[type="submit"]');
    await check(`${name}, answered`);
    await button('Finish');
    await check(`${name}, result`);
  }
  for (const chart of ['Shown', 'Hidden']) {
    const name = `Flag hoists, exam, chart ${chart.toLowerCase()}`;
    await game('Flag hoists');
    await pick(chart);
    await button('Start exam');
    for (let i = 1; i <= 4; i++) {
      await check(`${name}, message ${i}`);
      if (i % 2) {
        for (const n of [23, 1, 38]) await click(`.ct-locker button:nth-child(${n})`);
        await button('Hoist it');
        await check(`${name}, message ${i} flying`);
        await button('Lower the hoist');
      } else {
        await page.locator('#hoist-code').fill('WWW');
        await click('.ct-option');
        await button('Done with this message');
      }
    }
    await check(`${name}, result`);
  }

  // Every picture drill on the page, whatever they are: all but the five games.
  await click('header button');
  const pictures = await page.evaluate(() =>
    [...document.querySelectorAll('.ct-game')]
      .map((t) => t.querySelector('.ct-section-title').textContent)
      .filter((name) => !['Compass bearings', 'Relative bearings', 'Bells and time', 'Semaphore', 'Flag hoists'].includes(name))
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

  // Night lights again, answered 21 times: every vessel's name, options and list
  // of lights, and an exam result with all of them missed.
  await game('Night lights');
  await pick('Endless');
  await button('Start practice');
  for (let i = 0; i < 21; i++) {
    await click('.ct-option');
    await check(`Night lights, vessel ${i + 1}, answered`);
    await button('Next question');
  }
  await button('Finish');
  await button('Back to the menu');
  await button('Start exam');
  for (let i = 0; i < 21; i++) {
    await click('.ct-option');
    await click('.ct-lightsafter > .ct-solid');
  }
  await check('Night lights, exam result');

  await top('About');
  await check('About');
  await button('See the full photo credits');
  await check('Photo credits');
  await top('Settings');
  await check('Settings');

  // The quizzes, whatever they are: the builder is the last tile. One paper goes
  // through every question it has, and its result lists all of them.
  await click('header button');
  const quizzes = await page.locator('.ct-quiz').count();
  for (const competition of ['AMR', 'Rendezvous', 'All topics']) {
    await button(competition);
    await check(`welcome, ${competition}`);
    for (let i = 0; i < quizzes - 1; i++) {
      await page.evaluate((i) => document.querySelectorAll('.ct-quiz')[i].click(), i);
      await check(`quiz ${i + 1}, ${competition}`);
      await click('header button');
    }
  }
  for (let i = 0; i < quizzes; i++) {
    await click('header button');
    await page.evaluate((i) => document.querySelectorAll('.ct-quiz')[i].click(), i);
    const name = await page.locator('h1').textContent();
    if (i === quizzes - 1) {
      await check(name);
      await button('Tick every topic');
      await pick('40');
      await check(`${name}, every topic`);
    }
    await button('Start the paper');
    const seats = await page.locator('.ct-seat').count();
    for (let n = 0; n < seats; n++) {
      if (n % 3 === 0) await click('.ct-option');
      if (n % 4 === 0) await button('Flag');
      await check(`${name}, question ${n + 1}`);
      if (n < seats - 1) await button('Next');
    }
    await click('header button');
    await check(`${name}, leaving`);
    await button('Keep working');
    await button('Hand in');
    await check(`${name}, handing in`);
    await button('Hand it in');
    await check(`${name}, result`);
  }
}

// The syllabus, whatever is in it: each section, each card, a question of it
// and, on the question bank, an answer.
async function visitMastery(page, check) {
  const { click, button, top, count } = buttons(page);
  await check('welcome, with Mastery');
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

async function sweep(browser, url, walk, width, theme) {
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
    await walk(page, async (name) => {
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

// The same app with Mastery on, in a folder of its own outside the project.
const withMastery = await mkdtemp(join(tmpdir(), 'fathom-mastery-'));
const showMastery = {
  name: 'show-mastery',
  enforce: 'pre',
  transform(code, id) {
    if (!id.split('?')[0].endsWith('/src/lib/features.ts')) return null;
    return code.replace(/(MASTERY_SHOWN: boolean = )\w+/, '$1true');
  },
};
await Promise.all([
  build({ root, logLevel: 'warn' }),
  build({ root, logLevel: 'warn', plugins: [showMastery], build: { outDir: withMastery, emptyOutDir: true } }),
]);
const server = await preview({ root, logLevel: 'warn', preview: { port: 4399 } });
const second = await preview({ root, logLevel: 'warn', preview: { port: 4400 }, build: { outDir: withMastery } });
let browser;
let failed = false;
let total = 0;
try {
  browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
  const jobs = WIDTHS.flatMap((width) =>
    THEMES.flatMap((theme) => [
      { width, theme, part: '', walk: visit, on: server },
      { width, theme, part: ', Mastery', walk: visitMastery, on: second },
    ])
  );
  const worker = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { screens, problems } = await sweep(browser, job.on.resolvedUrls.local[0], job.walk, job.width, job.theme);
      total += screens;
      if (problems.length > 0) failed = true;
      console.log(`${job.width}px ${job.theme}${job.part}: ${screens} screens, ${problems.length} problems`);
      for (const p of problems.slice(0, 5)) console.log(`  ${p}`);
      if (problems.length > 5) console.log(`  and ${problems.length - 5} more`);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
} finally {
  await browser?.close();
  await Promise.all([server.close(), second.close()]);
  await rm(withMastery, { recursive: true, force: true });
}
console.log(`${total} screens checked: ${failed ? 'FAILED' : 'all fit'}`);
process.exitCode = failed ? 1 : 0;
