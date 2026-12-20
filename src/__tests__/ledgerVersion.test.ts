/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readProgress, recordAnswer, LEDGER_VERSION, MIGRATIONS, migrate } from '../lib/progress';

// The ledger version and migration runner (audit F-08).

const KEY = 'nauticalmaster:charttable:progress';
const stored = () => JSON.parse(localStorage.getItem(KEY) ?? 'null');
const V0 = JSON.stringify({
  cats: { lights: { answered: 2, correct: 1, last: 5 } },
  items: { 'nl-01': { answered: 2, correct: 1 } },
  days: ['2026-10-01'],
});

describe('ledger version', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('has one migration per version', () => {
    expect(LEDGER_VERSION).toBe(MIGRATIONS.length);
    expect(LEDGER_VERSION).toBeGreaterThanOrEqual(1);
  });

  it('a ledger with no version is version 0 and is migrated and stamped on read', () => {
    localStorage.setItem(KEY, V0);
    const p = readProgress();
    expect(p.items['nl-01']).toEqual({ answered: 2, correct: 1 });
    expect(stored().version).toBe(LEDGER_VERSION);
    expect(stored().cats.lights).toEqual({ answered: 2, correct: 1, last: 5 });
  });

  it('migrates once: a current ledger is not rewritten on read', () => {
    localStorage.setItem(KEY, V0);
    readProgress();
    const spy = vi.spyOn(Storage.prototype, 'setItem');
    readProgress();
    readProgress();
    expect(spy).not.toHaveBeenCalledWith(KEY, expect.anything());
  });

  it('the stored version advances only after the migrated ledger is written', () => {
    localStorage.setItem(KEY, V0);
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const p = readProgress();
    expect(p.items['nl-01']).toEqual({ answered: 2, correct: 1 });
    expect(localStorage.getItem(KEY)).toBe(V0);
    spy.mockRestore();
    readProgress();
    expect(stored().version).toBe(LEDGER_VERSION);
  });

  it('runs the migrations in order from the stored version', () => {
    const seen: number[] = [];
    const original = [...MIGRATIONS];
    const list = MIGRATIONS as Array<(l: Record<string, unknown>) => Record<string, unknown>>;
    list.forEach((m, i) => {
      list[i] = (l) => {
        seen.push(i);
        return m(l);
      };
    });
    try {
      migrate({ version: 0 });
      expect(seen).toEqual(original.map((_, i) => i));
      seen.length = 0;
      migrate({ version: LEDGER_VERSION });
      expect(seen).toEqual([]);
    } finally {
      original.forEach((m, i) => (list[i] = m));
    }
  });

  it('every write carries the version', () => {
    recordAnswer('lights', true, 'nl-01');
    expect(stored().version).toBe(LEDGER_VERSION);
  });
});
