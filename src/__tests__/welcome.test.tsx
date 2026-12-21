/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, cleanup, screen, fireEvent, within } from '@testing-library/react';
import App from '../App';
import { GAMES } from '../lib/games';
import { DRILLS } from '../drills';
import { sections } from '../lib/syllabus';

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

  it('is the first screen, with one tile per game and no way back to itself', () => {
    expect(h1()).toBe('Welcome to Fathom');
    expect(steps()).toEqual(['Fathom']);
    expect(within(trail()).queryByRole('button')).toBeNull();
    expect(document.querySelectorAll('button.ct-card')).toHaveLength(GAMES.length);
  });

  it.each(GAMES)('opens $title on its own menu, and Fathom comes back', (game) => {
    expect(DRILLS.some((d) => d.id === game.drillId)).toBe(true);
    click(new RegExp(`^${game.title}`));
    expect(h1()).toBe(game.title);
    // The tile's description is the menu's own line.
    expect(screen.getByText(game.description).tagName).toBe('P');
    expect(screen.getByRole('button', { name: /^Practice/ })).toBeTruthy();
    expect(steps()).toEqual(['Fathom', game.title]);
    step('Fathom');
    expect(h1()).toBe('Welcome to Fathom');
  });

  it('opens Mastery from the link and the masthead, without the compass shortcut', () => {
    click('Open Mastery');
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
