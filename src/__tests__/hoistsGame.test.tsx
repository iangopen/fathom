/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import App from '../App';
import { SIGNALS, Signal } from '../drills/hoists/book';
import { FLAGS, codeFrom, flagById, hoistFor } from '../drills/hoists/flags';
import { flagWords } from '../drills/colregs/components/SignalFlagDisplay';
import { capitalise } from '../lib/visualA11y';
import { readProgress } from '../lib/progress';

// The game through the app: the three kinds of practice, the locker, the code
// book, the chart, and the exam from start to result.

const PREFS = 'nauticalmaster:charttable:prefs';
const main = () => document.querySelector('main')!;
const buttons = (name: string | RegExp) =>
  [...document.querySelectorAll('button')].filter((b) => {
    const text = b.getAttribute('aria-label') ?? b.textContent!;
    return typeof name === 'string' ? text === name : name.test(text);
  });
const click = (name: string | RegExp) => {
  const found = buttons(name);
  if (found.length !== 1) throw new Error(`${found.length} buttons are called ${name}`);
  fireEvent.click(found[0]);
};
const prompt = () => document.querySelector('h2')!.textContent!;
const status = () => document.querySelector('[data-answer-status]')!.textContent!;
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const chart = () => document.querySelector('.ct-flagchart');
const book = () => document.querySelector('.ct-book') as HTMLDetailsElement;
const type = (value: string) => fireEvent.change(document.querySelector('#hoist-code')!, { target: { value } });

const words = (id: string) => flagWords(flagById(id).cloth);
const locker = (id: string) =>
  [...document.querySelectorAll('.ct-locker button')].find((b) =>
    b.getAttribute('aria-label')!.toLowerCase().includes(words(id).toLowerCase())
  ) as HTMLButtonElement;
const pick = (ids: readonly string[]) => ids.forEach((id) => fireEvent.click(locker(id)));

// What a player who knows the flags reads: the description, looked up.
function flying(at = 0): string[] {
  const hoist = document.querySelectorAll('[role="img"][aria-label="Flag hoist"]')[at];
  const text = document.getElementById(hoist.getAttribute('aria-describedby')!)!.textContent!;
  const parts = text.startsWith('One flag') ? [text] : text.split('. ').slice(1);
  return parts.map((p) => {
    const said = p.replace(/^(First|Second|Third|One flag on a halyard on the left:),? /, '').replace(/\.$/, '');
    return FLAGS.find((f) => flagWords(f.cloth) === said)!.id;
  });
}
const signalOf = (flags: string[]): Signal => SIGNALS.find((s) => s.code === codeFrom(flags))!;

