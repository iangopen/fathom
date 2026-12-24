/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import axe from 'axe-core';
import App from '../App';
import { hasVisual, visualDescription } from '../components/VisualPanel';
import ColregsDrill, { CATEGORY_ORDER, getPool } from '../drills/colregs';
import { COLREGS_QUESTIONS } from '../drills/colregs/constants';
import { COMPETITIONS } from '../lib/competitions';
import { TILES } from '../lib/games';
import { citationOf } from '../lib/citation';
import { PICTURE_DRILLS, PictureDrill, PictureDrillId, asDrillAsks, pictureDrillById } from '../lib/pictureDrills';
import { readProgress } from '../lib/progress';
import { DEFAULT_PLAN } from '../lib/session';
import { CATEGORIES, cardMasteryPct, categoryBySource, poolFor } from '../lib/syllabus';

// Mastery is hidden for now (lib/features.ts); this file walks it.
vi.mock('../lib/features', () => ({ MASTERY_SHOWN: true }));

// A picture drill is a hand-written list of bank questions, run on the
// question screen.

const PREFS = 'nauticalmaster:charttable:prefs';
const LEDGER = 'nauticalmaster:charttable:progress';
const IDS = PICTURE_DRILLS.map((d) => d.id);
const listed = (id: PictureDrillId) => [...pictureDrillById(id)!.questionIds];
const question = (id: string) => COLREGS_QUESTIONS.find((q) => q.id === id)!;

const buttons = (name: string) => [...document.querySelectorAll('button')].filter((b) => b.textContent === name);
const click = (name: string) => {
  if (buttons(name).length !== 1) throw new Error(`${buttons(name).length} buttons are called ${name}`);
  fireEvent.click(buttons(name)[0]);
};
const open = (id: PictureDrillId, settings: object = {}, other: object = {}) => {
  localStorage.setItem(PREFS, JSON.stringify({ ...other, games: { [id]: settings } }));
  render(<App />);
  fireEvent.click(document.querySelectorAll('.ct-game')[TILES.findIndex((t) => t.id === id)]);
};
const main = () => document.querySelector('main')!;
const bests = () => [...document.querySelectorAll('.ct-bests')].map((b) => b.textContent!.split(': ')[1]);
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

// Every question as its drill asks it.
const drills: readonly PictureDrill[] = PICTURE_DRILLS;
const inDrill = drills.flatMap((d) =>
  d.questionIds.map((id) => ({ drill: d, words: visualDescription(id, false)!, ...asDrillAsks(d, question(id)) }))
);
const shownPrompt = () => document.querySelector('h2')!.textContent;
// The question on screen: the bank's prompt names it, and a drill's does with
// the description of the picture beside it.
const onScreen = () => {
  const words = document.querySelector('.ct-instrument p.sr-only')?.textContent;
  const found = [
    ...COLREGS_QUESTIONS.filter((q) => q.prompt === shownPrompt()),
    ...inDrill.filter((q) => q.prompt === shownPrompt() && q.words === words),
  ];
  expect(found, `${shownPrompt()} / ${words}`).toHaveLength(1);
  return found[0];
};
const asked = () => onScreen().id;
const shownOptions = () => [...document.querySelectorAll('.ct-option')].map((o) => o.children[1].textContent!);
const answer = (right: boolean) => {
  const { correctAnswer } = onScreen();
  const option = [...document.querySelectorAll('.ct-option')].find(
    (o) => (o.children[1].textContent === correctAnswer) === right
  )!;
  fireEvent.click(option);
};
const next = () =>
  fireEvent.click([...document.querySelectorAll('button')].find((b) => /^(Next question|See results)$/.test(b.textContent!))!);
