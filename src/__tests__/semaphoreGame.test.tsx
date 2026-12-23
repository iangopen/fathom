/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import axe from 'axe-core';
import App from '../App';
import SemaphoreDrill from '../drills/semaphore';
import { ALPHABET, INTERVAL, LETTERS, Pose, Way, describePose, directionWords, itemId, letterOf } from '../drills/semaphore/table';
import { letterFrames, usePlayer } from '../drills/semaphore/usePlayer';
import { PrefsProvider } from '../lib/prefs';
import { readProgress } from '../lib/progress';
import { DEFAULT_PLAN } from '../lib/session';
import { readBestScore } from '../lib/storage';
import { cardMasteryPct, categoryById } from '../lib/syllabus';

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const status = () => document.querySelector('[data-answer-status]')!.textContent;
const prompt = () => document.querySelector('h2')!;
const field = () => screen.getByRole('textbox') as HTMLInputElement;
const figure = () => document.querySelector('.ct-semplay .ct-signaller')!;
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const prefs = (p: object) => localStorage.setItem('nauticalmaster:charttable:prefs', JSON.stringify(p));

const drill = (props = {}) =>
  render(
    <PrefsProvider>
      <SemaphoreDrill focus="semaphore" {...props} />
    </PrefsProvider>
  );

// Ask exactly this: the one weak item, one question long.
function open(way: Way, letter: string) {
  localStorage.setItem(
    'nauticalmaster:charttable:progress',
    JSON.stringify({ version: 2, cats: {}, items: { [itemId(way, letter)]: { answered: 3, correct: 0 } }, days: [] })
  );
  drill({ start: { mode: 'practice', plan: { ...DEFAULT_PLAN, weakSpotsOnly: true, count: 1 } } });
}

