import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Chart } from '../drills/semaphore/Chart';
import { Signaller } from '../drills/semaphore/Signaller';
import {
  ALPHABET, ATTENTION, INTERVAL, LETTERS, MESSAGE_LETTERS, MESSAGE_PROCEDURE, Made, Mark,
  SEMAPHORE_ITEMS, describePose, expectedReplies, judge, letterOf, lettersPerMinute, matches,
  messageSteps, randomMessage, samePose, scoreReceive, scoreSend,
} from '../drills/semaphore/table';

const still = (letter: string): Made => ({ pose: LETTERS[letter], waved: false });
const interval: Made = { pose: INTERVAL, waved: false };
const attention: Made = { pose: ATTENTION, waved: true };
const turns = (svg: string) => [...svg.matchAll(/rotate\((-?\d+)\)" data-arm="(\w+)"/g)].map((m) => [m[2], +m[1]]);

describe('the semaphore table', () => {
  // Read off the drawings on p. 97 of the Sea Scout Manual, 12th ed., as the
  // reader sees them.
  it('has A, J, R, the interval and attention as the Manual draws them', () => {
    expect(describePose(LETTERS.A)).toBe('right arm low; left arm straight down');
    expect(describePose(LETTERS.J)).toBe('right arm straight up; left arm straight out');
    expect(describePose(LETTERS.R)).toBe('right arm straight out; left arm straight out');
    expect(describePose(INTERVAL)).toBe('both flags down in front, crossed');
    expect(describePose(ATTENTION, true)).toBe('both flags waving; right arm high; left arm high');
  });

  // Every letter as the same page shows it, by eye: the two clock-eighths, from
  // straight down, clockwise. Kept apart from the table's arms on purpose.
  it('has all 26 as the chart shows them', () => {
    const seen =
      'A01 B02 C03 D04 E05 F06 G07 H12 I13 J46 K14 L15 M16 N17 O23 P24 Q25 R26 S27 T34 U35 V47 W56 X57 Y36 Z67';
    expect(
      ALPHABET.map((l) => l + [LETTERS[l].right, LETTERS[l].left].sort().join('')).join(' ')
    ).toBe(seen);
  });

  it('gives every letter its own pair of positions', () => {
    const pairs = ALPHABET.map((l) => [LETTERS[l].right, LETTERS[l].left].sort().join());
    expect(ALPHABET.join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    expect(new Set(pairs).size).toBe(26);
    expect(letterOf(INTERVAL)).toBeNull();
  });

  it.each(ALPHABET)('%s: the figure, the chart and the answer key agree', (letter) => {
    const pose = LETTERS[letter];
    const drawn = [['right', pose.right * 45], ['left', pose.left * 45]];
    const figure = renderToStaticMarkup(React.createElement(Signaller, { pose }));
    expect(turns(figure)).toEqual(drawn);
    expect(figure).toContain(`aria-label="Signaller: ${describePose(pose)}"`);
    const chart = renderToStaticMarkup(React.createElement(Chart));
    const entry = chart.split('<li ').find((li) => li.startsWith(`data-letter="${letter}"`))!;
    expect(turns(entry)).toEqual(drawn);
    expect(entry).toContain(`<strong>${letter}</strong>`);
    expect(entry).toContain(describePose(pose));
    expect(letterOf(pose)).toBe(letter);
    // Which arm is which cannot be seen, so the mirror of the arms is right too.
    expect(letterOf({ right: pose.left, left: pose.right })).toBe(letter);
    expect(ALPHABET.filter((l) => samePose(LETTERS[l], pose))).toEqual([letter]);
  });

  it('keys 52 ledger items', () => {
    expect(new Set(SEMAPHORE_ITEMS.map((i) => i.id)).size).toBe(52);
    expect(SEMAPHORE_ITEMS.every((i) => /^semaphore:(receive|send):[A-Z]$/.test(i.id))).toBe(true);
  });
});

describe('a T-19 message', () => {
  const words = ['TL', 'GH', 'AO', 'WN', 'TET'];
  const play = (signals: Made[]) => {
    const steps = messageSteps(words);
    const marks: Mark[] = [];
    for (const s of signals) if (marks.length < steps.length) marks.push(...judge(steps, marks.length, s));
    expect(marks).toHaveLength(steps.length);
    return scoreSend(words, marks, 60000);
  };
  const perfect = [attention, ...words.flatMap((w) => [...[...w].map(still), interval]), still('A'), still('R')];

  it('has the event shape, and no letter twice running', () => {
    for (let i = 0; i < 300; i++) {
      const m = randomMessage();
      expect(m.map((w) => w.length)).toEqual([2, 2, 2, 2, 3]);
      expect(m.join(' ')).not.toMatch(/([A-Z])\1/);
    }
  });

  it('splits the fourteen procedure points between the two sides', () => {
    expect(MESSAGE_PROCEDURE * 2).toBe(14);
    expect(MESSAGE_LETTERS).toBe(11);
    expect(expectedReplies(words)).toEqual(['K', 'C', 'C', 'C', 'C', 'C', 'R']);
  });

  it('scores a perfect send in full', () => {
    expect(play(perfect)).toMatchObject({ letters: 11, procedure: 7, got: words });
  });

  it('charges a skipped signal once, and nothing after it', () => {
    expect(play(perfect.slice(1))).toMatchObject({ letters: 11, procedure: 6 });
    expect(play(perfect.filter((_, i) => i !== 3))).toMatchObject({ letters: 11, procedure: 6 });
    // The last letter of the first word left out.
    expect(play(perfect.filter((_, i) => i !== 2))).toMatchObject({ letters: 10, procedure: 7, got: ['T-', 'GH', 'AO', 'WN', 'TET'] });
  });

  it('takes a wrong letter as wrong, and AR only whole', () => {
    expect(play(perfect.map((s, i) => (i === 1 ? still('B') : s)))).toMatchObject({ letters: 10, procedure: 7, got: ['BL', 'GH', 'AO', 'WN', 'TET'] });
    expect(play([...perfect.slice(0, -1), still('B')])).toMatchObject({ letters: 11, procedure: 6 });
  });

  it('takes attention as the Manual waves it or as a waved J, and only waved', () => {
    const [first] = messageSteps(words);
    expect(matches(first, attention)).toBe(true);
    expect(matches(first, { pose: LETTERS.J, waved: true })).toBe(true);
    expect(matches(first, still('J'))).toBe(false);
    expect(matches(first, still('U'))).toBe(false);
  });

  it('scores a received message by position, and the replies in order', () => {
    const r = scoreReceive(words, ['TL', 'G', 'OA', 'WN', 'TET'], ['K', 'C', 'C', 'R', 'C', 'C', 'R'], 30000);
    expect(r).toMatchObject({ letters: 8, procedure: 6 });
    expect(lettersPerMinute(r.letters, r.ms)).toBe(16);
  });
});