// Answers until the run ends or `limit` questions have been asked.
const run = (limit = 100, right = true) => {
  const ids: string[] = [];
  while (document.querySelector('.ct-option') && ids.length < limit) {
    ids.push(asked());
    // The picture is there before the answer.
    expect(document.querySelector('.ct-instrument'), ids.at(-1)).toBeTruthy();
    answer(right);
    next();
  }
  return ids;
};

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('the lists', () => {
  it('hold only bank questions with a picture before the answer, each in one drill', () => {
    const all = PICTURE_DRILLS.flatMap((d) => [...d.questionIds]);
    for (const id of all) {
      expect(question(id), id).toBeDefined();
      expect(hasVisual(id, false), `${id} shows nothing before it is answered`).toBe(true);
    }
    expect(new Set(all).size).toBe(all.length);
    expect(Object.fromEntries(PICTURE_DRILLS.map((d) => [d.title, d.questionIds.length]))).toEqual({
      'Night lights': 13,
      'Day shapes': 12,
      'Sound signals': 13,
      'Buoys and marks': 12,
      'Signal flags': 15,
      'Distress signals': 9,
      'Parts of the boat': 12,
    });
  });

  it('leave out the questions whose picture is not what they ask about', () => {
    const all = PICTURE_DRILLS.flatMap((d): string[] => [...d.questionIds]);
    // A length or an exemption, a duration, and an interval.
    for (const id of ['ds-12', 'ds-13', 'ds-16', 'ss-07', 'ss-16', 'ss-08', 'dk-13']) {
      expect(question(id), id).toBeDefined();
      expect(all, id).not.toContain(id);
    }
  });

  it('have ids of their own, and one tile each', () => {
    const taken = [...CATEGORY_ORDER, ...CATEGORIES.map((c) => c.id)] as string[];
    for (const id of IDS) {
      expect(taken).not.toContain(id);
      expect(TILES.filter((t) => t.id === id && t.focus === id)).toHaveLength(1);
    }
  });

  it('are the pool, whatever competition is chosen', () => {
    for (const id of IDS) {
      for (const choice of ['all', ...COMPETITIONS.map((c) => c.id)] as const) {
        expect(poolFor(id, choice).map((q) => q.id), `${id} ${choice}`).toEqual(listed(id));
        expect(getPool(id, choice)).toBe(poolFor(id));
      }
    }
  });
});

// What a prompt may not say: the colours, shapes, counts and blasts a picture is
// made of. It covers every picture's words, not only those of the question's own.
const SEEN = new RegExp(
  '\\b(' +
    [
      'red|green|white|yellow|black|blue|orange|grey|purple|colou?rs?|colou?red',
      'balls?|cones?|diamonds?|cylinders?|spheres?|squares?|rectangles?|triangles?|circles?|discs?|cross|chequer\\w*',
      'round|tapered|swallow-tailed|flat|stripes?|bands?|halves|canopy|plume|stain|arms|flames|flags? above|sails?|crossbar',
      'no lights|one|two|three|four|five|six|seven|eight|nine|single|both|pair',
      'blasts?|short|prolonged|long|rapid|bell|strokes?|ringing|gong',
      'top|bottom|upper|lower|left|right|above|below|forward|aft|middle|bow|stern',
    ].join('|') +
    ')\\b',
  'gi'
);