function setArms(pose: Pose) {
  for (const arm of ['right', 'left'] as const) {
    const dial = screen.getByRole('group', { name: `Signaller’s ${arm} arm` });
    fireEvent.click(within(dial).getByRole('radio', { name: directionWords(arm, pose[arm]) }));
  }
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

describe('with the chart off, nothing on screen names the letter', () => {
  it('Receive: all 26 questions differ only in where the arms are', () => {
    prefs({ showSemaphoreChart: false });
    const pages = ALPHABET.map((letter) => {
      open('receive', letter);
      tick(700);
      const says = describePose(LETTERS[letter]);
      expect(figure().getAttribute('aria-label')).toBe(`Signaller: ${says}`);
      expect(status()).toBe(says);
      // Positions in words: no capital letter standing alone.
      expect(says).not.toMatch(/\b[A-Z]\b/);
      expect(document.querySelector('.ct-semchart')).toBeNull();
      // Everything else, attributes and all, with the arms taken out.
      figure().querySelectorAll('[data-arm]').forEach((a) => a.removeAttribute('transform'));
      const html = document.body.innerHTML.replaceAll(says, '');
      cleanup();
      return html;
    });
    expect(new Set(pages).size).toBe(1);
  });

  it('Send: the letter is asked, and nothing shows how it is made', () => {
    prefs({ showSemaphoreChart: false });
    const pages = ALPHABET.map((letter) => {
      open('send', letter);
      expect(prompt().querySelector('strong')!.textContent).toBe(letter);
      prompt().querySelector('strong')!.remove();
      const html = document.body.innerHTML;
      cleanup();
      return html;
    });
    expect(new Set(pages).size).toBe(1);
  });

  it('the setting is on by default, and Settings and the menu both turn it off', () => {
    render(<App />);
    fireEvent.click(button(/^Semaphore/));
    expect(document.querySelectorAll('.ct-semchart li')).toHaveLength(26);
    fireEvent.click(screen.getByRole('radio', { name: 'Hidden' }));
    expect(document.querySelector('.ct-semchart')).toBeNull();
    fireEvent.click(button('Settings'));
    const row = screen.getByText('Show the semaphore chart').parentElement!.parentElement!;
    expect(within(row).getByRole('button').textContent).toBe('Off');
    fireEvent.click(within(row).getByRole('button'));
    expect(JSON.parse(localStorage.getItem('nauticalmaster:charttable:prefs')!).games.semaphore.chart).toBe('chart');
  });
});

describe('answering', () => {
  it('Receive: signals at the pace, rests, replays, and records the letter', () => {
    prefs({ semaphorePace: 60 });
    open('receive', 'Q');
    expect(document.activeElement).toBe(prompt());
    const rest = `Signaller: ${describePose(INTERVAL)}`;
    const q = `Signaller: ${describePose(LETTERS.Q)}`;
    expect(figure().getAttribute('aria-label')).toBe(rest);
    expect(status()).toBe('');
    tick(700);
    expect(figure().getAttribute('aria-label')).toBe(q);
    tick(1000);
    expect(figure().getAttribute('aria-label')).toBe(rest);
    fireEvent.click(button('Replay'));
    tick(700);
    expect(figure().getAttribute('aria-label')).toBe(q);

    fireEvent.click(button('Check answer'));
    expect(status()).toBe('Type what you read.');
    fireEvent.change(field(), { target: { value: '3' } });
    fireEvent.click(button('Check answer'));
    expect(status()).toBe('Letters only.');
    expect(readProgress().items[itemId('receive', 'Q')].answered).toBe(3);

    fireEvent.change(field(), { target: { value: 'q' } });
    fireEvent.click(button('Check answer'));
    expect(status()).toBe('Correct.');
    expect(document.activeElement).toBe(document.querySelector('h3.ct-feedback'));
    expect(readProgress().items[itemId('receive', 'Q')]).toEqual({ answered: 4, correct: 1 });
    expect(cardMasteryPct(readProgress(), categoryById('semaphore')!)).toBe(25);
    fireEvent.click(button('See results'));
    expect(document.activeElement).toBe(document.querySelector('h1'));
  });

  it('Send: the figure follows the arms, and a wrong one is told right from wrong', () => {
    open('send', 'J');
    setArms(LETTERS.K);
    expect(figure().getAttribute('aria-label')).toBe(`Signaller: ${describePose(LETTERS.K)}`);
    expect(status()).toBe('');
    fireEvent.click(button('Check answer'));
    expect(status()).toBe('Incorrect. The answer is J.');
    expect(document.querySelector('.ct-feedbackbox')!.textContent).toContain('You sent K.');
    expect(readProgress().items[itemId('send', 'J')]).toEqual({ answered: 4, correct: 0 });
  });

  it('counts only the time spent answering', () => {
    open('send', 'R');
    setArms(LETTERS.R);
    tick(6000);
    fireEvent.click(button('Check answer'));
    tick(60000); // reading the feedback
    fireEvent.click(button('See results'));
    expect(document.querySelector('main, section')!.textContent).toContain('Letters a minute 10');
  });

  it('practice given sixty seconds ends on them', () => {
    drill();
    fireEvent.click(screen.getByRole('radio', { name: '60s' }));
    fireEvent.click(button('Start practice'));
    tick(59000);
    expect(prompt()).toBeTruthy();
    tick(1500);
    expect(document.querySelector('h1')!.textContent).toBe('0');
  });

  it('short words are two or three letters, sent one letter at a time', () => {
    drill();
    fireEvent.click(screen.getByRole('radio', { name: 'Send' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Short words' }));
    fireEvent.click(button('Start practice'));
    const word = prompt().querySelector('strong')!.textContent!;
    expect(word).toMatch(/^[A-Z]{2,3}$/);
    for (const letter of word) {
      setArms(LETTERS[letter]);
      fireEvent.click(button('Make this letter'));
    }
    expect(status()).toBe('Correct.');
    expect(Object.keys(readProgress().items).sort()).toEqual([...new Set(word)].map((l) => itemId('send', l)).sort());
  });
});

// Plays whichever exam side is on screen, perfectly.
function sendMessage() {
  const words = [...document.querySelectorAll('.ct-semwords > span')].map((w) => w.textContent!);
  const make = (pose: Pose, waved = false) => {
    setArms(pose);
    if (waved) fireEvent.click(screen.getByRole('checkbox', { name: 'Wave both flags' }));
    fireEvent.click(button('Make this signal'));
  };
  make(LETTERS.U, true);
  expect(status()).toBe(`Signal 1 sent. The receiver answers: ${describePose(LETTERS.K)}.`);
  for (const w of words) {
    for (const l of w) make(LETTERS[l]);
    make(INTERVAL);
  }
  make(LETTERS.A);
  make(LETTERS.R);
  return words;
}
function takeMessage() {
  tick(700);
  expect(figure().getAttribute('aria-label')).toMatch(/both flags waving/);
  fireEvent.click(button('Send K'));
  const words: string[] = [];
  for (const length of [2, 2, 2, 2, 3]) {
    let read = '';
    tick(600);
    for (let i = 0; i < length; i++) {
      const says = figure().getAttribute('aria-label')!.replace('Signaller: ', '');
      read += ALPHABET.find((l) => describePose(LETTERS[l]) === says);
      tick(3000);
    }
    expect(figure().getAttribute('aria-label')).toContain('crossed');
    fireEvent.change(field(), { target: { value: read } });
    fireEvent.click(button('Send C'));
    expect(document.activeElement).toBe(field());
    words.push(read);
  }
  fireEvent.click(button('Send R'));
  return words;
}

describe('the player', () => {
  it('never shows a glimpse of the next word when the last one is cut short', () => {
    const seen: string[] = [];
    let run = 0;
    let letters = 'AB';
    const Probe = () => {
      const { shown } = usePlayer(letterFrames(letters), 60, run);
      seen.push(letterOf(shown.pose) ?? 'rest');
      return null;
    };
    const { rerender } = render(<Probe />);
    tick(600);
    tick(1000);
    expect(seen.at(-1)).toBe('B');
    seen.length = 0;
    run = 1;
    letters = 'CD';
    rerender(<Probe />);
    expect(new Set(seen)).toEqual(new Set(['rest']));
    tick(600);
    expect(seen.at(-1)).toBe('C');
  });
});

describe('the exam is one T-19 message', () => {
  it('Send: eighteen points for a perfect one, with separate bests by chart', () => {
    drill();
    fireEvent.click(screen.getByRole('radio', { name: 'Send' }));
    fireEvent.click(button('Start exam'));
    expect(document.activeElement).toBe(prompt());
    tick(30000);
    const words = sendMessage();
    expect(words.map((w) => w.length)).toEqual([2, 2, 2, 2, 3]);
    expect(document.activeElement).toBe(document.querySelector('h1'));
    expect(document.querySelector('h1')!.textContent).toBe('18');
    const result = document.querySelector('section')!.textContent!;
    expect(result).toContain('letters 11 of 11, procedure 7 of 7, 0:30');
    expect(result).toContain('Letters a minute 22');
    expect(readBestScore('best:semaphore:send:message:exam:chart')).toBe(18);
    expect(readBestScore('best:semaphore:send:message:exam:chart:lpm')).toBe(22);
    expect(readBestScore('best:semaphore:send:message:exam:nochart')).toBe(0);
    fireEvent.click(button('Back to the menu'));
    const best = () => [...document.querySelectorAll('.ct-bests')].at(-1)!.textContent;
    expect(best()).toBe('Best: 18 of 18, 22 letters a minute');
    fireEvent.click(screen.getByRole('radio', { name: 'Hidden' }));
    expect(best()).toBe('Best: none yet');
  });

  it('Receive: read off the figure, with K, C and R in their places', () => {
    drill();
    fireEvent.click(button('Start exam'));
    const words = takeMessage();
    expect(document.querySelector('h1')!.textContent).toBe('18');
    expect([...document.querySelectorAll('tbody tr')].map((r) => r.textContent)).toEqual(
      words.map((w) => `${w}${w}Right`)
    );
  });

  it('from the topic it is one message each way', () => {
    drill({ start: { mode: 'exam', plan: DEFAULT_PLAN } });
    takeMessage();
    expect(document.activeElement).toBe(prompt());
    sendMessage();
    expect(document.querySelector('h1')!.textContent).toBe('36');
    expect(readProgress().cats.semaphore).toMatchObject({ answered: 22, correct: 22 });
  });
});

describe('in the app', () => {
  it('has one main and one h1, and axe finds nothing, from menu to result', async () => {
    vi.useRealTimers();
    render(<App />);
    fireEvent.click(button(/^Semaphore/));
    const check = async (where: string) => {
      expect(document.querySelectorAll('main'), where).toHaveLength(1);
      expect(document.querySelectorAll('h1'), where).toHaveLength(1);
      const r = await axe.run(document.body);
      expect(r.violations.map((v) => `${where}: ${v.id}`)).toEqual([]);
    };
    await check('menu');
    for (const way of ['Receive', 'Send']) {
      fireEvent.click(screen.getByRole('radio', { name: way }));
      fireEvent.click(button('Start practice'));
      await check(way);
      if (way === 'Receive') fireEvent.change(field(), { target: { value: 'A' } });
      fireEvent.click(button('Check answer'));
      await check(`${way} answered`);
      fireEvent.click(button('Finish'));
      await check('result');
      fireEvent.click(button('Back to the menu'));
      fireEvent.click(button('Start exam'));
      await check(`${way} exam`);
      fireEvent.click(button('Abandon'));
    }
  }, 20000);
});
