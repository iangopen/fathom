import { describe, it, expect } from 'vitest';
import { COLREGS_QUESTIONS, COLREGS_QUESTIONS_BY_CATEGORY } from '../drills/colregs/constants';

// Picking the longest option must not be a way to pass (audit F-05). When this
// was first measured, the right answer was the single longest option in 149 of
// 320 questions, so a player who knew nothing scored about 47%.
//
// Held for the whole bank and for each category by itself, since a topic run
// or a picture drill asks only its own.
const MAX_RATIO = 1.25;
const MAX_LONGEST_SHARE = 0.35;
// The same giveaway the other way round.
const MAX_SHORTEST_SHARE = 0.25;

type Question = (typeof COLREGS_QUESTIONS)[number];
const wrongLengths = (q: Question) => q.options.filter((o) => o !== q.correctAnswer).map((o) => o.length);
const longest = (q: Question) => q.correctAnswer.length > Math.max(...wrongLengths(q));
const shortest = (q: Question) => q.correctAnswer.length < Math.min(...wrongLengths(q));

const groups: [string, Question[]][] = [
  ['the whole bank', COLREGS_QUESTIONS],
  ...Object.entries(COLREGS_QUESTIONS_BY_CATEGORY),
];

describe('answer length', () => {
  it('checks all 320 questions, in sixteen categories', () => {
    expect(COLREGS_QUESTIONS).toHaveLength(320);
    expect(groups).toHaveLength(17);
    expect(groups.slice(1).flatMap(([, qs]) => qs)).toHaveLength(320);
  });

  it(`no right answer is over ${MAX_RATIO} times its longest wrong option`, () => {
    const over = COLREGS_QUESTIONS
      .map((q) => ({ id: q.id, ratio: q.correctAnswer.length / Math.max(...wrongLengths(q)) }))
      .filter(({ ratio }) => ratio > MAX_RATIO);
    expect(over).toEqual([]);
  });

  it.each(groups)('%s: the right answer is the single longest option in no more than 35%', (_, qs) => {
    expect(qs.filter(longest).length / qs.length).toBeLessThanOrEqual(MAX_LONGEST_SHARE);
  });

  it.each(groups)('%s: nor the single shortest in more than a quarter', (_, qs) => {
    expect(qs.filter(shortest).length / qs.length).toBeLessThanOrEqual(MAX_SHORTEST_SHARE);
  });
});