function open(hoists: object = {}, competition = 'all') {
  localStorage.setItem(PREFS, JSON.stringify({ competition, games: { hoists } }));
  render(<App />);
  click(/^Flag hoists/);
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const items = () =>
  Object.fromEntries(
    Object.entries(readProgress().items).map(([id, i]) => [id, `${i.correct}/${i.answered}`])
  );

describe('Read', () => {
  it('takes the code that is flying, records each flag, and waits for Next', () => {
    open();
    click('Start practice');
    expect(prompt()).toBe('What code is this hoist? ');
    expect(document.activeElement).toBe(document.querySelector('h2'));
    const flags = flying();
    const s = signalOf(flags);
    expect(status()).toBe('');
    type(s.code.toLowerCase());
    click('Check answer');
    expect(status()).toBe('Correct.');
    expect(document.activeElement!.className).toBe('ct-feedback');
    expect(main().textContent).toContain(`${s.code}: ${s.meaning}`);
    expect(main().textContent).toContain(`Pub. 102, p. ${s.page}`);
    expect(items()).toEqual(Object.fromEntries(flags.map((f) => [`hoist:${f}`, '1/1'])));
    expect(readProgress().cats).toMatchObject({ hoists: { answered: flags.length, correct: flags.length } });
    tick(60000);
    expect(main().textContent).toContain('Correct');
    click('Next question');
    expect(status()).toBe('');
    expect(document.activeElement).toBe(document.querySelector('h2'));
    expect((document.querySelector('#hoist-code') as HTMLInputElement).value).toBe('');
  });

  it('a wrong code marks only the flags that were misread, and says the answer', () => {
    open({ flags: '3' });
    click('Start practice');
    const flags = flying();
    const { code } = signalOf(flags);
    type(code.slice(0, 2) + (code[2] === 'X' ? 'Z' : 'X'));
    click('Check answer');
    expect(status()).toBe(`Incorrect. The answer is ${code}.`);
    expect(items()).toEqual({
      [`hoist:${flags[0]}`]: '1/1',
      [`hoist:${flags[1]}`]: '1/1',
      [`hoist:${flags[2]}`]: '0/1',
    });
  });

  it('nothing typed is a slip, and the question stays open', () => {
    open();
    click('Start practice');
    click('Check answer');
    expect(status()).toBe('Enter the code you read.');
    expect(items()).toEqual({});
    expect(document.querySelector('.ct-feedbackbox')).toBeNull();
  });
});

describe('Hoist', () => {
  it('is made from the locker, top to bottom, with one of each flag', () => {
    open({ skill: 'hoist' });
    click('Start practice');
    const code = prompt().replace('Hoist this code ', '');
    const flags = hoistFor(code)!;
    // A slip first, taken off again.
    const other = FLAGS.find((f) => !flags.includes(f.id))!.id;
    pick([other]);
    expect(status()).toBe('1 flag on the halyard.');
    expect(locker(other).getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(locker(other));
    expect(flying()).toEqual([other]);
    click('Take off the last flag');
    expect(status()).toBe('The halyard is empty.');
    pick(flags);
    expect(flying()).toEqual(flags);
    click('Hoist it');
    expect(status()).toBe('Correct.');
    expect(Object.keys(items()).sort()).toEqual(flags.map((f) => `hoist:${f}`).sort());
  });

  it('is wrong with the right flags in the wrong order', () => {
    open({ skill: 'hoist', flags: '2' });
    click('Start practice');
    let code = prompt().replace('Hoist this code ', '');
    while (code[0] === code[1]) {
      pick(['A']);
      click('Hoist it');
      click('Next question');
      code = prompt().replace('Hoist this code ', '');
    }
    pick([...code].reverse());
    click('Hoist it');
    expect(status()).toBe(`Incorrect. The answer is ${code}.`);
    expect(main().textContent).toContain(`which reads ${code[1]}${code[0]}.`);
  });

  it('the locker is one Tab stop, and the arrows, Home and End move along it', () => {
    open({ skill: 'hoist' });
    click('Start practice');
    const all = [...document.querySelectorAll<HTMLButtonElement>('.ct-locker button')];
    expect(all).toHaveLength(40);
    const stops = () => all.filter((b) => b.tabIndex === 0);
    expect(stops()).toEqual([all[0]]);
    all[0].focus();
    const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
    press('ArrowRight');
    expect(document.activeElement).toBe(all[1]);
    press('End');
    expect(document.activeElement).toBe(all[39]);
    press('ArrowRight');
    expect(document.activeElement).toBe(all[39]);
    press('Home');
    expect(document.activeElement).toBe(all[0]);
    press('ArrowLeft');
    expect(stops()).toEqual([all[0]]);
  });
});

describe('Decode', () => {
  it('opens the code book, and the right meaning is among four', () => {
    open({ skill: 'decode' });
    expect(book().open).toBe(false);
    click('Start practice');
    expect(book().open).toBe(true);
    const flags = flying();
    const s = signalOf(flags);
    const options = [...document.querySelectorAll('.ct-option')];
    expect(options).toHaveLength(4);
    fireEvent.click(options.find((o) => o.textContent!.includes(s.meaning))!);
    expect(status()).toBe('Correct.');
    expect(Object.values(items()).every((v) => v === '1/1')).toBe(true);
  });

  it('a wrong meaning marks the flags where its code differs', () => {
    open({ skill: 'decode' });
    click('Start practice');
    const flags = flying();
    const s = signalOf(flags);
    const wrong = [...document.querySelectorAll('.ct-option')].find((o) => !o.textContent!.includes(s.meaning))!;
    const theirs = SIGNALS.find((x) => wrong.textContent!.endsWith(x.meaning))!.code;
    fireEvent.click(wrong);
    expect(main().textContent).toContain(`The meaning you chose is ${theirs}.`);
    expect(items()).toEqual(
      Object.fromEntries(flags.map((f, i) => [`hoist:${f}`, `${theirs[i] === s.code[i] ? 1 : 0}/1`]))
    );
  });
});

describe('the code book and the chart', () => {
  it('filters as it is typed, and says how many are left', () => {
    open({ skill: 'decode' });
    click('Start practice');
    const list = () => [...document.querySelectorAll('.ct-booklist dt')].map((d) => d.textContent);
    expect(list()).toEqual(SIGNALS.map((s) => s.code));
    const search = screen.getByLabelText('Search by code or by word');
    fireEvent.change(search, { target: { value: 'QL' } });
    expect(list()).toEqual(['QL2']);
    expect(document.querySelectorAll('.ct-booklist h3, .ct-booklist h4')).toHaveLength(2);
    expect(document.getElementById(search.getAttribute('aria-describedby')!)!.textContent).toBe('1 of 135 signals');
    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(list()).toEqual([]);
  });

  it('the chart shows all forty with their names, and the setting takes it away', () => {
    open();
    expect(chart()!.querySelectorAll('li')).toHaveLength(40);
    for (const f of FLAGS) expect(chart()!.querySelector(`[data-flag="${f.id}"]`)!.textContent).toContain(f.name);
    cleanup();
    open({ chart: 'nochart' });
    expect(chart()).toBeNull();
    click('Start practice');
    expect(chart()).toBeNull();
  });

  it('Settings has the same switch', () => {
    render(<App />);
    fireEvent.click(document.querySelector('.ct-topbar [aria-label="Settings"]')!);
    const row = [...document.querySelectorAll('main *')].filter((e) => e.textContent === 'Show the flag chart').pop()!;
    let around: Element = row;
    while (!around.querySelector('button')) around = around.parentElement!;
    fireEvent.click(around.querySelector('button')!);
    expect(JSON.parse(localStorage.getItem(PREFS)!).games.hoists.chart).toBe('nochart');
  });
});

describe('nothing names a flag before the answer', () => {
  const NAMES = new RegExp(`\\b(${FLAGS.slice(0, 26).map((f) => f.name).join('|')}|substitute|answering)\\b`, 'i');
  // Everything a player can read or hear in the game's own panel.
  const said = (el: Element) =>
    [el.textContent, ...[...el.querySelectorAll('[aria-label], [title], [alt]')].map(
      (e) => `${e.getAttribute('aria-label')} ${e.getAttribute('title')} ${e.getAttribute('alt')}`
    )].join(' ');

  it('in a hoist, a description or a prompt, over a whole run', () => {
    open({ chart: 'nochart' });
    click('Start practice');
    for (let i = 0; i < 40; i++) {
      const panel = document.querySelector('.ct-semgrid > .ct-panel')!;
      const { code } = signalOf(flying());
      expect(said(panel)).not.toMatch(NAMES);
      expect(said(panel)).not.toMatch(new RegExp(`\\b${code}\\b`));
      type('A');
      click('Check answer');
      click('Next question');
    }
  });

  it('in the locker with the chart hidden, whose order says nothing either', () => {
    open({ skill: 'hoist', chart: 'nochart' });
    click('Start practice');
    const labels = [...document.querySelectorAll('.ct-locker button')].map((b) => b.getAttribute('aria-label')!);
    expect(new Set(labels).size).toBe(40);
    expect([...labels].sort()).toEqual(FLAGS.map((f) => capitalise(flagWords(f.cloth))).sort());
    expect(document.querySelector('.ct-locker')!.textContent).toBe('');
    expect(labels).not.toEqual(FLAGS.map((f) => capitalise(flagWords(f.cloth))));
  });

  it('with the chart shown, each button has its letter and name as well', () => {
    open({ skill: 'hoist' });
    click('Start practice');
    expect([...document.querySelectorAll('.ct-locker button')].map((b) => b.getAttribute('aria-label'))).toEqual(
      FLAGS.map((f) => {
        const name = { letter: `${f.id}, ${f.name}`, numeral: f.id, substitute: f.name, answering: 'Ans, Answering pennant' };
        return `${name[f.kind]}: ${flagWords(f.cloth)}`;
      })
    );
  });
});

describe('the exam', () => {
  const sending = () => buttons('Hoist it').length === 1;
  const leg = () => main().textContent!.match(/Message (\d) of 4/)?.[1];
  const wanted = () => SIGNALS.find((s) => prompt() === `Send: “${s.meaning}”`)!;

  function send(flags = hoistFor(wanted().code)!, wait = 6000) {
    pick(flags);
    click('Hoist it');
    tick(wait);
    click('Lower the hoist');
  }
  function take({ code = '', meaning = '', reply = ['answer'] } = {}) {
    const s = signalOf(flying());
    type(code || s.code);
    fireEvent.click([...document.querySelectorAll('.ct-option')].find((o) => o.textContent!.includes(meaning || s.meaning))!);
    pick(reply);
    click('Done with this message');
  }
  const figures = () =>
    Object.fromEntries([...document.querySelectorAll('.ct-quizfigures > div')].map((d) => [d.children[0].textContent, d.children[1].textContent]));

  it('with no errors: the time alone, the event’s order, and a best that is the lowest', () => {
    open();
    for (const minutes of [2, 1, 3]) {
      click('Start exam');
      const ways = [];
      for (let i = 1; i <= 4; i++) {
        expect(leg()).toBe(String(i));
        expect(document.activeElement).toBe(document.querySelector('h2'));
        ways.push(sending() ? 'send' : 'take');
        if (i === 1) tick(minutes * 60000);
        if (sending()) send();
        else take({ reply: [i === 2 ? 'answer' : 'R'] });
      }
      expect(ways).toEqual(['send', 'take', 'send', 'take']);
      expect(document.querySelector('h1')!.textContent).toBe('Satisfactory');
      expect(figures()).toMatchObject({
        'Time taken': `${minutes}:12`,
        'Wrong messages': '0 (+0:00)',
        'Procedure errors': '0 (+0:00)',
        'Time with penalties': `${minutes}:12`,
        Best: minutes === 2 ? '2:12' : '1:12',
      });
      expect(main().textContent).not.toMatch(/Wrong message\.|Procedure error\./);
      click('Back to the menu');
    }
    expect(document.querySelectorAll('.ct-bests')[1].textContent).toBe('Best: 1:12');
    expect(localStorage.getItem('nauticalmaster:best:hoists:exam:chart')).toBe('72');
  });

  it('for the Rendezvous, both of yours go first', () => {
    open({}, 'rendezvous');
    expect(main().textContent).toContain('You send both of yours first, as at the Rendezvous.');
    click('Start exam');
    const ways = [];
    for (let i = 0; i < 4; i++) {
      ways.push(sending() ? 'send' : 'take');
      if (sending()) send();
      else take();
    }
    expect(ways).toEqual(['send', 'send', 'take', 'take']);
  });

  it('counts a wrong hoist, an early lowering, a wrong code and a missing reply', () => {
    open();
    click('Start exam');
    const first = wanted().code;
    send(['Z', '9']);
    expect(status()).toBe('');
    take({ reply: [] });
    send(undefined, 1000); // before the answering pennant can be up
    take({ code: 'ZZ', reply: ['C'] });
    expect(document.querySelector('h1')!.textContent).toBe('Satisfactory');
    expect(figures()).toMatchObject({
      'Time taken': '0:07',
      'Wrong messages': '2 (+4:00)',
      'Procedure errors': '3 (+3:00)',
      'Time with penalties': '7:07',
    });
    const results = [...document.querySelectorAll('.ct-hoistresults li')].map((l) => l.textContent!);
    expect(results[0]).toContain(`Sent: ${first}`);
    expect(results[0]).toContain('Wrong message. You hoisted Zulu, 9, which reads Z9.');
    expect(results[1]).toContain('Procedure error. You did not acknowledge it.');
    expect(results[2]).toContain('Procedure error. You lowered the hoist before the answering pennant was up.');
    expect(results[3]).toContain('Wrong message. You read ZZ.');
    expect(results[3]).toContain('Procedure error. You acknowledged it with Charlie.');
  });

  it('says nothing about right or wrong, or about the procedure, before the result', () => {
    open({ chart: 'nochart' });
    click('Start exam');
    for (let i = 0; i < 4; i++) {
      const own = document.querySelector('.ct-semgrid > .ct-panel')!;
      // The four meanings are the book's words, and a description may say "a
      // long pennant", so neither is the game giving something away.
      const theirs = [...own.querySelectorAll('.ct-option, [id][class*="sr-only"]')].map((e) => e.textContent!);
      const ours = theirs.reduce((text, t) => text.replace(t, ''), own.textContent!);
      expect(ours).not.toMatch(/answering|acknowledge|pennant|wrong|correct|procedure/i);
      if (sending()) {
        pick(['A']);
        click('Hoist it');
        expect(own.textContent).toContain('Nothing flying.');
        tick(6000);
        // What went up is said as it looks, never by name.
        expect(status()).toBe(`On the other ship. One flag on a halyard on the left: ${words('answer')}.`);
        expect(own.querySelector('.ct-semplay')!.textContent).not.toMatch(/answering|acknowledge/i);
        click('Lower the hoist');
      } else {
        click('Done with this message');
        expect(status()).toBe('Enter the code you read.');
        type('AA');
        click('Done with this message');
        expect(status()).toBe('Choose the meaning.');
        take({ code: 'AA' });
      }
    }
  });

  it('stops at 20 minutes, with what is unfinished wrong, and keeps no best', () => {
    open();
    click('Start exam');
    send();
    tick(1193000);
    expect(leg()).toBe('2');
    tick(2000);
    expect(document.querySelector('h1')!.textContent).toBe('Not yet');
    expect(main().textContent).toContain('The event stopped at 20 minutes.');
    expect(figures()).toMatchObject({ 'Time taken': '20:00', 'Wrong messages': '3 (+6:00)', Best: 'none yet' });
    expect(document.querySelectorAll('.ct-hoistresults li')[3].textContent).toContain('Not finished in time.');
    expect(localStorage.getItem('nauticalmaster:best:hoists:exam:chart')).toBeNull();
  });

  it('records the flags of each message, and never the reply', () => {
    open();
    click('Start exam');
    const seen = new Set<string>();
    for (let i = 0; i < 4; i++) {
      if (sending()) {
        hoistFor(wanted().code)!.forEach((f) => seen.add(`hoist:${f}`));
        send();
      } else {
        flying().forEach((f) => seen.add(`hoist:${f}`));
        take();
      }
    }
    expect(Object.keys(items()).sort()).toEqual([...seen].sort());
  });
});

describe('best scores', () => {
  it('are kept apart by skill, size, time, weak ones and the chart', () => {
    open({ time: '30' });
    click('Start practice');
    type(signalOf(flying()).code);
    click('Check answer');
    tick(31000);
    expect(document.querySelector('h1')!.textContent).toBe('1');
    expect(localStorage.getItem('nauticalmaster:best:hoists:read:practice:30:both:off:chart')).toBe('1');
    click('Back to the menu');
    const best = () => document.querySelector('.ct-bests')!.textContent;
    expect(best()).toMatch(/: 1$/);
    const choose = (name: string) =>
      fireEvent.click([...document.querySelectorAll('.ct-pick')].find((l) => l.textContent === name)!.querySelector('input')!);
    choose('Hidden');
    expect(best()).toMatch(/none yet$/);
    choose('Shown');
    expect(best()).toMatch(/: 1$/);
    choose('Decode');
    expect(best()).toMatch(/none yet$/);
  });
});

describe('axe', () => {
  const clean = async (where: string) => {
    const r = await axe.run(document.body);
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join()}`), where).toEqual([]);
    expect(r.passes.length, where).toBeGreaterThan(10);
  };
  it.each([
    ['read', 'chart'],
    ['hoist', 'nochart'],
    ['decode', 'chart'],
  ])('%s, %s: the menu, a question and its answer', async (skill, shown) => {
    vi.useRealTimers();
    open({ skill, chart: shown });
    await clean('menu');
    click('Start practice');
    await clean('question');
    if (skill === 'read') type('A');
    if (skill === 'hoist') pick(['A']);
    if (skill === 'decode') fireEvent.click(document.querySelector('.ct-option')!);
    else click(/^(Check answer|Hoist it)$/);
    await clean('answered');
  });

  it('the exam: sending, flying, taking and the result', async () => {
    vi.useRealTimers();
    open();
    click('Start exam');
    for (let i = 0; i < 4; i++) {
      if (i < 2) await clean(`message ${i + 1}`);
      if (buttons('Hoist it').length) {
        pick(['A']);
        click('Hoist it');
        if (i === 0) await clean('flying');
        click('Lower the hoist');
      } else {
        type('AB');
        fireEvent.click(document.querySelector('.ct-option')!);
        click('Done with this message');
      }
    }
    await clean('result');
  });
});
