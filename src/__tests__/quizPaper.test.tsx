/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import axe from 'axe-core';
import App from '../App';
import { COLREGS_QUESTIONS } from '../drills/colregs/constants';
import { QUESTION_VISUAL_AFTER_ANSWER } from '../drills/colregs';
import { citationOf } from '../lib/citation';
import { Paper, questionOf } from '../lib/paper';
import { readProgress } from '../lib/progress';
import { QUIZZES } from '../lib/quizzes';

// The paper through the real app: what is on screen, what is stored, and when.

const PAPER = 'nauticalmaster:quiz:paper';
const LEDGER = 'nauticalmaster:charttable:progress';
const main = () => document.querySelector('main')!;
// By label or text: a role query works out every button's name, which on a paper
// with its strip is most of this file's running time.
const button = (name: string | RegExp) => {
  const found = [...main().querySelectorAll('button')].filter((b) => {
    const own = b.getAttribute('aria-label') ?? b.textContent!;
    return typeof name === 'string' ? own === name : name.test(own);
  });
  if (found.length !== 1) throw new Error(`${found.length} buttons match ${name} on "${h1()}"`);
  return found[0];
};
const click = (name: string | RegExp) => fireEvent.click(button(name));
const h1 = () => document.querySelector('h1')!.textContent;
const h2 = () => document.querySelector('main h2')!;
const said = () => document.querySelector('[data-answer-status]')!.textContent;
const stored = () => JSON.parse(sessionStorage.getItem(PAPER)!) as Paper;
const seat = (n: number) => button(new RegExp(`^Question ${n}, `));
const options = () => [...document.querySelectorAll<HTMLButtonElement>('.ct-option')];
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const reload = () => {
  cleanup();
  render(<App />);
};
const trailTo = (name: string) =>
  fireEvent.click(within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByRole('button', { name }));

