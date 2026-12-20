/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup, act } from '@testing-library/react';
import App from '../App';
import {
  readProgress,
  recordAnswer,
  ledgerSaveFailed,
  MAX_BACKUPS,
  LEDGER_VERSION,
} from '../lib/progress';
import { resetSaveNoticeForTests } from '../components/SaveNotice';

// Silent-loss paths (audit F-09).

const KEY = 'nauticalmaster:charttable:progress';
const backups = () => Object.keys(localStorage).filter((k) => k.startsWith(`${KEY}:backup:`)).sort();
const stored = () => JSON.parse(localStorage.getItem(KEY) ?? 'null');
const quota = () =>
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError');
  });

describe('ledger loss handling', () => {
  beforeEach(() => {
    localStorage.clear();
    resetSaveNoticeForTests();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
    // leave the module's save state clean for the next test
    recordAnswer('x', true);
    localStorage.clear();
  });

  it('a read alone never replaces an unparseable ledger', () => {
    localStorage.setItem(KEY, '{oops');
    readProgress();
    expect(localStorage.getItem(KEY)).toBe('{oops');
    expect(backups()).toEqual([]);
  });

  it('keeps at most three backups, newest last, and does not duplicate one', () => {
    for (let i = 0; i < 5; i += 1) {
      localStorage.setItem(KEY, `{broken ${i}`);
      recordAnswer('shapes', true, 'ds-01', Date.UTC(2026, 0, 1 + i));
    }
    expect(backups().length).toBe(MAX_BACKUPS);
    expect(localStorage.getItem(backups()[2])).toBe('{broken 4');
    expect(localStorage.getItem(backups()[0])).toBe('{broken 2');
  });

  it('a pre-migration ledger is backed up once before it is rewritten', () => {
    const v0 = JSON.stringify({ cats: {}, items: { 'ds-02': { answered: 2, correct: 0 } }, days: [] });
    localStorage.setItem(KEY, v0);
    readProgress();
    readProgress();
    expect(backups().map((k) => localStorage.getItem(k))).toEqual([v0]);
    expect(stored().version).toBe(LEDGER_VERSION);
  });

  it('keeps well-formed records for ids the app does not know', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ version: LEDGER_VERSION, cats: { future: { answered: 1, correct: 1, last: 2 } }, items: { 'zz-99': { answered: 3, correct: 1 } }, days: [] }),
    );
    recordAnswer('shapes', true, 'ds-01');
    expect(stored().items['zz-99']).toEqual({ answered: 3, correct: 1 });
    expect(stored().cats.future).toEqual({ answered: 1, correct: 1, last: 2 });
  });

  it('repairs a tally with a broken timestamp instead of dropping it (audit case D)', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ cats: { shapes: { answered: 5, correct: 2, last: null } }, items: {}, days: [] }),
    );
    recordAnswer('x', true);
    expect(stored().cats.shapes).toEqual({ answered: 5, correct: 2, last: 0 });
    expect(backups().length).toBe(1);
  });

  it('still rejects hostile values, and never writes them back', () => {
    localStorage.setItem(
      KEY,
      '{"cats":{"__proto__":{"answered":1,"correct":1,"last":1}},"items":{"__proto__":{"answered":9,"correct":0},"nl-01":{"answered":1,"correct":5}}}',
    );
    recordAnswer('x', true);
    const raw = localStorage.getItem(KEY) ?? '';
    expect(raw).not.toContain('__proto__');
    expect(stored().items['nl-01']).toBeUndefined();
  });

  it('does not overwrite the ledger if its backup cannot be written', () => {
    localStorage.setItem(KEY, '{corrupt');
    const real = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if (k.includes(':backup:')) throw new DOMException('full', 'QuotaExceededError');
      real.call(this, k, v);
    });
    recordAnswer('shapes', true, 'ds-01');
    expect(localStorage.getItem(KEY)).toBe('{corrupt');
    expect(ledgerSaveFailed()).toBe(true);
  });

  it('a later successful save clears the failure', () => {
    const spy = quota();
    recordAnswer('x', true);
    expect(ledgerSaveFailed()).toBe(true);
    spy.mockRestore();
    recordAnswer('x', true);
    expect(ledgerSaveFailed()).toBe(false);
  });

  it('shows the save notice once per session', () => {
    render(<App />);
    const text = /isn.t being saved/i;
    expect(screen.queryByText(text)).toBeNull();
    const spy = quota();
    act(() => void recordAnswer('x', true));
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeTruthy();
    act(() => screen.getByRole('button', { name: 'Dismiss' }).click());
    expect(screen.queryByText(text)).toBeNull();
    // recovers, fails again: not shown a second time this session
    spy.mockRestore();
    act(() => void recordAnswer('x', true));
    quota();
    act(() => void recordAnswer('x', true));
    expect(screen.queryByText(text)).toBeNull();
  });
});
