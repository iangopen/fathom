/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import App from '../App';
import BellsDrill from '../drills/bells';
import { BELLS_EXAM_MS, BELLS_ITEMS, BellsItem, answerText, to12, to24 } from '../drills/bells/table';
import { PrefsProvider } from '../lib/prefs';
import { DEFAULT_PLAN } from '../lib/session';
import { cardMasteryPct, categoryById } from '../lib/syllabus';
import { readProgress } from '../lib/progress';
import { readBestScore } from '../lib/storage';

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const status = () => document.querySelectorAll('[role="status"]');
const prompt = () => document.querySelector('h2')!;

// The menu's settings are kept in prefs, so a test that uses it needs them.
const menu = () =>
  render(
    <PrefsProvider>
      <BellsDrill focus="bells" />
    </PrefsProvider>
  );

// Ask exactly this question: every other item answered right, this one wrong.
function open(item: BellsItem, plan = { ...DEFAULT_PLAN, weakSpotsOnly: true, count: 1 }) {
  localStorage.setItem(
    'nauticalmaster:charttable:progress',
    JSON.stringify({ version: 2, cats: {}, items: { [item.id]: { answered: 3, correct: 0 } }, days: [] })
  );
  render(<BellsDrill focus="bells" start={{ mode: 'practice', plan }} />);
}

function answer(item: BellsItem) {
  if (item.wants === 'bells') {
    for (let i = 0; i < item.at.bells; i++) fireEvent.click(button('Strike the bell'));
    fireEvent.click(screen.getByRole('radio', { name: item.at.watch.name }));
  } else if (item.wants === '24-hour') {
    fireEvent.change(screen.getByRole('textbox'), { target: { value: to24(item.at.minutes) } });
  } else {
    const [clock, half] = to12(item.at.minutes).split(' ');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: clock } });
    fireEvent.click(screen.getByRole('radio', { name: half }));
  }
  fireEvent.click(button('Check answer'));
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('nothing gives the answer away before it is given', () => {
  it('on any of the 144 questions, in text, names, values or the live region', () => {
    for (const item of BELLS_ITEMS) {
      open(item);
      const root = document.body;
      const said = [
        root.textContent,
        ...[...root.querySelectorAll('*')].flatMap((e) =>
          ['aria-label', 'title', 'placeholder', 'value', 'alt', 'aria-description'].map((a) => e.getAttribute(a))
        ),
      ]
        .join(' | ')
        .toLowerCase();
      expect(said, item.id).not.toContain(answerText(item).toLowerCase());
      if (item.wants === 'bells') {
        // Neither the count, as a word or a figure, nor a watch already picked.
        expect(said, item.id).not.toMatch(/\d bells|(one|two|three|four|five|six|seven|eight) (bell|strike)/);
        expect(root.querySelector('input:checked')).toBeNull();
      } else {
        const digits = to24(item.at.minutes);
        if (item.wants === '24-hour') expect(said, item.id).not.toMatch(new RegExp(`${digits}|${digits.slice(0, 2)}:${digits.slice(2)}(?! [apmn])`));
        // The hours of the watch would narrow it to eight.
        if (item.round === 'toTime') expect(said, item.id).not.toMatch(/\d{4}/);
      }
      cleanup();
    }
  });

  it('describes strikes by what is heard', () => {
    open(BELLS_ITEMS.find((i) => i.id === 'bells:toTime:0630')!);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('five strikes: two, two, one');
    expect(prompt().textContent).toContain('Morning watch');
    expect([...document.querySelectorAll('.ct-strike-group')].map((g) => g.children.length)).toEqual([2, 2, 1]);
  });
});

describe('answering', () => {
  it.each(['bells:toTime:1830', 'bells:toBells:0730', 'bells:clock:1500', 'bells:clock:0000', 'bells:clock:1230'])(
    '%s: the right answer is right, once, in the ledger and on the bar',
    (id) => {
      const item = BELLS_ITEMS.find((i) => i.id === id)!;
      open(item);
      expect(document.activeElement).toBe(prompt());
      expect(status()).toHaveLength(1);
      expect(status()[0].textContent).toBe('');
      answer(item);
      expect(status()[0].textContent).toBe('Correct.');
      expect(document.activeElement).toBe(document.querySelector('h3.ct-feedback'));
      const p = readProgress();
      expect(p.items[id]).toEqual({ answered: 4, correct: 1 });
      expect(p.cats.bells.answered).toBe(1);
      expect(cardMasteryPct(p, categoryById('bells')!)).toBe(25);
      fireEvent.click(button('See results'));
      expect(document.activeElement).toBe(document.querySelector('h1'));
      expect(document.querySelector('h1')!.textContent).toBe('1');
    }
  );

  it('a wrong answer says what was wanted; a slip is not an answer', () => {
    open(BELLS_ITEMS.find((i) => i.id === 'bells:toTime:0800')!);
    const field = screen.getByRole('textbox');
    fireEvent.change(field, { target: { value: '8' } });
    fireEvent.click(button('Check answer'));
    expect(status()[0].textContent).toBe('Type a 24-hour time as four digits.');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(readProgress().items['bells:toTime:0800'].answered).toBe(3);

    fireEvent.change(field, { target: { value: '1200' } });
    expect(status()[0].textContent).toBe('');
    fireEvent.click(button('Check answer'));
    expect(status()[0].textContent).toBe('Incorrect. The answer is 0800.');
    expect(document.querySelector('.ct-feedbackbox')!.textContent).toContain('You answered 1200.');
    // Locked: the field no longer changes the answer.
    fireEvent.change(field, { target: { value: '0800' } });
    expect((field as HTMLInputElement).value).toBe('1200');
    expect(readProgress().items['bells:toTime:0800']).toEqual({ answered: 4, correct: 0 });
  });

  it('counts strikes out loud, undoes them, and stops at eight', () => {
    open(BELLS_ITEMS.find((i) => i.round === 'toBells')!);
    fireEvent.click(button('Check answer'));
    expect(status()[0].textContent).toBe('Strike the bell at least once.');
    for (let i = 0; i < 3; i++) fireEvent.click(button('Strike the bell'));
    expect(status()[0].textContent).toBe('three strikes: two, one');
    fireEvent.click(button('Undo a strike'));
    expect(status()[0].textContent).toBe('two strikes');
    for (let i = 0; i < 9; i++) fireEvent.click(button('Strike the bell'));
    expect(status()[0].textContent).toBe('eight strikes: two, two, two, two');
    fireEvent.click(button('Check answer'));
    expect(status()[0].textContent).toBe('Pick a watch.');
  });
});

