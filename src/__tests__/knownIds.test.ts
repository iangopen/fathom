import { describe, it, expect } from 'vitest';
import { COLREGS_QUESTIONS } from '../drills/colregs/constants';
import { KNOWN_QUESTION_IDS } from '../drills/colregs/knownQuestionIds';
import { ID_ALIASES, resolveQuestionId } from '../drills/colregs/idAliases';
import { mergeAliasedItems } from '../lib/progress';

// The guard that makes reshaping the bank safe: no question id may ever leave
// the bank without an alias, or a crew member's history on it is orphaned
// (audit F-01). KNOWN_QUESTION_IDS is append-only, seeded once from git
// history. A new question must be added to it; a retired one must stay in it
// and gain an alias.

const bank = new Set(COLREGS_QUESTIONS.map((q) => q.id));
const known = new Set(KNOWN_QUESTION_IDS);
const aliased = new Set(Object.keys(ID_ALIASES));

describe('every question id that ever existed is accounted for', () => {
  it('the known list has no duplicates', () => {
    expect(known.size).toBe(KNOWN_QUESTION_IDS.length);
  });

  it('every id in the bank is in the known list (add new ids to knownQuestionIds.ts)', () => {
    const missing = [...bank].filter((id) => !known.has(id));
    expect(missing).toEqual([]);
  });

  it('every known id is either in the bank or aliased (retiring an id needs an alias)', () => {
    const orphaned = [...known].filter((id) => !bank.has(id) && !aliased.has(id));
    expect(orphaned).toEqual([]);
  });

  it('every alias is a known id that has left the bank', () => {
    for (const id of aliased) {
      expect(known.has(id), `${id} is not a known id`).toBe(true);
      expect(bank.has(id), `${id} is aliased but still in the bank`).toBe(false);
    }
  });

  it('every alias resolves to a question in the bank, with no cycles', () => {
    for (const id of aliased) {
      const target = resolveQuestionId(id);
      expect(bank.has(target), `${id} -> ${target} is not in the bank`).toBe(true);
    }
  });
});

describe('mergeAliasedItems', () => {
  it('sums the retired tally into its replacement and removes the retired key', () => {
    const out = mergeAliasedItems({
      items: { 'ds-02': { answered: 4, correct: 1 }, 'vt-01': { answered: 2, correct: 2 } },
    });
    expect(out.items).toEqual({ 'vt-01': { answered: 6, correct: 3 } });
  });

  it('keeps the later last-seen time when either record carries one', () => {
    const out = mergeAliasedItems({
      items: { 'ds-02': { answered: 1, correct: 0, last: 900 }, 'vt-01': { answered: 1, correct: 1, last: 100 } },
    });
    expect(out.items).toEqual({ 'vt-01': { answered: 2, correct: 1, last: 900 } });
  });

  it('is idempotent', () => {
    const once = mergeAliasedItems({ items: { 'ds-11': { answered: 3, correct: 1 } } });
    expect(mergeAliasedItems(once)).toEqual(once);
  });

  it('leaves a record it cannot merge safely under its own id', () => {
    const out = mergeAliasedItems({
      items: { 'ds-02': { answered: 4, correct: 1 }, 'vt-01': { answered: 'x' } },
    });
    expect(out.items).toEqual({ 'vt-01': { answered: 'x' }, 'ds-02': { answered: 4, correct: 1 } });
  });

  it('never copies a __proto__ key', () => {
    const out = mergeAliasedItems(
      JSON.parse('{"items":{"__proto__":{"answered":1,"correct":1},"ds-02":{"answered":1,"correct":1}}}'),
    );
    expect(Object.getPrototypeOf(out.items)).toBe(Object.prototype);
    expect(Object.keys(out.items as object)).toEqual(['vt-01']);
  });
});
