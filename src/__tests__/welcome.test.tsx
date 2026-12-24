/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, screen, fireEvent, within } from '@testing-library/react';
import App from '../App';
import { TILES } from '../lib/games';
import { DRILLS } from '../drills';
import { QUIZZES } from '../lib/quizzes';
import { sections } from '../lib/syllabus';
import { COMPASS_POINTS, RELATIVE_POINTS } from '../drills/compass/constants';

// Mastery is hidden for now (lib/features.ts); this file walks it.
vi.mock('../lib/features', () => ({ MASTERY_SHOWN: true }));

// The welcome page is the first screen; the syllabus lives on Mastery.

const trail = () => screen.getByRole('navigation', { name: 'Breadcrumb' });
const steps = () => trail().textContent!.split('/');
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const step = (name: string) => fireEvent.click(within(trail()).getByRole('button', { name }));
const h1 = () => screen.getByRole('heading', { level: 1 }).textContent;

describe('the welcome page and the trail', () => {
  beforeEach(() => {
    localStorage.clear();
    render(<App />);
  });
  afterEach(() => cleanup());

  it('is the first screen, with one tile per drill and no trail', () => {
    expect(h1()).toBe('Welcome to Fathom');
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(document.querySelectorAll('button.ct-game')).toHaveLength(TILES.length);
  });

  it('links to its two panels, each to a heading that can take focus', () => {
    render(<App />);
    const links = [...document.querySelector('main section')!.querySelectorAll('a')];
    expect(links.map((a) => a.textContent)).toEqual(['Drills', 'Quizzes']);
    for (const a of links) {
      const heading = document.getElementById(a.getAttribute('href')!.slice(1))!;
      expect(heading.tagName).toBe('H2');
      expect(heading.textContent).toBe(a.textContent);
      expect(heading.tabIndex).toBe(-1);
      expect(heading.hasAttribute('tabindex')).toBe(true);
    }
  });

  it('has the drills under four headings, in this order', () => {
    const main = document.querySelector('main')!;
    expect(
      [...main.querySelectorAll('h3')].map((h) => [
        h.textContent,
        [...h.nextElementSibling!.querySelectorAll('.ct-section-title')].map((t) => t.textContent),
      ])
    ).toEqual([
      ['Rules of the road', ['Night lights', 'Day shapes', 'Sound signals']],
      ['Navigation', ['Compass bearings', 'Relative bearings', 'Buoys and marks']],
      ['Signals', ['Signal flags', 'Flag hoists', 'Semaphore', 'Distress signals']],
      ['Seamanship', ['Parts of the boat', 'Bells and time']],
    ]);
  });

  it.each(TILES)('opens $title on its own menu, and Fathom comes back', (game) => {
    expect(DRILLS.some((d) => d.id === game.drillId)).toBe(true);
    click(new RegExp(`^${game.title}`));
    expect(h1()).toBe(game.title);
    // The tile's description is the menu's own line.
    expect(screen.getByText(game.description).tagName).toBe('P');
    expect(screen.getByRole('button', { name: 'Start practice' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start exam' })).toBeTruthy();
    expect(steps()).toEqual(['Fathom', game.title]);
    step('Fathom');
    expect(h1()).toBe('Welcome to Fathom');
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('is the drills, then the quizzes, and no mastery figures', () => {
    const main = document.querySelector('main')!;
    expect([...main.querySelectorAll('h2')].map((h) => h.textContent)).toEqual(['Drills', 'Quizzes']);
    expect(main.querySelector('.ct-figure')).toBeNull();
    // The tiles, a tile for each quiz and the builder, and the switch's three.
    expect(within(main).getAllByRole('button')).toHaveLength(TILES.length + QUIZZES.length + 1 + 3);
  });

  it.each(TILES)('$title has its own picture, and is named without it', (game) => {
    const tile = screen.getByRole('button', { name: `${game.title} ${game.description}` });
    const svg = tile.querySelector('svg')!;
    expect(svg.closest('.ct-game-picture')!.getAttribute('aria-hidden')).toBe('true');
    // A photograph would need its credit here, and a button cannot hold a button.
    expect(tile.querySelectorAll('img, button')).toHaveLength(0);
    if (game.drillId !== 'compass') {
      // Not a rose: a drawing with nothing written on it.
      expect(svg.querySelectorAll('path, rect').length).toBeGreaterThan(0);
      expect(svg.textContent).toBe('');
      return;
    }
    // One tick per point the game asks, at that point's angle, and one picked.
    const points = game.focus === 'relative' ? RELATIVE_POINTS : COMPASS_POINTS;
    expect(
      [...svg.querySelectorAll('[data-point]')].map((l) => l.getAttribute('transform'))
    ).toEqual(points.map((p) => `rotate(${p.angle})`));
    expect(svg.querySelectorAll('[data-picked]')).toHaveLength(1);
    expect(svg.querySelector('text')!.textContent).toBe(game.focus === 'relative' ? 'Dead Ahead' : 'N');
  });

  it('opens Mastery from the masthead, without the compass shortcut', () => {
    click('Mastery');
    expect(h1()).toBe('Mastery');
    expect(document.querySelectorAll('button.ct-card')).toHaveLength(sections().length);
    expect(screen.queryByRole('button', { name: 'Compass rose' })).toBeNull();
    click('All rules of the road');
    expect(steps()).toEqual(['Fathom', 'Mastery', 'COLREGS']);
    fireEvent.click(screen.getByTitle('Go to the welcome page')); // the wordmark
    expect(h1()).toBe('Welcome to Fathom');
    fireEvent.click(document.querySelector('.ct-topbar button[aria-label="Mastery"]')!);
    expect(steps()).toEqual(['Fathom', 'Mastery']);
  });

  it('runs Fathom / Mastery / Section / Category / Drill, every step but the last clickable', () => {
    click('Mastery');
    click(/^Navigation/);
    click(/^Compass bearings/);
    expect(steps()).toEqual(['Fathom', 'Mastery', 'Navigation', 'Compass bearings']);
    click(/^Practice/);
    expect(steps()).toEqual([
      'Fathom', 'Mastery', 'Navigation', 'Compass bearings', 'Compass & Relative Bearings',
    ]);
    expect(within(trail()).getAllByRole('button')).toHaveLength(4);
    step('Compass bearings');
    expect(h1()).toBe('Compass bearings');
    step('Navigation');
    expect(h1()).toBe('Navigation');
    step('Mastery');
    expect(h1()).toBe('Mastery');
    step('Fathom');
    expect(h1()).toBe('Welcome to Fathom');
  });
});
