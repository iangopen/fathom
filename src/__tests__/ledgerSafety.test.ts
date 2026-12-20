/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as progress from '../lib/progress';
import { readProgress, recordAnswer, weakSpots, overallPct } from '../lib/progress';
import { cardMasteryPct, categoryById, itemsForCategory } from '../lib/syllabus';

// The ledger-safety session (2026-12), from the November audit's simulation
// (F-01, F-08, F-09). These were committed failing; they define done.

const KEY = 'nauticalmaster:charttable:progress';
const DROPPED = ['ds-02', 'ds-05', 'ds-06', 'ds-09', 'ds-11', 'ds-14', 'ds-15'];

const shapes = () => {
  const c = categoryById('shapes');
  if (!c) throw new Error('no shapes card');
  return c;
};
const shapeIds = () => itemsForCategory(shapes()).map((i) => i.id);

// Audit case A: each dropped id answered 1 of 4, ds-01 and ds-04 3 of 3.
function seedCaseA() {
  const items: Record<string, { answered: number; correct: number }> = {};
  for (const id of DROPPED) items[id] = { answered: 4, correct: 1 };
  items['ds-01'] = { answered: 3, correct: 3 };
  items['ds-04'] = { answered: 3, correct: 3 };
  localStorage.setItem(
    KEY,
    JSON.stringify({ cats: { shapes: { answered: 34, correct: 13, last: 1 } }, items, days: [] }),
  );
}

// Audit case B: only the dropped ids, 1 of 4 each.
function seedCaseB() {
  const items: Record<string, { answered: number; correct: number }> = {};
  for (const id of DROPPED) items[id] = { answered: 4, correct: 1 };
  localStorage.setItem(
    KEY,
    JSON.stringify({ cats: { shapes: { answered: 28, correct: 7, last: 1 } }, items, days: [] }),
  );
}

describe('history on retired ids (F-01)', () => {
  beforeEach(() => localStorage.clear());

  it('shows the dropped answers on the replacement questions and the right cards', () => {
    seedCaseA();
    const p = readProgress();
    expect(p.items['vt-01']).toEqual({ answered: 4, correct: 1 });
    expect(p.items['vt-05']).toEqual({ answered: 4, correct: 1 });
    expect(p.items['ds-04']).toEqual({ answered: 7, correct: 4 });
    expect(p.items['ds-01']).toEqual({ answered: 7, correct: 4 });
    // The card bar now agrees with the category tally and the hub.
    expect(cardMasteryPct(p, shapes())).toBe(38);
    expect(overallPct(p)).toBe(38);
    expect(cardMasteryPct(p, categoryById('types')!)).toBe(25);
  });

  it('lists the dropped questions in weak spots, under their replacements', () => {
    seedCaseA();
    const ids = weakSpots(readProgress(), shapeIds(), 20).map((w) => w.id);
    for (const id of ['vt-01', 'vt-02', 'vt-03', 'vt-04', 'vt-05']) expect(ids).toContain(id);
  });

  it('one right answer does not jump the Day shapes bar from 25% to 100%', () => {
    seedCaseB();
    expect(cardMasteryPct(readProgress(), shapes())).toBe(25);
    const after = recordAnswer('shapes', true, 'ds-01');
    // 8 right of 29 answered.
    expect(cardMasteryPct(after, shapes())).toBe(28);
  });
});

describe('silent loss (F-09)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('a corrupt ledger is backed up before it is replaced', () => {
    const corrupt = '{"cats":{"shapes":{"answered":3,';
    localStorage.setItem(KEY, corrupt);
    recordAnswer('shapes', true, 'ds-01');
    const backups = Object.keys(localStorage).filter((k) => k.startsWith(`${KEY}:backup:`));
    expect(backups.length).toBe(1);
    expect(localStorage.getItem(backups[0])).toBe(corrupt);
  });

  it('a quota error on write is reported, not swallowed', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    recordAnswer('shapes', true, 'ds-01');
    const failed = (progress as unknown as { ledgerSaveFailed?: () => boolean }).ledgerSaveFailed;
    expect(typeof failed).toBe('function');
    expect(failed?.()).toBe(true);
  });
});
