import { describe, expect, it } from 'vitest';
import {
  COLREGS_QUESTIONS,
  COLREGS_QUESTIONS_BY_CATEGORY,
  ColregsCategory,
} from '../drills/colregs/constants';

// Every question carries a level, and the counts are the ones reported when
// the bank was tagged. A new or re-tagged question changes a row here on
// purpose: that is the prompt to apply the criteria beside QuestionLevel
// rather than to copy the level of the question above it.
const COUNTS: Record<ColregsCategory, [number, number, number]> = {
  'navigation-lights': [15, 5, 13],
  'sound-signals': [3, 12, 1],
  'vessel-hierarchy': [3, 14, 3],
  'day-shapes': [4, 0, 5],
  'vessel-types': [5, 0, 1],
  'anchor-types': [5, 7, 1],
  'buoyage': [13, 5, 12],
  'chart-symbols': [12, 5, 0],
  'distress-signals': [13, 2, 9],
  'vhf-procedure': [5, 12, 0],
  'pfd-types': [9, 11, 10],
  'fire-safety': [8, 4, 0],
  'deck-seamanship': [20, 7, 0],
  'weather': [12, 11, 2],
  'tides': [13, 8, 0],
  'signal-flags': [19, 1, 0],
};

const countsOf = (questions: { level: number }[]) =>
  [1, 2, 3].map((level) => questions.filter((q) => q.level === level).length);

describe('question levels', () => {
  it('gives every question a level of 1, 2 or 3', () => {
    expect(COLREGS_QUESTIONS.filter((q) => ![1, 2, 3].includes(q.level)).map((q) => q.id)).toEqual([]);
  });

  it.each(Object.entries(COUNTS))('%s has the reported counts', (category, counts) => {
    expect(countsOf(COLREGS_QUESTIONS_BY_CATEGORY[category as ColregsCategory])).toEqual(counts);
  });

  it('covers every category and adds up to the bank', () => {
    expect(Object.keys(COUNTS).sort()).toEqual(Object.keys(COLREGS_QUESTIONS_BY_CATEGORY).sort());
    expect(countsOf(COLREGS_QUESTIONS)).toEqual([159, 104, 57]);
  });
});
