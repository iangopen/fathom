/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup, act } from '@testing-library/react';
import App from '../App';
import { readProgress, recordAnswer } from '../lib/progress';

// Mastery is hidden for now (lib/features.ts); this file walks it.
vi.mock('../lib/features', () => ({ MASTERY_SHOWN: true }));

// Two open tabs share one localStorage. Tab A is this module and its
// rendered App; tab B is simulated the way a browser delivers it: B's write
// lands in storage, then A receives a 'storage' event (never fired in the
// writing tab itself).

const KEY = 'nauticalmaster:charttable:progress';

function tabBRecords(categoryId: string, itemId: string, correct: boolean) {
  const cur = JSON.parse(localStorage.getItem(KEY) ?? '{"cats":{},"items":{},"days":[]}');
  const c = cur.cats[categoryId] ?? { answered: 0, correct: 0, last: 0 };
  const i = cur.items[itemId] ?? { answered: 0, correct: 0 };
  cur.cats[categoryId] = { answered: c.answered + 1, correct: c.correct + (correct ? 1 : 0), last: Date.now() };
  cur.items[itemId] = { answered: i.answered + 1, correct: i.correct + (correct ? 1 : 0) };
  const oldValue = localStorage.getItem(KEY);
  const newValue = JSON.stringify(cur);
  localStorage.setItem(KEY, newValue);
  window.dispatchEvent(new StorageEvent('storage', { key: KEY, oldValue, newValue }));
}

const drilled = () => screen.getByText('Drilled').querySelector('strong')?.textContent;

describe('two tabs', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => cleanup());

  it("neither tab's answers overwrite the other's", () => {
    // A has the ledger open and has already read it.
    recordAnswer('lights', true, 'nl-01');
    expect(readProgress().items['nl-01']).toEqual({ answered: 1, correct: 1 });
    // B answers twice meanwhile.
    tabBRecords('lights', 'nl-02', false);
    tabBRecords('shapes', 'ds-01', true);
    // A answers again: B's answers must survive.
    recordAnswer('lights', false, 'nl-01');
    const p = readProgress();
    expect(p.items['nl-01']).toEqual({ answered: 2, correct: 1 });
    expect(p.items['nl-02']).toEqual({ answered: 1, correct: 0 });
    expect(p.items['ds-01']).toEqual({ answered: 1, correct: 1 });
    expect(p.cats.lights.answered).toBe(3);
    expect(p.cats.shapes.answered).toBe(1);
  });

  it("the Mastery page picks up the other tab's answers from the storage event", () => {
    render(<App />);
    act(() => screen.getByRole('button', { name: 'Mastery' }).click());
    expect(drilled()).toBe('0');
    act(() => tabBRecords('lights', 'nl-02', true));
    expect(drilled()).toBe('1');
    act(() => {
      localStorage.clear();
      window.dispatchEvent(new StorageEvent('storage', { key: null }));
    });
    expect(drilled()).toBe('0');
  });
});
