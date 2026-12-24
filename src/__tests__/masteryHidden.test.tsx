/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import App from '../App';
import { MASTERY_SHOWN } from '../lib/features';

// Mastery is hidden behind MASTERY_SHOWN. The files that mock it hold the page
// itself; this one uses the real constant and looks for a way there.

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(cleanup);

const buttons = () => [...document.querySelectorAll<HTMLElement>('button, a[href], [role="link"]')];
const where = () => `${document.querySelector('h1')?.textContent} | ${document.querySelector('nav')?.textContent ?? ''}`;

function goTo(path: readonly number[]) {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  render(<App />);
  for (const i of path) fireEvent.click(buttons()[i]);
}

describe('while Mastery is hidden', () => {
  it('the constant is off', () => expect(MASTERY_SHOWN).toBe(false));

  it('nothing on any screen two clicks deep names it or leads to it', () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x'); // the CSV export
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const seen = new Set<string>();
    const look = (path: readonly number[]) => {
      const here = where();
      // Every word and every accessible name and hint.
      const words = document.body.cloneNode(true) as HTMLElement;
      words.querySelectorAll('style').forEach((s) => s.remove());
      const named = [...document.querySelectorAll('[aria-label], [title]')].map((e) => `${e.getAttribute('aria-label')} ${e.getAttribute('title')}`);
      expect(`${words.textContent} ${named.join(' ')}`, `${here} at ${path}`).not.toMatch(/mastery|syllabus/i);
      // The topic screens are the other half of the library.
      expect(document.querySelector('.ct-hub-intro, .ct-card:not(.ct-game):not(.ct-quiz)'), here).toBeNull();
    };
    const walk = (path: number[]) => {
      goTo(path);
      look(path);
      const here = where();
      if (seen.has(here) || path.length === 2) return;
      seen.add(here);
      for (let i = 0, n = buttons().length; i < n; i++) walk([...path, i]);
    };
    walk([]);
    // The front page, 11 drills, 4 quizzes, About and Settings, each opened.
    expect(seen.size).toBe(18);
    vi.restoreAllMocks();
  }, 120000);

  it('turning the constant on brings the button, the page and the mention back', async () => {
    vi.resetModules();
    vi.doMock('../lib/features', () => ({ MASTERY_SHOWN: true }));
    const { default: Shown } = await import('../App');
    render(<Shown />);
    expect(document.querySelector('main')!.textContent).toContain('Mastery has the whole syllabus');
    fireEvent.click(document.querySelector('.ct-topbar [aria-label="Mastery"]')!);
    expect(document.querySelector('h1')!.textContent).toBe('Mastery');
    expect(document.querySelectorAll('main .ct-card').length).toBeGreaterThan(0);
    vi.doUnmock('../lib/features');
  });
});