describe("the drills' own prompts", () => {
  it('never say what the picture shows', () => {
    const said = inDrill.map((q) => [q.id, q.prompt.match(SEEN)] as const).filter(([, words]) => words);
    expect(Object.fromEntries(said)).toEqual({
      // "In sight of one another": two vessels, not a number of blasts.
      'ss-01': ['one'],
      'ss-02': ['one'],
      'ss-03': ['one'],
      // "One of these lights is flashing": a still picture cannot flash, and
      // she shows five.
      'nl-33': ['One'],
    });
    // The rule has something to bite on: every picture is described in these
    // words, and nearly every bank prompt uses them.
    for (const q of inDrill) expect(q.words.match(SEEN), q.id).toBeTruthy();
    expect(inDrill.filter((q) => question(q.id).prompt.match(SEEN)).length).toBeGreaterThan(70);
  });

  it('with the description, tell every question in a drill from the others', () => {
    for (const d of drills) {
      const seen = inDrill.filter((q) => q.drill === d).map((q) => `${q.prompt} ${q.words}`);
      expect(new Set(seen).size, d.id).toBe(d.questionIds.length);
    }
  });

  it('are written only for questions in the drill, and names for all of them', () => {
    for (const d of drills) {
      for (const id of Object.keys(d.prompts ?? {})) expect(d.questionIds, id).toContain(id);
      if (d.names) expect(Object.keys(d.names).sort()).toEqual([...d.questionIds].sort());
    }
  });

  it('change nothing else: the id, the explanation and the citation are the bank’s', () => {
    for (const q of inDrill) {
      const bank = question(q.id);
      expect([q.id, q.category, q.explanation, citationOf(q)]).toEqual([
        bank.id, bank.category, bank.explanation, citationOf(bank),
      ]);
      if (!q.drill.names) expect([q.options, q.correctAnswer]).toEqual([bank.options, bank.correctAnswer]);
    }
  });

  it('are asked in the drill, and nowhere else: the topic keeps the full wording and its own options', () => {
    for (const d of drills) {
      open(d.id as PictureDrillId, { questions: 'all' });
      click('Start practice');
      const prompts: Record<string, string | null> = {};
      while (document.querySelector('.ct-option')) {
        prompts[asked()] = shownPrompt();
        answer(true);
        next();
      }
      expect(prompts).toEqual(Object.fromEntries(d.questionIds.map((id) => [id, d.prompts?.[id] ?? d.prompt])));
      cleanup();
    }

    const left = new Set(inDrill.map((q) => q.id));
    for (const category of new Set(inDrill.map((q) => q.category))) {
      render(<ColregsDrill focus={category} start={{ mode: 'exam', plan: DEFAULT_PLAN }} />);
      while (document.querySelector('.ct-option')) {
        const bank = COLREGS_QUESTIONS.find((q) => q.prompt === shownPrompt())!;
        expect(bank, `${category}: ${shownPrompt()}`).toBeDefined();
        expect(shownOptions().sort(), bank.id).toEqual([...bank.options].sort());
        left.delete(bank.id);
        answer(true);
        next();
      }
      cleanup();
    }
    expect([...left]).toEqual([]);
  }, 30000);
});

describe('Distress signals asks for the name', () => {
  const names: Record<string, string> = pictureDrillById('pic-distress')!.names!;

  it('with the right name and three of the other eight, drawn again each time', () => {
    open('pic-distress', { questions: 'endless' });
    click('Start practice');
    const sets: Record<string, Set<string>> = {};
    for (let i = 0; i < 90; i++) {
      const id = asked();
      const options = shownOptions();
      expect(options).toContain(names[id]);
      expect(new Set(options).size).toBe(4);
      for (const o of options) expect(Object.values(names)).toContain(o);
      (sets[id] ??= new Set()).add([...options].sort().join());
      answer(true);
      next();
    }
    expect(Object.keys(sets)).toHaveLength(9);
    for (const set of Object.values(sets)) expect(set.size).toBeGreaterThan(1);
  });

  it.each([true, false])('answered right (%s): the same explanation and the same ledger record', (right) => {
    open('pic-distress', { questions: 'all' });
    click('Start practice');
    while (document.querySelector('.ct-option')) {
      const id = asked();
      answer(right);
      const said = document.querySelector('[data-answer-status]')!.textContent;
      expect(said).toBe(right ? 'Correct.' : `Incorrect. The answer is ${names[id]}.`);
      const shown = document.querySelector('.ct-explanation')!.textContent!;
      expect(shown.length).toBeGreaterThan(80);
      expect(question(id).explanation).toContain(shown);
      if (id === 'di-20') expect(shown).toContain('not in the list of distress signals');
      expect(readProgress().items[id]).toEqual({ answered: 1, correct: right ? 1 : 0 });
      next();
    }
    expect(Object.keys(readProgress().items).sort()).toEqual(listed('pic-distress').sort());
  });
});

