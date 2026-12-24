/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import axe from 'axe-core';
import App from '../App';
import { GAMES, TILES } from '../lib/games';
import {
  DEFAULT_GAME_SETTINGS,
  GameId,
  isDefaultSettings,
  readGameSettings,
  settingsFor,
} from '../lib/gameSettings';
import { readPrefs } from '../lib/prefs';
import { COMPASS_POINTS } from '../drills/compass/constants';
import { ALPHABET, LETTERS, describePose } from '../drills/semaphore/table';

// Mastery is hidden for now (lib/features.ts); this file walks it.
vi.mock('../lib/features', () => ({ MASTERY_SHOWN: true }));

// The practice and exam pattern every game follows: practice is what the
// player set, the exam is fixed, and the best shown is the one those settings
// earned.

const PREFS = 'nauticalmaster:charttable:prefs';
const IDS = GAMES.map((g) => g.id as GameId);
// The picture drills follow the same pattern. What is only theirs is in
// pictureDrills.test.tsx.
const ALL = TILES.map((t) => t.id as GameId);

// By text, not getByRole: a role query computes a name for every element, and
// this file makes thousands of them. The names are checked once, below.
const buttons = (name: string | RegExp) =>
  [...document.querySelectorAll('button')].filter((b) => {
    const text = b.getAttribute('aria-label') ?? b.textContent!;
    return typeof name === 'string' ? text === name : name.test(text);
  });
const button = (name: string | RegExp) => {
  const found = buttons(name);
  if (found.length !== 1) throw new Error(`${found.length} buttons are called ${name}`);
  return found[0];
};
const click = (name: string | RegExp) => fireEvent.click(button(name));
const group = (legend: string) =>
  [...document.querySelectorAll('fieldset')].find((f) => f.querySelector('legend')!.textContent === legend);
const radio = (legend: string, name: string) =>
  [...group(legend)!.querySelectorAll('label')]
    .find((l) => l.textContent === name)!
    .querySelector('input') as HTMLInputElement;
const pick = (legend: string, name: string) => fireEvent.click(radio(legend, name));
const bests = () => [...document.querySelectorAll('.ct-bests')].map((b) => b.textContent!.split(': ')[1]);
const prompt = () => document.querySelector('h2')!;
const h1 = () => document.querySelector('h1')!.textContent!;
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

// Through the welcome page, as a player gets there.
function open(game: GameId) {
  render(<App />);
  fireEvent.click(document.querySelectorAll('.ct-game')[ALL.indexOf(game)]);
}
function topic(section: RegExp, card: RegExp) {
  render(<App />);
  click('Mastery');
  click(section);
  click(card);
}
const store = (games: object) => localStorage.setItem(PREFS, JSON.stringify({ games }));
const best = (key: string, score: number) => localStorage.setItem(`nauticalmaster:best:${key}`, String(score));

