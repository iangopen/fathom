import { describe, it, expect } from 'vitest';
import { COLREGS_QUESTIONS, COLREGS_QUESTIONS_BY_CATEGORY, ColregsCategory } from '../drills/colregs/constants';

// Picking the longest option must not be a way to pass (audit F-05). When this
// was measured, the right answer was the single longest option in 149 of 320
// questions, so a player who knew nothing scored about 47%.
//
// Held for the categories that have been reviewed. The other ten are the next
// session's: add each here as it is done.
const REVIEWED: ColregsCategory[] = [
  'vessel-hierarchy',
  'navigation-lights',
  'vessel-types',
  'day-shapes',
  'sound-signals',
  'buoyage',
];

const MAX_RATIO = 1.25;
const MAX_LONGEST_SHARE = 0.35;
// The same giveaway the other way round.
const MAX_SHORTEST_SHARE = 0.25;

const questions = REVIEWED.flatMap((c) => COLREGS_QUESTIONS_BY_CATEGORY[c]);
const wrongLengths = (q: (typeof questions)[number]) =>
  q.options.filter((o) => o !== q.correctAnswer).map((o) => o.length);
const longest = (q: (typeof questions)[number]) => q.correctAnswer.length > Math.max(...wrongLengths(q));
const shortest = (q: (typeof questions)[number]) => q.correctAnswer.length < Math.min(...wrongLengths(q));

describe('answer length', () => {
  it('checks the 114 questions of the six reviewed categories', () => {
    expect(questions).toHaveLength(114);
    expect(questions.length).toBeLessThan(COLREGS_QUESTIONS.length);
  });

  it(`no right answer is over ${MAX_RATIO} times its longest wrong option`, () => {
    const over = questions
      .map((q) => ({ id: q.id, ratio: q.correctAnswer.length / Math.max(...wrongLengths(q)) }))
      .filter(({ ratio }) => ratio > MAX_RATIO);
    expect(over).toEqual([]);
  });

  it('the right answer is the single longest option in no more than 35% of them', () => {
    expect(questions.filter(longest).length / questions.length).toBeLessThanOrEqual(MAX_LONGEST_SHARE);
  });

  it('nor the single shortest in more than a quarter', () => {
    expect(questions.filter(shortest).length / questions.length).toBeLessThanOrEqual(MAX_SHORTEST_SHARE);
  });
});
