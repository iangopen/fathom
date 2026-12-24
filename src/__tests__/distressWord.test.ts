import { describe, it, expect } from 'vitest';
import { COLREGS_QUESTIONS_BY_CATEGORY } from '../drills/colregs/constants';

// In the distress topic the word "distress" used to sit in the right answer
// alone (audit F-06), so a player could pick it out without knowing a signal.
// It may be in no option, or in two or more. In exactly one it gives something
// away: the answer if it is the right one, a wrong option if it is not.
describe('the word "distress" in the distress questions', () => {
  const questions = COLREGS_QUESTIONS_BY_CATEGORY['distress-signals'];

  it('is in no option, or in at least two', () => {
    expect(questions).toHaveLength(24);
    const alone = questions
      .filter((q) => q.options.filter((o) => /distress/i.test(o)).length === 1)
      .map((q) => q.id);
    expect(alone).toEqual([]);
  });
});