describe('the modes', () => {
  it('never moves on by itself, and an exam question times out into feedback', () => {
    vi.useFakeTimers();
    render(<BellsDrill focus="bells" start={{ mode: 'exam', plan: { ...DEFAULT_PLAN, count: 2 } }} />);
    const asked = prompt().textContent;
    act(() => void vi.advanceTimersByTime(BELLS_EXAM_MS + 500));
    expect(status()[0].textContent).toMatch(/^Time expired\. The answer is /);
    act(() => void vi.advanceTimersByTime(60000));
    expect(prompt().textContent).toBe(asked);
    fireEvent.click(button('Next question'));
    expect(status()[0].textContent).toBe('');
    expect(document.activeElement).toBe(prompt());
    act(() => void vi.advanceTimersByTime(BELLS_EXAM_MS + 500));
    fireEvent.click(button('See results'));
    expect(document.querySelector('main, section')!.textContent).toContain('Correct out of 2');
  });

  it('practice has no clock until it is given a time, and then ends on it', () => {
    vi.useFakeTimers();
    menu();
    fireEvent.click(button('Start practice'));
    act(() => void vi.advanceTimersByTime(600000));
    expect(prompt()).toBeTruthy();
    fireEvent.click(button('Finish'));
    fireEvent.click(button('Back to the menu'));
    fireEvent.click(screen.getByRole('radio', { name: '60s' }));
    fireEvent.click(button('Start practice'));
    act(() => void vi.advanceTimersByTime(59000));
    expect(prompt()).toBeTruthy();
    act(() => void vi.advanceTimersByTime(1500));
    expect(document.querySelector('h1')!.textContent).toBe('0');
  });

  it('an exam asks its whole round once, and keeps a best per round and mode', () => {
    menu();
    fireEvent.click(screen.getByRole('radio', { name: '24-hour clock' }));
    expect(screen.getByText(/^48 questions, 20 seconds each/)).toBeTruthy();
    fireEvent.click(button('Start exam'));
    const pool = BELLS_ITEMS.filter((i) => i.round === 'clock');
    const seen: string[] = [];
    for (let i = 0; i < 48; i++) {
      const shown = document.querySelector('h2 > strong')!.textContent;
      const item = pool.find((q) => (q.wants === '24-hour' ? to12 : to24)(q.at.minutes) === shown)!;
      seen.push(item.id);
      answer(item);
      fireEvent.click(document.querySelector('.ct-feedbackbox button')!);
    }
    expect(seen.sort()).toEqual(pool.map((i) => i.id).sort());
    expect(document.querySelector('h1')!.textContent).toBe('48');
    expect(readBestScore('best:bells:clock:exam')).toBe(48);
    expect(readBestScore('best:bells:toTime:exam')).toBe(0);
  });

  it('shows each best in the block it was earned in, for the round chosen', () => {
    const root = 'nauticalmaster:best:bells';
    localStorage.setItem(`${root}:toTime:practice`, '7');
    localStorage.setItem(`${root}:toTime:exam`, '40');
    localStorage.setItem(`${root}:clock:timed`, '12');
    menu();
    const bests = () => [...document.querySelectorAll('.ct-bests')].map((b) => b.textContent!.split(': ')[1]);
    expect(bests()).toEqual(['7', '40 of 48']);
    // Coming back from a run must not relabel that run's best.
    fireEvent.click(button('Start exam'));
    fireEvent.click(button('Abandon'));
    expect(bests()).toEqual(['7', '40 of 48']);
    fireEvent.click(screen.getByRole('radio', { name: '24-hour clock' }));
    expect(bests()).toEqual(['none yet', 'none yet']);
    fireEvent.click(screen.getByRole('radio', { name: '60s' }));
    expect(bests()).toEqual(['12', 'none yet']);
  });
});

describe('in the app', () => {
  it('has one main and one h1, and axe finds nothing, from menu to result', async () => {
    render(<App />);
    fireEvent.click(button(/^Bells and time/));
    const check = async (where: string) => {
      expect(document.querySelectorAll('main'), where).toHaveLength(1);
      expect(document.querySelectorAll('h1'), where).toHaveLength(1);
      const r = await axe.run(document.body); // title and lang live in index.html
      expect(r.violations.map((v) => `${where}: ${v.id}`)).toEqual([]);
    };
    await check('menu');
    for (const round of ['Bells to time', 'Time to bells', '24-hour clock']) {
      fireEvent.click(screen.getByRole('radio', { name: round }));
      fireEvent.click(button('Start practice'));
      await check(round);
      fireEvent.click(button('Finish'));
      await check('result');
      fireEvent.click(button('Back to the menu'));
    }
  });
});