describe('the exam', () => {
  it.each(IDS)('%s: every listed question once and nothing else, 15 seconds each', (id) => {
    // Every practice setting changed, and the competition that tests least.
    open(id, { questions: 'endless', clock: '20', weak: 'on' }, { competition: 'rendezvous' });
    expect(main().textContent).toContain(`All ${listed(id).length} pictures once, 15 seconds each.`);
    click('Start exam');
    expect(main().textContent).toContain(`Q 1 / ${listed(id).length}`);
    expect(main().textContent).toContain('15s');
    tick(14000);
    expect(document.querySelector('.ct-solid')).toBeNull();
    const ids = run();
    expect([...ids].sort()).toEqual(listed(id).sort());

    expect(document.querySelector('h1')!.textContent).toBe('Pass');
    expect(main().textContent).toContain(`${ids.length}/${ids.length}`);
    // One ledger record a question, under its own id.
    const { items } = readProgress();
    expect(items).toEqual(Object.fromEntries(ids.map((q) => [q, { answered: 1, correct: 1 }])));
    click('Back to the menu');
    expect(bests()).toEqual(['none yet', `${ids.length} of ${ids.length}`]);
  });

  it('runs out after 15 seconds, and waits for Next', () => {
    open('pic-flags');
    click('Start exam');
    tick(15100);
    expect([...document.querySelectorAll('[role="status"]')].map((r) => r.textContent).join('')).toBe('Time expired.');
    expect(buttons('Next question')).toHaveLength(1);
  });
});

describe('practice', () => {
  it.each(IDS)('%s: Questions sets how many', (id) => {
    const drill = listed(id);
    open(id, { questions: 'all' });
    click('Start practice');
    expect(run().sort()).toEqual([...drill].sort());
    cleanup();

    open(id, { questions: '10' }); // the default, and "All" where there are ten or fewer
    expect([...document.querySelectorAll('fieldset')[0].querySelectorAll('label')].map((l) => l.textContent)).toEqual(
      drill.length > 10 ? ['10', 'All', 'Endless'] : ['All', 'Endless']
    );
    click('Start practice');
    const ten = run();
    expect(ten).toHaveLength(Math.min(10, drill.length));
    expect(new Set(ten).size).toBe(ten.length);
    for (const q of ten) expect(drill).toContain(q);
  });

  it('Endless goes round the whole drill before anything repeats, and ends on Finish', () => {
    open('pic-distress', { questions: 'endless' });
    click('Start practice');
    const ids = run(45);
    for (let i = 0; i < 45; i += 9) expect(ids.slice(i, i + 9).sort()).toEqual(listed('pic-distress').sort());
    ids.slice(1).forEach((id, i) => expect(id).not.toBe(ids[i]));
    expect(buttons('Abandon')).toEqual([]);
    click('Finish');
    expect(main().textContent).toContain('45/45');
    click('Back to the menu');
    expect(bests()[0]).toBe('45');
  });

  it('Time per question is the clock, and none means none', () => {
    for (const [clock, seconds] of [['10', 10], ['20', 20]] as const) {
      open('pic-boat', { clock });
      click('Start practice');
      tick(seconds * 1000 - 500);
      expect(buttons('Next question'), clock).toEqual([]);
      tick(600);
      expect(buttons('Next question'), clock).toHaveLength(1);
      expect(document.querySelector('.ct-explanation')).toBeTruthy();
      cleanup();
    }
    open('pic-boat');
    click('Start practice');
    tick(3600000);
    expect(buttons('Next question')).toEqual([]);
  });

  it('Focus on weak ones asks them first, weakest first, and still fills the run', () => {
    const items = {
      'nl-30': { answered: 4, correct: 1 },
      'nl-22': { answered: 4, correct: 0 },
      'nl-25': { answered: 4, correct: 4 },
      'nl-01': { answered: 4, correct: 0 }, // weak, but not in the drill
    };
    const ledger = JSON.stringify({ version: 2, cats: {}, items, days: [] });
    for (const [questions, length] of [['10', 10], ['all', 13], ['endless', 13]] as const) {
      localStorage.setItem(LEDGER, ledger);
      open('pic-lights', { questions, weak: 'on' });
      click('Start practice');
      const ids = run(length);
      expect(ids.slice(0, 2), questions).toEqual(['nl-22', 'nl-30']);
      expect(new Set(ids).size, questions).toBe(length);
      cleanup();
    }
  });

  it('keeps one best per combination; Abandon keeps none', () => {
    open('pic-marks');
    click('Start practice');
    run(3);
    click('Abandon');
    expect(bests()).toEqual(['none yet', 'none yet']);
    click('Start practice');
    run();
    click('Back to the menu');
    expect(bests()).toEqual(['10 of 10', 'none yet']);
    fireEvent.click([...document.querySelectorAll('label')].find((l) => l.textContent === '20s')!.querySelector('input')!);
    expect(bests()[0]).toBe('none yet');
    expect(Object.keys(localStorage).filter((k) => k.includes(':best:'))).toEqual([
      'nauticalmaster:best:colregs:pic-marks:practice:10:none:off',
    ]);
  });
});

