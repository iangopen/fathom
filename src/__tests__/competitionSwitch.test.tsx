/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../App';
import { COLREGS_QUESTIONS } from '../drills/colregs/constants';
import { COMPETITIONS, competitionById } from '../lib/competitions';
import { categoryById, sections } from '../lib/syllabus';

// Mastery is hidden for now (lib/features.ts); this file walks it.
vi.mock('../lib/features', () => ({ MASTERY_SHOWN: true }));

const LEDGER = 'nauticalmaster:charttable:progress';

const openMastery = () =>
  fireEvent.click(document.querySelector('.ct-topbar [aria-label="Mastery"]')!);
const switchGroup = () => screen.getByRole('group', { name: /^Preparing for/ });
const choose = (name: string) =>
  fireEvent.click(within(switchGroup()).getByRole('button', { name }));
const tileTitles = (within_: ParentNode = document) =>
  [...within_.querySelectorAll('.ct-card .ct-section-title')].map((e) => e.textContent);
const figures = () => [...document.querySelectorAll('.ct-hub-intro .ct-figure')].map((e) => e.textContent);

beforeEach(() => {
  localStorage.clear();
  // Right on two level 1 questions, wrong on two level 3 ones, on two cards.
  localStorage.setItem(
    LEDGER,
    JSON.stringify({
      version: 2,
      cats: {
        lights: { answered: 4, correct: 2, last: 1000 },
        shapes: { answered: 4, correct: 2, last: 2000 },
      },
      items: {
        'nl-01': { answered: 2, correct: 2 },
        'nl-08': { answered: 2, correct: 0 },
        'ds-01': { answered: 2, correct: 2 },
        'ds-16': { answered: 2, correct: 0 },
      },
      days: [],
    })
  );
});
afterEach(cleanup);

describe('Preparing for', () => {
  it('starts on All topics, with the six sections and the figures as they were', () => {
    render(<App />);
    openMastery();
    expect(screen.getByRole('group', { name: 'Preparing for All topics' })).toBeTruthy();
    expect(tileTitles()).toEqual(sections().map((s) => s.name));
    expect(tileTitles()).toHaveLength(6);
    expect(figures()).toEqual(['50%', '8']);
    expect(screen.queryByText('Not in Fathom yet:')).toBeNull();
  });

  it.each(COMPETITIONS.map((c) => c.id))('%s groups the tiles by event', (id) => {
    const competition = competitionById(id)!;
    render(<App />);
    openMastery();
    choose(competition.name);

    // The group is named by the choice, and exactly one button is pressed.
    const group = screen.getByRole('group', { name: `Preparing for ${competition.name}` });
    expect(within(group).getAllByRole('button', { pressed: true }).map((b) => b.textContent)).toEqual([
      competition.name,
    ]);

    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings.map((h) => h.textContent)).toEqual(
      competition.events.map((e) => `${e.code} ${e.name}`)
    );
    competition.events.forEach((e, i) => {
      const block = headings[i].parentElement!;
      expect(tileTitles(block)).toEqual(e.categories.map((c) => categoryById(c)!.name));
      if (e.format) expect(block.textContent).toContain(e.format);
    });
    const line = screen.getByText('Not in Fathom yet:').parentElement!.textContent;
    for (const e of competition.uncovered) expect(line).toContain(`${e.code} ${e.name}`);
  });

  it('switching and back leaves the ledger byte-identical and the page as it was', () => {
    render(<App />);
    openMastery();
    const ledger = localStorage.getItem(LEDGER);
    const page = document.querySelector('main')!.innerHTML;

    choose('AMR');
    expect(figures()).toEqual(['50%', '8']);
    choose('Rendezvous');
    // Only the level 1 answers are on a Rendezvous card.
    expect(figures()).toEqual(['100%', '4']);
    choose('All topics');

    expect(localStorage.getItem(LEDGER)).toBe(ledger);
    expect(document.querySelector('main')!.innerHTML).toBe(page);
  });

  it('is still chosen after a reload', () => {
    render(<App />);
    openMastery();
    choose('Rendezvous');
    cleanup();
    render(<App />);
    openMastery();
    expect(screen.getByRole('group', { name: 'Preparing for Rendezvous' })).toBeTruthy();
  });

  it('shows the narrowed count, and a trail with no section step', () => {
    render(<App />);
    openMastery();
    choose('Rendezvous');
    fireEvent.click(screen.getByRole('button', { name: /^Day shapes/ }));
    expect(document.querySelector('main')!.textContent).toContain('9 questions');
    expect(document.querySelector('main')!.textContent).toContain('Preparing for Rendezvous');
    const trail = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(trail).getAllByRole('button').map((b) => b.textContent)).toEqual(['Fathom', 'Mastery']);
  });

  it('runs the mixed shortcut on what the competition tests', () => {
    render(<App />);
    openMastery();
    choose('Rendezvous');
    fireEvent.click(screen.getByRole('button', { name: 'All rules of the road' }));
    expect(document.querySelector('main')!.textContent).toContain('264 questions');
  });
});

describe('a Rendezvous T-13 run', () => {
  const t13 = competitionById('rendezvous')!.events.find((e) => e.code === 'T-13')!;

  it.each(t13.categories)('never draws a level 3 question over 50 draws on %s', (id) => {
    render(<App />);
    openMastery();
    choose('Rendezvous');
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${categoryById(id)!.name}`) }));
    fireEvent.click(screen.getByRole('button', { name: /^Practice/ }));

    for (let i = 0; i < 50; i++) {
      const prompt = document.querySelector('h2')!.textContent!;
      const asked = COLREGS_QUESTIONS.filter((q) => prompt.includes(q.prompt));
      expect(asked.length, prompt).toBeGreaterThan(0);
      expect(asked.map((q) => q.level), prompt).not.toContain(3);
      fireEvent.click(document.querySelector('.ct-option')!);
      // By text, not getByRole: a role query computes a name for every element,
      // which over 50 draws is what takes the time.
      const next = [...document.querySelectorAll('button')].find((b) =>
        /next question/i.test(b.textContent ?? '')
      );
      fireEvent.click(next!);
    }
  });
});