// Answers the question on screen, rightly or not.
function answer(right: boolean) {
  const { questions, at } = stored();
  const { correctAnswer } = questionOf(questions[at]);
  fireEvent.click(options()[questions[at].options.findIndex((o) => (o === correctAnswer) === right)]);
}
function open(title: RegExp = /^Rules of the Road and Aids/, competition?: string) {
  render(<App />);
  if (competition) click(competition);
  click(title);
}
function begin(title?: RegExp, competition?: string) {
  open(title, competition);
  click('Start the paper');
}
function handIn() {
  click(/^Hand in/);
  click('Hand it in');
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  vi.setSystemTime(new Date('2026-12-23T10:00:00Z'));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('the front page', () => {
  it('has the quizzes with the switch above them, and the drills do not follow it', () => {
    render(<App />);
    const panel = screen.getByRole('heading', { name: 'Quizzes' }).parentElement!;
    const tiles = () => [...panel.querySelectorAll('.ct-quiz')].map((t) => t.textContent);
    expect(tiles().map((t, i) => t!.startsWith([...QUIZZES.map((q) => q.title), 'Build your own'][i]))).toEqual([true, true, true, true]);
    expect(within(panel).getAllByRole('button')[0].textContent).toBe('AMR');
    const drills = screen.getByRole('heading', { name: 'Drills' }).parentElement!;
    const before = drills.innerHTML;
    expect(tiles()[0]).toContain('25 questions · 30 minutes · 18 to pass');
    click('Rendezvous');
    expect(tiles()[0]).toContain('25 questions · 30 minutes · 19 to pass');
    expect(drills.innerHTML).toBe(before);
  });
});

describe('the start page says whose figures they are', () => {
  const notes = () => [...document.querySelectorAll('.ct-quiznote')].map((n) => n.textContent);
  const OURS = 'Our figure, not an event’s.';
  it.each([
    ['AMR', /^Rules of the Road and Aids/, ['T-17 has 25 questions.', OURS, 'T-17 asks for a 70% team average.']],
    ['Rendezvous', /^Rules of the Road and Aids/, ['T-13 has 25 questions.', 'T-13 gives 30 minutes.', 'T-13 asks a team of six for 112 of 150, which is 19 of 25 each.']],
    ['All topics', /^Rules of the Road and Aids/, [OURS, OURS, OURS]],
    ['AMR', /^Signals and distress/, [OURS, OURS, OURS]],
    ['Rendezvous', /^Seamanship and safety/, [OURS, OURS, OURS]],
  ])('%s, %s', (competition, title, expected) => {
    open(title, competition);
    expect(notes()).toEqual(expected);
  });

  it('names the topic the competition does not test', () => {
    open(/^Seamanship and safety/, 'Rendezvous');
    expect(main().textContent).toContain('Left out, because Rendezvous does not test it: Weather and sea state.');
    trailTo('Fathom');
    click('AMR');
    click(/^Seamanship and safety/);
    expect(main().textContent).not.toContain('Left out');
  });
});

describe('the paper', () => {
  it('has one question, a strip of all of them, and focus on the heading at every move', () => {
    begin();
    expect(document.activeElement).toBe(h2());
    expect(h2().textContent).toBe(`Question 1. ${questionOf(stored().questions[0]).prompt}`);
    expect(options()).toHaveLength(4);
    expect(document.querySelectorAll('.ct-seat')).toHaveLength(25);
    expect(button('Previous').disabled).toBe(true);

    answer(true);
    click('Flag');
    expect(seat(1).getAttribute('aria-label')).toBe('Question 1, answered, flagged');
    expect(seat(2).getAttribute('aria-label')).toBe('Question 2, not answered');
    expect(main().textContent).toContain('1 of 25 answered, 1 flagged');

    for (const [go, at] of [[() => click('Next'), 2], [() => fireEvent.click(seat(25)), 25], [() => click('Previous'), 24], [() => fireEvent.click(seat(24)), 24]] as const) {
      (document.activeElement as HTMLElement).blur();
      go();
      expect(h2().textContent).toContain(`Question ${at}. `);
      expect(document.activeElement).toBe(h2());
      expect(document.querySelectorAll('.ct-seat[aria-current="true"]')).toHaveLength(1);
      expect(seat(at).getAttribute('aria-current')).toBe('true');
    }
  });

  it('says nothing of right or wrong and records nothing before it is handed in', () => {
    begin();
    for (let i = 0; i < 25; i++) {
      answer(i % 2 === 0);
      expect(document.querySelectorAll('.is-correct, .is-wrong, .ct-feedbackbox, .ct-cite, .ct-explanation')).toHaveLength(0);
      expect(options().filter((o) => o.getAttribute('aria-pressed') === 'true')).toHaveLength(1);
      expect(options().some((o) => o.getAttribute('aria-disabled'))).toBe(false);
      expect(main().textContent).not.toMatch(/\b(correct|incorrect|right|wrong) answer\b/i);
      expect(said()).toBe('');
      if (i < 24) click('Next');
    }
    expect(localStorage.getItem(LEDGER)).toBeNull();
    click('Hand in');
    expect(localStorage.getItem(LEDGER)).toBeNull();
  });

  it('keeps back a drawing that gives its answer away, until the review', () => {
    // Every held-back question, put on a paper of its own by hand.
    begin();
    const [first] = stored().questions;
    for (const id of QUESTION_VISUAL_AFTER_ANSWER) {
      const q = COLREGS_QUESTIONS.find((c) => c.id === id)!;
      sessionStorage.setItem(PAPER, JSON.stringify({ ...stored(), handedInAt: null, questions: [{ ...first, id, options: q.options }] }));
      reload();
      expect(document.querySelector('.ct-instrument'), id).toBeNull();
      handIn();
      expect(document.querySelector('.ct-instrument'), id).toBeTruthy();
    }
  });

  it('asks once in the page before handing in, with the number unanswered', () => {
    begin();
    answer(true);
    click('Hand in, 24 unanswered');
    expect(h2().textContent).toBe('Hand in this paper?');
    expect(document.activeElement).toBe(h2());
    expect(main().textContent).toContain('24 of 25 have no answer');
    click('Keep working');
    expect(document.activeElement).toBe(h2());
    expect(h2().textContent).toContain('Question 1. ');
    click(/^Hand in/);
    fireEvent.click(seat(9)); // the strip still works, and is a way back
    expect(h2().textContent).toContain('Question 9. ');
    handIn();
    expect(h1()).toBe('Not yet');
    expect(document.activeElement).toBe(document.querySelector('h1'));
  });
});

describe('handing in', () => {
  it('writes the last answer to each question once, and no blank', () => {
    begin();
    answer(false);
    answer(true); // changed: right in the end
    click('Next');
    answer(true);
    answer(false); // changed: wrong in the end
    click('Next');
    click('Next'); // question 3 left blank
    answer(true);
    const ids = stored().questions.map((q) => q.id);
    tick(65000);
    // Twice in one go, as a double click does.
    click(/^Hand in/);
    const yes = button('Hand it in');
    act(() => {
      yes.click();
      yes.click();
    });
    const p = readProgress();
    expect(p.items).toEqual({
      [ids[0]]: { answered: 1, correct: 1 },
      [ids[1]]: { answered: 1, correct: 0 },
      [ids[3]]: { answered: 1, correct: 1 },
    });
    expect(Object.values(p.cats).reduce((n, c) => n + c.answered, 0)).toBe(3);
    expect(main().textContent).toContain('2 of 25');
    expect(main().textContent).toContain('1 min 5 s');
  });

  it('and once only under StrictMode, by the clock or by hand', () => {
    for (const byClock of [false, true]) {
      localStorage.clear();
      sessionStorage.clear();
      render(<React.StrictMode><App /></React.StrictMode>);
      click(/^Signals and distress/);
      click('Start the paper');
      answer(true);
      const { id } = stored().questions[0];
      if (byClock) tick(20 * 60000);
      else handIn();
      expect(readProgress().items).toEqual({ [id]: { answered: 1, correct: 1 } });
      cleanup();
    }
  });

  // Duplicating a tab copies its sessionStorage, paper and all; both tabs have
  // the one localStorage.
  it.each<[string, () => void]>([
    ['by hand', handIn],
    ['by the clock', () => tick(20 * 60000)],
  ])('records a paper handed in from two tabs once, %s', (_, finish) => {
    render(<App />);
    click(/^Signals and distress/);
    click('Start the paper');
    answer(true);
    const { id } = stored().questions[0];
    const copy = sessionStorage.getItem(PAPER)!;

    // The first tab hands it in.
    finish();
    const recorded = { [id]: { answered: 1, correct: 1 } };
    expect(readProgress().items).toEqual(recorded);
    const ledger = localStorage.getItem(LEDGER);

    // The second has the paper as it was, and answers more of it.
    cleanup();
    sessionStorage.setItem(PAPER, copy);
    render(<App />);
    if (stored().handedInAt === null) {
      click('Next');
      answer(true);
      finish();
    }
    expect(stored().handedInAt).not.toBeNull();
    expect(main().textContent).toContain('of 20');
    expect(localStorage.getItem(LEDGER)).toBe(ledger);

    // A result opened again, and a reset with it still open, add nothing.
    reload();
    expect(localStorage.getItem(LEDGER)).toBe(ledger);
    localStorage.removeItem(LEDGER);
    reload();
    expect(readProgress().items).toEqual({});

    // The next paper is another paper.
    cleanup();
    sessionStorage.clear();
    render(<App />);
    click(/^Signals and distress/);
    click('Start the paper');
    answer(true);
    handIn();
    expect(Object.keys(readProgress().items)).toHaveLength(1);
  });

  it('records on return a paper whose tab closed before it was written', () => {
    begin();
    answer(true);
    const paper = stored();
    cleanup();
    sessionStorage.setItem(PAPER, JSON.stringify({ ...paper, handedInAt: Date.now() }));
    render(<App />);
    expect(readProgress().items).toEqual({ [paper.questions[0].id]: { answered: 1, correct: 1 } });
  });

  it.each([[18, 'Not yet'], [19, 'Pass'], [20, 'Pass']])('Rendezvous rules, %i of 25: %s', (right, verdict) => {
    begin(undefined, 'Rendezvous');
    for (let i = 0; i < 25; i++) {
      answer(i < right);
      if (i < 24) click('Next');
    }
    handIn();
    expect(h1()).toBe(verdict);
    expect(main().textContent).toContain('19 of 25');
  });

  it('reviews every missed or blank question in full', () => {
    begin();
    for (let i = 0; i < 24; i++) {
      answer(i > 11);
      click('Next');
    }
    const { questions } = stored();
    handIn();
    const reviews = [...document.querySelectorAll('.ct-missed')];
    expect(reviews).toHaveLength(13);
    [...questions.slice(0, 12), questions[24]].forEach((q, i) => {
      const bank = questionOf(q);
      const text = reviews[i].textContent!;
      expect(text).toContain(bank.prompt);
      expect(reviews[i].querySelector('.is-wrong')!.textContent).toBe(q.answer ?? 'Left blank');
      expect(reviews[i].querySelector('.is-correct')!.textContent).toBe(bank.correctAnswer);
      expect(text).toContain(bank.explanation);
      expect(reviews[i].querySelector('.ct-cite')?.textContent ?? '').toBe(citationOf(bank));
    });
  });

  it('with nothing missed, says so and links to no drill', () => {
    begin(/^Signals and distress/);
    for (let i = 0; i < 20; i++) {
      answer(true);
      if (i < 19) click('Next');
    }
    handIn();
    expect(h1()).toBe('Pass');
    expect(screen.getByRole('heading', { name: 'Nothing missed' })).toBeTruthy();
    expect(document.querySelector('.ct-topicscores button')).toBeNull();
  });

  it('links a missed topic to its drill, whose trail leads back to the result', () => {
    begin(/^Signals and distress/);
    handIn();
    const links = [...document.querySelectorAll('.ct-topicscores button')].map((b) => b.textContent);
    expect(links).toEqual(['Drill signal flags', 'Drill distress signals']); // VHF has none
    const review = main().innerHTML;
    click('Drill signal flags');
    expect(h1()).toBe('Signal flags');
    expect(screen.getByRole('navigation').textContent).toBe('Fathom/Signals and distress/Signal flags');
    trailTo('Signals and distress');
    expect(main().innerHTML.replace(/_r_\w+_/g, '')).toBe(review.replace(/_r_\w+_/g, ''));
  });

  it('offers another paper, with other questions', () => {
    begin(/^Signals and distress/);
    const first = stored().questions.map((q) => q.id);
    handIn();
    click('Another paper');
    expect(stored().handedInAt).toBeNull();
    expect(stored().questions.filter((q) => first.includes(q.id))).toEqual([]);
    expect(document.activeElement).toBe(h2());
  });
});

describe('the clock', () => {
  it('warns once at five minutes and once at one, then hands the paper in and says so', () => {
    begin();
    answer(true);
    const { id } = stored().questions[0];
    const region = document.querySelector('[data-answer-status]')!;
    const heard: string[] = [];
    const watch = new MutationObserver(() => undefined);
    watch.observe(region, { childList: true, characterData: true, subtree: true });
    let last = said();
    for (let s = 0; s < 30 * 60 + 5; s++) {
      tick(1000);
      if (watch.takeRecords().length > 0 || said() !== last) heard.push(`${s + 1}: ${(last = said())}`);
    }
    expect(heard).toEqual(['1500: Five minutes left.', '1740: One minute left.', '1800: Time ran out. Your paper has been handed in.']);
    expect(document.querySelector('[data-answer-status]')).toBe(region);
    expect(h1()).toBe('Not yet');
    expect(main().textContent).toContain('Time ran out, so the paper was handed in as it stood.');
    expect(main().textContent).toContain('30 min 0 s');
    expect(readProgress().items).toEqual({ [id]: { answered: 1, correct: 1 } });
  }, 20000);

  it('hands in while the hand-in or the leave question is open', () => {
    for (const ask of [() => click(/^Hand in/), () => trailTo('Fathom')]) {
      sessionStorage.clear();
      begin();
      ask();
      tick(30 * 60000);
      expect(h1()).toBe('Not yet');
      // And the way out is then open, unasked.
      trailTo('Fathom');
      expect(h1()).toBe('Welcome to Fathom');
      cleanup();
    }
  });

  it('runs on through a reload in the middle, which loses nothing', () => {
    begin();
    answer(true);
    click('Flag');
    click('Next');
    answer(false);
    tick(10 * 60000);
    const before = stored();
    cleanup();
    vi.setSystemTime(Date.now() + 5 * 60000);
    render(<App />);
    expect(stored()).toEqual(before);
    expect(document.querySelector('.ct-clock')!.textContent).toBe('15:00');
    expect(h2().textContent).toContain('Question 2. ');
    expect(seat(1).getAttribute('aria-label')).toBe('Question 1, answered, flagged');
    expect(options().filter((o) => o.getAttribute('aria-pressed') === 'true')).toHaveLength(1);
    expect(localStorage.getItem(LEDGER)).toBeNull();
    handIn();
    const written = localStorage.getItem(LEDGER);
    reload(); // the result is still there, and is not written again
    expect(h1()).toBe('Not yet');
    expect(localStorage.getItem(LEDGER)).toBe(written);
  });

  it('is handed in on return if it ran out while the page was closed', () => {
    begin();
    answer(true);
    cleanup();
    vi.setSystemTime(Date.now() + 3 * 3600000);
    render(<App />);
    expect(h1()).toBe('Not yet');
    expect(said()).toBe('Time ran out. Your paper has been handed in.');
    expect(main().textContent).toContain('30 min 0 s');
    expect(Object.keys(readProgress().items)).toHaveLength(1);
  });
});

describe('leaving early', () => {
  it.each<[string, () => void, string]>([
    ['the trail', () => trailTo('Fathom'), 'Welcome to Fathom'],
    ['the wordmark', () => fireEvent.click(screen.getByTitle('Go to the welcome page')), 'Welcome to Fathom'],
    ['About', () => fireEvent.click(screen.getByRole('button', { name: 'About Fathom' })), 'About Fathom'],
    ['Settings', () => fireEvent.click(screen.getByRole('button', { name: 'Settings' })), 'Settings'],
    ['its own link', () => click('Leave the paper'), 'Welcome to Fathom'],
  ])('by %s asks first, and records nothing', (_, go, where) => {
    begin();
    answer(true);
    go();
    expect(h2().textContent).toBe('Leave this paper?');
    expect(document.activeElement).toBe(h2());
    click('Keep working');
    expect(h2().textContent).toContain('Question 1. ');
    expect(options().filter((o) => o.getAttribute('aria-pressed') === 'true')).toHaveLength(1);
    go();
    click('Leave the paper');
    expect(h1()).toBe(where);
    expect(localStorage.getItem(LEDGER)).toBeNull();
    expect(sessionStorage.getItem(PAPER)).toBeNull();
    // It was not handed in, so it is not the last paper either.
    expect(localStorage.getItem('nauticalmaster:quiz:last:rules')).toBeNull();
  });
});

describe('build your own', () => {
  const radios = (legend: string) =>
    [...[...document.querySelectorAll('fieldset')].find((f) => f.querySelector('legend')!.textContent === legend)!.querySelectorAll('label')].map((l) => l.textContent);

  it('needs a topic, and makes a paper of exactly what was set', () => {
    open(/^Build your own/);
    click('Start the paper');
    expect(sessionStorage.getItem(PAPER)).toBeNull();
    expect(main().textContent).toContain('Tick at least one topic first.');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Tides and currents' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Fire safety' }));
    fireEvent.click(screen.getByRole('radio', { name: '10' }));
    fireEvent.click(screen.getByRole('radio', { name: 'No limit' }));
    expect(main().textContent).toContain('7 of 10 to pass.');
    click('Start the paper');
    expect(stored().questions).toHaveLength(10);
    expect(new Set(stored().questions.map((q) => q.topic))).toEqual(new Set(['tides', 'fire']));
    expect(stored().minutes).toBeNull();
    expect(main().textContent).toContain('No time limit');
    tick(5 * 3600000);
    expect(stored().handedInAt).toBeNull();
  });

  it('does not offer fewer questions than topics, or a topic that is not tested', () => {
    open(/^Build your own/, 'Rendezvous');
    expect(screen.getAllByRole('checkbox')).toHaveLength(15);
    expect(radios('Questions')).toEqual(['10', '20', '40']);
    click('Tick every topic');
    expect(radios('Questions')).toEqual(['20', '40']);
    click('Start the paper');
    expect(new Set(stored().questions.map((q) => q.topic)).size).toBe(15);
  });

  it('says when the topics have fewer questions than were asked for', () => {
    open(/^Build your own/);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Vessel types' }));
    expect(main().textContent).toContain('These topics have only 6 questions, so the paper has 6.');
    click('Start the paper');
    expect(document.querySelectorAll('.ct-seat')).toHaveLength(6);
  });
});

