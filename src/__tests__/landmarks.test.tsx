/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, render, cleanup, screen, fireEvent, within } from '@testing-library/react';
import axe from 'axe-core';
import App from '../App';
import { recordAnswer } from '../lib/progress';
import { resetSaveNoticeForTests } from '../components/SaveNotice';

// Mastery is hidden for now (lib/features.ts); this file walks it.
vi.mock('../lib/features', () => ({ MASTERY_SHOWN: true }));

// Audit F-04. Every route, through the real shell: one main, one h1 with text,
// the masthead a banner, the trail a labelled nav, and nothing outside a
// landmark.

const click = (name: string | RegExp) => fireEvent.click(screen.getAllByRole('button', { name })[0]);
const top = (label: string) =>
  fireEvent.click(document.querySelector(`.ct-topbar [aria-label="${label}"]`)!);

async function check(where: string, title: string) {
  expect(document.querySelectorAll('main, [role="main"]'), where).toHaveLength(1);
  const h1s = document.querySelectorAll('h1');
  expect(h1s, where).toHaveLength(1);
  expect(h1s[0].textContent, where).toBe(title);
  expect(document.querySelector('main')!.contains(h1s[0]), where).toBe(true);
  expect(screen.getAllByRole('banner'), where).toHaveLength(1);
  // The welcome page is the one screen with nowhere above it, so no trail.
  expect(screen.queryAllByRole('navigation', { name: 'Breadcrumb' }), where).toHaveLength(
    title === 'Welcome to Fathom' ? 0 : 1
  );
  // axe judges `region` in jsdom but reports landmark-one-main and
  // page-has-heading-one as incomplete there, so those are counted above.
  const result = await axe.run(document, { runOnly: ['region', 'landmark-no-duplicate-main'] });
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join()}`), where).toEqual([]);
  expect(result.incomplete, where).toEqual([]);
  expect(result.passes.map((p) => p.id).sort(), where).toEqual(['landmark-no-duplicate-main', 'region']);
}

describe('every route has one main, one h1 and nothing outside a landmark', () => {
  beforeEach(() => {
    localStorage.clear();
    resetSaveNoticeForTests();
    render(<App />);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it('welcome, Mastery, a section, a category', async () => {
    await check('welcome', 'Welcome to Fathom');
    top('Mastery');
    await check('mastery', 'Mastery');
    click(/^Rules of the road/);
    await check('section', 'Rules of the road');
    click(/^Day shapes/);
    await check('category', 'Day shapes');
  });

  it('Mastery and a category, under each competition', async () => {
    top('Mastery');
    for (const name of ['AMR', 'Rendezvous']) {
      click(name);
      await check(`mastery, ${name}`, 'Mastery');
      click(/^Day shapes/);
      await check(`category, ${name}`, 'Day shapes');
      top('Mastery');
    }
  });

  it('About, the credits, Settings', async () => {
    top('About Fathom');
    await check('about', 'About Fathom');
    click('See the full photo credits');
    await check('credits', 'Photo credits');
    top('Settings');
    await check('settings', document.querySelector('h1')!.textContent!);
  });

  it('the colregs drill: menu, question, answered, result', async () => {
    top('Mastery');
    click('All rules of the road');
    await check('menu', 'All rules of the road');
    click(/^Practice/);
    await check('question', 'All rules of the road');
    // The h1 is not the focus target: the prompt still is.
    expect(document.activeElement).toBe(document.querySelector('h2'));
    fireEvent.click(document.querySelector('.ct-option')!);
    await check('answered', 'All rules of the road');
    click(/^Abandon/);
    await check('result', document.querySelector('h1')!.textContent!);
  });

  it('the compass games: menu, round, answered', async () => {
    for (const title of ['Compass bearings', 'Relative bearings']) {
      click(new RegExp(`^${title}`));
      await check(`${title} menu`, title);
      click('Start practice');
      await check(`${title} round`, title);
      expect(document.activeElement).toBe(document.querySelector('h2'));
      click(/^Point 3 of 32/);
      await check(`${title} answered`, title);
      fireEvent.click(
        within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByRole('button', { name: 'Fathom' })
      );
    }
  });

  it('a picture drill: menu, question, answered, result', async () => {
    click(/^Distress signals/);
    await check('menu', 'Distress signals');
    click('Start practice');
    await check('question', 'Distress signals');
    expect(document.activeElement).toBe(document.querySelector('h2'));
    for (let i = 0; i < 9; i++) {
      fireEvent.click(document.querySelector('.ct-option')!);
      if (i === 0) await check('answered', 'Distress signals');
      click(/^(Next question|See results)$/);
    }
    await check('result', document.querySelector('h1')!.textContent!);
  });

  it('with the save notice showing', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    act(() => void recordAnswer('x', true));
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeTruthy();
    await check('save notice', 'Welcome to Fathom');
  });
});
