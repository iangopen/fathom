/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, screen, fireEvent } from '@testing-library/react';
import App from '../App';
import { readProgress, recordAnswer, weakSpots, masteryPct } from '../lib/progress';
import { readPrefs, DEFAULT_PREFS } from '../lib/prefs';

// Mastery is hidden for now (lib/features.ts); this file walks it.
vi.mock('../lib/features', () => ({ MASTERY_SHOWN: true }));

// Security session (2026-12): localStorage is the only input this app reads
// that a person (or another script on the origin) can hand-craft. Whatever is
// stored there must never blank the app, and keys such as __proto__ in stored
// JSON must never reach an object's prototype.

const PROGRESS = 'nauticalmaster:charttable:progress';
const PREFS = 'nauticalmaster:charttable:prefs';

const HOSTILE: string[] = [
  '{',
  'null',
  '"a string"',
  '[]',
  '42',
  '{"cats":"x","items":7,"days":"y"}',
  '{"cats":{"__proto__":{"answered":1,"correct":1,"last":1}},"items":{"__proto__":{"answered":9,"correct":0}}}',
  '{"cats":{"constructor":{"answered":1,"correct":1,"last":1}},"items":{"prototype":{"answered":2,"correct":0}}}',
  '{"items":{"nl-01":{"answered":-5,"correct":1e308}},"cats":{"nav-lights":{"answered":1e309,"correct":-1,"last":"x"}}}',
  '{"days":[1,null,{},"2026-01-01"]}',
];

describe('hostile localStorage values', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => cleanup());

  it.each(HOSTILE)('the welcome and Mastery pages still render with progress = %s', (raw) => {
    localStorage.setItem(PROGRESS, raw);
    localStorage.setItem(PREFS, raw);
    render(<App />);
    expect(screen.getAllByText(/FATHOM/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'Welcome to Fathom' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Mastery' }));
    expect(screen.getByRole('heading', { name: 'The syllabus' })).toBeTruthy();
  });

  it('a __proto__ key in the ledger never becomes a prototype', () => {
    localStorage.setItem(
      PROGRESS,
      '{"cats":{"__proto__":{"answered":1,"correct":1,"last":1}},"items":{"__proto__":{"answered":9,"correct":0},"constructor":{"answered":3,"correct":0}}}',
    );
    const p = readProgress();
    expect(Object.getPrototypeOf(p.items)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(p.cats)).toBe(Object.prototype);
    expect(Object.keys(p.items)).toEqual([]);
    expect(Object.keys(p.cats)).toEqual([]);
    expect(({} as Record<string, unknown>).answered).toBeUndefined();
    // and recording on top of it still works from a clean record
    recordAnswer('nav-lights', true, 'nl-01');
    expect(readProgress().items['nl-01']).toEqual({ answered: 1, correct: 1 });
  });

  it('nonsense counts are dropped rather than producing impossible figures', () => {
    localStorage.setItem(
      PROGRESS,
      '{"items":{"nl-01":{"answered":-5,"correct":1e308},"nl-02":{"answered":2,"correct":9}},"cats":{"nav-lights":{"answered":4,"correct":-1,"last":0}}}',
    );
    const p = readProgress();
    expect(p.items).toEqual({});
    expect(p.cats).toEqual({});
    expect(weakSpots(p, ['nl-01', 'nl-02'])).toEqual([]);
    expect(masteryPct(p, 'nav-lights')).toBe(0);
  });

  it('prefs ignore a __proto__ key', () => {
    localStorage.setItem(PREFS, '{"__proto__":{"theme":"light"},"colorblind":true}');
    const prefs = readPrefs();
    expect(prefs.theme).toBe(DEFAULT_PREFS.theme);
    expect(prefs.colorblind).toBe(true);
  });
});