describe('axe and the landmarks', () => {
  it('find nothing on any screen of a quiz', async () => {
    vi.useRealTimers();
    // As index.html has them.
    document.documentElement.lang = 'en';
    document.title = 'Fathom';
    const check = async (where: string) => {
      expect(document.querySelectorAll('main'), where).toHaveLength(1);
      expect(document.querySelectorAll('h1'), where).toHaveLength(1);
      expect(document.querySelectorAll('[data-answer-status]').length, where).toBeLessThanOrEqual(1);
      const { violations } = await axe.run(document, { rules: { 'color-contrast': { enabled: false } } });
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join()}`), where).toEqual([]);
    };
    render(<App />);
    await check('front page');
    click(/^Build your own/);
    await check('builder');
    trailTo('Fathom');
    click(/^Rules of the Road and Aids/);
    await check('start');
    click('Start the paper');
    answer(true);
    click('Flag');
    await check('paper');
    trailTo('Fathom');
    await check('leaving');
    click('Keep working');
    click(/^Hand in/);
    await check('handing in');
    // The result of a short paper: axe takes twenty seconds over 25 reviews
    // here. The browser check in CLAUDE.md does a whole one.
    trailTo('Fathom');
    click('Leave the paper');
    click(/^Build your own/);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Vessel types' }));
    click('Start the paper');
    handIn();
    await check('result');
  }, 60000);
});