describe('the ledger', () => {
  it("an answer in a drill is on the topic's Mastery card, from the same record", () => {
    open('pic-shapes', { questions: 'all' });
    click('Start practice');
    const ids = run(12);
    const p = readProgress();
    expect(Object.keys(p.items).sort()).toEqual([...ids].sort());
    // Six are Day shapes' own and six are cross-listed from Vessel types.
    const shapes = categoryBySource('day-shapes')!;
    const types = categoryBySource('vessel-types')!;
    expect(cardMasteryPct(p, types)).toBe(100);
    expect([p.cats[shapes.id].answered, p.cats[types.id].answered]).toEqual([6, 6]);

    // And the card itself shows it.
    fireEvent.click(document.querySelector('.ct-topbar button[aria-label="Mastery"]')!);
    const card = (name: RegExp) =>
      fireEvent.click([...document.querySelectorAll('main .ct-card')].find((c) => name.test(c.textContent!))!);
    card(/^Rules of the road/);
    const bar = [...document.querySelectorAll('main .ct-card')]
      .find((c) => c.textContent!.startsWith(types.name))!
      .querySelector('.ct-bar, .ct-bar-thin')!;
    expect(bar.getAttribute('aria-label')).toContain('100');
  });

  it('a miss in a drill and a right answer on the topic add to one record', () => {
    open('pic-flags');
    click('Start practice');
    const id = asked();
    run(1, false);
    expect(readProgress().items[id]).toEqual({ answered: 1, correct: 0 });
    cleanup();

    render(<ColregsDrill focus="signal-flags" start={{ mode: 'exam', plan: DEFAULT_PLAN }} />);
    while (asked() !== id) {
      answer(true);
      next();
    }
    answer(true);
    expect(readProgress().items[id]).toEqual({ answered: 2, correct: 1 });
  });
});

describe('axe', () => {
  it.each(['pic-lights', 'pic-marks', 'pic-distress'] as const)('finds nothing on the %s menu, a question and its answer', async (id) => {
    vi.useRealTimers();
    open(id, { clock: 'none', weak: 'on' });
    const violations = async () => (await axe.run(document.body)).violations.map((v) => v.id);
    expect(await violations()).toEqual([]);
    click('Start practice');
    expect(await violations()).toEqual([]);
    answer(true);
    expect(await violations()).toEqual([]);
  }, 30000);
});