// The same draws every time, from the moment it is called.
function seed() {
  let n = 7;
  vi.spyOn(Math, 'random').mockImplementation(() => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  });
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({
    toFake: [
      'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval',
      'requestAnimationFrame', 'cancelAnimationFrame', 'performance',
    ],
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('the declarations', () => {
  it('cover every tile, and each default is one of its choices', () => {
    expect(Object.keys(DEFAULT_GAME_SETTINGS).sort()).toEqual([...ALL].sort());
    for (const id of ALL) {
      for (const s of settingsFor(id)) expect(s.choices.map((c) => c.id), `${id} ${s.id}`).toContain(s.initial);
    }
    for (const id of IDS) {
      expect(settingsFor(id).filter((s) => s.id === 'time'), id).toHaveLength(1);
    }
  });

  it('defaults are what practice was before it had settings', () => {
    expect(DEFAULT_GAME_SETTINGS).toMatchObject({
      compass: { time: '60', points: '32', rose: 'fixed' },
      relative: { time: '60', points: '32', rose: 'fixed' },
      bells: { round: 'toTime', time: 'none' },
      semaphore: { direction: 'receive', chart: 'chart', content: 'letters', pace: '20', time: 'none' },
      hoists: { skill: 'read', chart: 'chart', flags: 'both', time: 'none', weak: 'off' },
    });
  });
});

describe('what is stored', () => {
  it.each([null, 7, 'x', [], [1], { compass: 3 }, { compass: null, bells: [] }, { nothing: {} }])(
    'reads %j as the defaults',
    (games) => {
      expect(readGameSettings(games)).toEqual(DEFAULT_GAME_SETTINGS);
      localStorage.setItem(PREFS, JSON.stringify({ games }));
      expect(readPrefs().games).toEqual(DEFAULT_GAME_SETTINGS);
    }
  );

  it('drops a value that is not one of the choices, and keeps the ones that are', () => {
    localStorage.setItem(
      PREFS,
      `{"games":{"__proto__":{"time":"30"},"compass":{"__proto__":{"rose":"turned"},"time":"45","points":16,"rose":"turned","extra":"1"},
        "bells":{"round":"constructor","time":"30"},
        "semaphore":{"direction":{"id":"send"},"chart":false,"content":null,"pace":"1000000","time":"none "}}}`
    );
    expect(readPrefs().games).toEqual({
      ...DEFAULT_GAME_SETTINGS,
      compass: { time: '60', points: '32', rose: 'turned' },
      bells: { round: 'toTime', time: '30' },
    });
    // And the menu opens on them.
    open('semaphore');
    expect(radio('Direction', 'Receive').checked).toBe(true);
    expect(buttons(/^Reset/)).toEqual([]);
  });

  it('is announced: named groups of radios, each saying what it is set to', () => {
    open('compass');
    for (const [name, checked] of [['Time', '60s'], ['Points asked', '32'], ['Rose', 'Fixed']]) {
      const row = screen.getByRole('group', { name });
      expect(within(row).getByRole('radio', { checked: true })).toBe(
        within(row).getByRole('radio', { name: checked })
      );
      expect(document.getElementById(row.getAttribute('aria-describedby')!)!.textContent).toMatch(/\.$/);
    }
    pick('Time', '30s');
    expect(screen.getByRole('button', { name: 'Reset every setting to its default' })).toBeTruthy();
  });

  it.each(ALL)('%s: a choice is remembered, and Reset is there only while something differs', (id) => {
    for (const s of settingsFor(id)) {
      const other = s.choices.find((c) => c.id !== s.initial)!;
      const usual = s.choices.find((c) => c.id === s.initial)!;
      open(id);
      expect(buttons(/^Reset/)).toEqual([]);
      pick(s.label, other.label);
      expect(radio(s.label, other.label).checked).toBe(true);
      cleanup();

      open(id); // another visit
      expect(radio(s.label, other.label).checked, `${id} ${s.id}`).toBe(true);
      // The chosen one is marked by more than its colour.
      expect(document.querySelectorAll('.ct-picktick')).toHaveLength(document.querySelectorAll('main fieldset').length);
      expect(radio(s.label, other.label).parentElement!.querySelector('.ct-picktick')).toBeTruthy();
      button(/^Reset/).focus();
      click(/^Reset/);
      expect(radio(s.label, usual.label).checked).toBe(true);
      expect(isDefaultSettings(id, readPrefs().games[id])).toBe(true);
      expect(buttons(/^Reset/)).toEqual([]);
      expect(document.activeElement!.textContent).toBe('Practice');
      cleanup();
    }
  });
});

describe('every setting changes the run it describes', () => {
  const TIMES: [string, number][] = [['30s', 30000], ['60s', 60000], ['2 min', 120000]];

  it.each(IDS)('%s: Time ends the run on its limit, and No limit ends on Finish', (id) => {
    open(id);
    for (const [label, ms] of TIMES) {
      pick('Time', label);
      click('Start practice');
      expect(button('Abandon')).toBeTruthy();
      expect(document.querySelector('main')!.textContent).toContain(`${ms / 1000}s`);
      tick(ms - 1000);
      expect(prompt(), label).toBeTruthy();
      tick(1500);
      expect(prompt(), label).toBeNull();
      expect(h1()).toBe('0');
      click(/^Back to the/);
    }
    pick('Time', 'No limit');
    click('Start practice');
    expect(document.querySelector('main')!.textContent).not.toMatch(/\ds\b/);
    tick(3600000);
    expect(prompt()).toBeTruthy();
    click('Finish');
    expect(h1()).toBe('0');
  });

  it.each([
    ['compass', '4', ['N', 'E', 'S', 'W']],
    ['compass', '8', ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']],
    ['relative', '4', ['Dead Ahead', 'Stbd Beam', 'Dead Astern', 'Port Beam']],
    ['compass', '16', null],
    ['compass', '32', null],
  ] as const)('%s: Points %s asks those points, on a rose of 32', (id, points, names) => {
    store({ [id]: { points, time: 'none' } });
    open(id);
    click('Start practice');
    const asked = new Set<string>();
    for (let i = 0; i < 15 * Number(points); i++) {
      asked.add(prompt().querySelectorAll('span')[1].textContent!);
      if (i < 3) expect(document.querySelectorAll('[aria-label^="Point "]')).toHaveLength(32);
      fireEvent.click(document.querySelector('[aria-label="Point 1 of 32"]')!);
      fireEvent.click(document.querySelector('.ct-feedbackbox button')!);
    }
    expect(asked.size).toBe(Number(points));
    if (names) expect([...asked].sort()).toEqual([...names].sort());
  });

  it.each(['compass', 'relative'] as const)('%s: Rose turned gives each point a new heading; fixed never moves', (id) => {
    const heading = () =>
      (document.querySelector('.ct-instrument [role="group"]') as HTMLElement).style.transform;
    const headings = () => {
      click('Start practice');
      const seen = [heading()];
      for (let i = 0; i < 5; i++) {
        fireEvent.click(document.querySelector('[aria-label="Point 1 of 32"]')!);
        click('Next point');
        seen.push(heading());
      }
      click('Abandon');
      return new Set(seen);
    };
    open(id);
    seed();
    expect(headings()).toEqual(new Set(['rotate(0deg)']));
    pick('Rose', 'Turned');
    expect(headings().size).toBe(6);
  });

  it('bells: Round decides what practice asks', () => {
    open('bells');
    for (const [round, asks] of [
      ['Bells to time', 'What time is it?'],
      ['Time to bells', 'How many bells, and in which watch?'],
      ['24-hour clock', 'Write this as a '],
    ]) {
      pick('Round', round);
      click('Start practice');
      expect(prompt().textContent).toContain(asks);
      click('Finish');
      click('Back to the menu');
    }
  });

  it('semaphore: Direction, Letters or words, Pace and Chart', () => {
    open('semaphore');
    pick('Letters or words', 'Short words');
    pick('Pace, letters a minute', '60');
    pick('Semaphore chart', 'Hidden');
    click('Start practice');
    expect(prompt().textContent).toContain('What word is this?');
    expect(document.querySelector('.ct-semchart')).toBeNull();
    const says = () => document.querySelector('[data-answer-status]')!.textContent;
    tick(700);
    const first = says();
    tick(800);
    expect(says()).toBe(first);
    tick(200); // a second a letter
    const second = ALPHABET.find((l) => describePose(LETTERS[l]) === says());
    expect(second).toBeTruthy();
    click('Finish');
    click('Back to the menu');

    pick('Direction', 'Send');
    // Nothing signals to you when you are the one sending.
    expect(group('Pace, letters a minute')).toBeUndefined();
    pick('Letters or words', 'Single letters');
    pick('Semaphore chart', 'Shown');
    click('Start practice');
    expect(prompt().textContent).toMatch(/^Send this letter [A-Z]$/);
    expect(document.querySelector('.ct-semchart')).toBeTruthy();
  });
});

describe('the exam is fixed', () => {
  // Everything on screen over the whole exam, the clock included.
  const film = (id: GameId, both: Record<string, string>, practice: Record<string, string>) => {
    localStorage.clear();
    store({ [id]: { ...both, ...practice } });
    open(id);
    seed();
    click('Start exam');
    const frames: string[] = [];
    const shoot = () => frames.push(document.querySelector('main')!.innerHTML.replace(/_r_\w+_/g, 'id'));
    if (id === 'semaphore') {
      for (let i = 0; i < 60; i++) {
        shoot();
        tick(500);
        if (i % 12 === 5) click(/^(Send K|Make this signal)$/);
      }
    } else if (id === 'hoists') {
      for (let i = 0; i < 4; i++) {
        shoot();
        if (buttons('Hoist it').length > 0) {
          fireEvent.click(document.querySelector('.ct-locker button')!);
          click('Hoist it');
          tick(6000);
          shoot();
          click('Lower the hoist');
        } else {
          fireEvent.change(document.querySelector('#hoist-code')!, { target: { value: 'AB' } });
          fireEvent.click(document.querySelector('.ct-option')!);
          click('Done with this message');
        }
      }
      shoot();
      expect(document.querySelectorAll('.ct-hoistresults li')).toHaveLength(4);
    } else {
      const count = id === 'bells' ? 48 : 32;
      for (let i = 0; i < count; i++) {
        shoot();
        tick(id === 'bells' ? 19000 : 14000);
        shoot();
        tick(1500); // times out
        shoot();
        fireEvent.click(document.querySelector('.ct-feedbackbox button')!);
      }
      shoot();
      expect(document.querySelector('main')!.textContent).toContain(`Correct out of ${count}`);
    }
    cleanup();
    vi.restoreAllMocks();
    return frames;
  };

  const boths: [GameId, Record<string, string>][] = [
    ['compass', {}],
    ['relative', {}],
    ['bells', { round: 'toBells' }],
    ['semaphore', { direction: 'receive' }],
    ['semaphore', { direction: 'send', chart: 'nochart' }],
    ['hoists', {}],
    ['hoists', { chart: 'nochart' }],
  ];
  it.each(boths)('%s %j: the same exam with every practice setting changed', (id, both) => {
    const changed = Object.fromEntries(
      settingsFor(id)
        .filter((s) => !s.both)
        .map((s) => [s.id, s.choices.find((c) => c.id !== s.initial)!.id])
    );
    expect(Object.keys(changed).length).toBeGreaterThan(0);
    const usual = film(id, both, {});
    expect(new Set(usual).size).toBeGreaterThan(5);
    expect(film(id, both, changed)).toEqual(usual);
  }, 30000);

  it.each(ALL)('%s: its block states the rules and has nothing to set', (id) => {
    open(id);
    const block = [...document.querySelectorAll('h2')].find((h) => h.textContent === 'Exam')!.parentElement!;
    expect(block.querySelectorAll('input, select, fieldset')).toHaveLength(0);
    expect([...block.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['Start exam']);
    expect(block.textContent).toMatch(/(All 32 points, 15 seconds each|48 questions, 20 seconds each|One T-19 message|Two messages to send and two to take|All \d+ (pictures|vessels) once, 15 seconds each)/);
  });
});

describe('best scores', () => {
  it.each(['compass', 'relative'] as const)('%s: the old ones show under the settings they were earned with', (id) => {
    best(`compass:${id}:practice`, 21);
    best(`compass:${id}:timed`, 9);
    best(`compass:${id}:exam`, 30);
    open(id);
    expect(bests()).toEqual(['21', '30 of 32']);
    pick('Rose', 'Turned');
    expect(bests()).toEqual(['9', '30 of 32']);
    for (const [legend, name] of [['Time', '30s'], ['Points asked', '16']]) {
      pick(legend, name);
      expect(bests()).toEqual(['none yet', '30 of 32']);
    }
  });

  it('bells: practice was untimed and timed attack was 60s, by round', () => {
    best('bells:toTime:practice', 7);
    best('bells:toTime:timed', 12);
    best('bells:clock:timed', 5);
    open('bells');
    expect(bests()[0]).toBe('7');
    pick('Time', '60s');
    expect(bests()[0]).toBe('12');
    pick('Round', '24-hour clock');
    expect(bests()[0]).toBe('5');
    pick('Time', '2 min');
    expect(bests()[0]).toBe('none yet');
  });

  it('semaphore: by direction, content and chart, at the pace practice opened with', () => {
    best('semaphore:receive:letters:practice:chart', 40);
    best('semaphore:receive:words:timed:nochart', 6);
    best('semaphore:send:letters:timed:chart', 11);
    best('semaphore:receive:message:exam:chart', 15);
    best('semaphore:receive:message:exam:chart:lpm', 13);
    open('semaphore');
    expect(bests()).toEqual(['40', '15 of 18, 13 letters a minute']);
    pick('Pace, letters a minute', '60');
    expect(bests()).toEqual(['none yet', '15 of 18, 13 letters a minute']);
    pick('Pace, letters a minute', '20');
    pick('Time', '60s');
    pick('Letters or words', 'Short words');
    pick('Semaphore chart', 'Hidden');
    expect(bests()).toEqual(['6', 'none yet']);
    pick('Letters or words', 'Single letters');
    pick('Semaphore chart', 'Shown');
    pick('Direction', 'Send');
    expect(bests()).toEqual(['11', 'none yet']);
  });

  it('a run writes the best of its own combination and no other', () => {
    best('compass:compass:practice', 21);
    best('compass:compass:timed', 1);
    store({ compass: { rose: 'turned' } });
    const run = () => {
      click('Start practice');
      for (let i = 0; i < 2; i++) {
        const target = prompt().querySelectorAll('span')[2].textContent;
        const at = COMPASS_POINTS.findIndex((p) => p.full === target);
        fireEvent.click(document.querySelectorAll('[aria-label^="Point "]')[at]);
        click('Next point');
      }
      tick(125000);
      click(/^Back to the/);
    };
    open('compass');
    run();
    expect(bests()[0]).toBe('2'); // was 1, under the old timed attack's key
    pick('Points asked', '4');
    expect(bests()[0]).toBe('none yet');
    run();
    expect(bests()[0]).toBe('2');
    const stored = Object.fromEntries(
      Object.keys(localStorage)
        .filter((k) => k.includes(':best:'))
        .map((k) => [k.replace('nauticalmaster:best:compass:compass:', ''), localStorage.getItem(k)])
    );
    expect(stored).toEqual({ practice: '21', timed: '2', 'practice:60:4:turned': '2' });
  });
});

describe('from the topic screen', () => {
  const NAV = /^Navigation/;
  it.each([
    [NAV, /^Compass bearings/, 'compass'],
    [NAV, /^Relative bearings/, 'relative'],
    [/^Seamanship/, /^Bells and time/, 'bells'],
    [/^Signals/, /^Semaphore/, 'semaphore'],
    [/^Signals/, /^Flag hoists/, 'hoists'],
  ] as const)('%s %s: the same Time, in place of a timed attack', (section, card, id) => {
    topic(section, card);
    expect(buttons(/timed attack/i)).toEqual([]);
    const usual = DEFAULT_GAME_SETTINGS[id].time === 'none' ? 'No limit' : '60s';
    expect(radio('Practice time', usual).checked).toBe(true);
    pick('Practice time', '30s');
    click('Practice · 30s');
    tick(29000);
    expect(prompt()).toBeTruthy();
    tick(1500);
    expect(prompt()).toBeNull();
    cleanup();
    open(id);
    expect(radio('Time', '30s').checked).toBe(true);
    cleanup();
    topic(section, card);
    click('Reset to the standard run');
    expect(radio('Practice time', usual).checked).toBe(true);
  });

  it('asks the whole topic, whatever the game was last set to', () => {
    store({ compass: { points: '4', time: 'none' }, bells: { round: 'clock' }, semaphore: { direction: 'send', content: 'words' } });
    topic(NAV, /^Compass bearings/);
    click('Practice · untimed');
    const asked = new Set<string>();
    for (let i = 0; i < 80; i++) {
      asked.add(prompt().textContent!);
      fireEvent.click(document.querySelector('[aria-label="Point 1 of 32"]')!);
      fireEvent.click(document.querySelector('.ct-feedbackbox button')!);
    }
    expect(asked.size).toBeGreaterThan(8);
    click('Finish');
    expect(h1()).toMatch(/^\d+$/);
  });

  it('a count still shapes an untimed run', () => {
    topic(/^Seamanship/, /^Bells and time/);
    click('All');
    click('Practice · untimed');
    expect(document.querySelector('main')!.textContent).toContain('Q 1/10');
  });
});

describe('axe', () => {
  // With a setting changed, so that everything the menu can show is on it.
  it.each(IDS)('finds nothing on the %s menu', async (id) => {
    vi.useRealTimers();
    open(id);
    pick('Time', '30s');
    expect(buttons(/^Reset/)).toHaveLength(1);
    const r = await axe.run(document.body); // title and lang live in index.html
    expect(r.violations.map((v) => v.id)).toEqual([]);
  }, 20000);
});
