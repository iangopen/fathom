import { describe, expect, it } from 'vitest';
import { getPool } from '../drills/colregs';
import {
  COLREGS_DECK_BY_CATEGORY,
  COLREGS_QUESTIONS,
  ColregsCategory,
} from '../drills/colregs/constants';
import {
  COMPETITIONS,
  CompetitionChoice,
  competitionCovers,
  isCompetitionChoice,
} from '../lib/competitions';
import { DEFAULT_PLAN, planQueue } from '../lib/session';
import { Progress } from '../lib/progress';
import {
  CATEGORIES,
  cardMasteryPct,
  categoryById,
  itemsForCategory,
  masteryTotals,
  poolFor,
  questionCount,
} from '../lib/syllabus';

const CHOICES: CompetitionChoice[] = ['all', 'amr', 'rendezvous'];
const EMPTY: Progress = { cats: {}, items: {}, days: [] };
const ids = (list: { id: string }[]) => list.map((x) => x.id);
const everyId = [...new Set(CATEGORIES.flatMap((c) => ids(itemsForCategory(c))))];

// Right on `mine`, wrong on everything else.
const rightOnlyOn = (mine: Set<string>): Progress => ({
  ...EMPTY,
  items: Object.fromEntries(
    everyId.map((id) => [id, { answered: 1, correct: mine.has(id) ? 1 : 0 }])
  ),
});

describe('the profiles', () => {
  it('names only real categories, and each category once per event', () => {
    for (const c of COMPETITIONS) {
      for (const e of c.events) {
        expect(e.categories.length, `${c.id} ${e.code}`).toBeGreaterThan(0);
        expect(new Set(e.categories).size).toBe(e.categories.length);
        for (const id of e.categories) expect(categoryById(id), `${e.code} ${id}`).toBeDefined();
      }
      const codes = [...c.events, ...c.uncovered].map((e) => e.code);
      expect(new Set(codes).size, `${c.id} repeats an event code`).toBe(codes.length);
    }
  });

  it('AMR covers the whole syllabus; the Rendezvous covers all but semaphore and weather', () => {
    const missing = COMPETITIONS.map((c) =>
      ids(CATEGORIES.filter((cat) => !competitionCovers(c, cat.id)))
    );
    expect(missing).toEqual([[], ['semaphore', 'weather']]);
  });

  it('reads anything but a known choice as no choice', () => {
    expect(CHOICES.every(isCompetitionChoice)).toBe(true);
    for (const bad of ['AMR', '', null, undefined, 1, {}, ['amr'], '__proto__', 'constructor']) {
      expect(isCompetitionChoice(bad)).toBe(false);
    }
  });
});

describe('the one filter', () => {
  it('hands All topics the bank and the decks themselves', () => {
    expect(getPool('all')).toBe(COLREGS_QUESTIONS);
    expect(getPool('all', 'all')).toBe(COLREGS_QUESTIONS);
    for (const [cat, deck] of Object.entries(COLREGS_DECK_BY_CATEGORY)) {
      expect(getPool(cat as ColregsCategory, 'all')).toBe(deck);
      // AMR tests every level, so it asks exactly what All topics asks.
      expect(getPool(cat as ColregsCategory, 'amr')).toEqual(deck);
    }
    expect(getPool('all', 'amr')).toEqual(COLREGS_QUESTIONS);
  });

  it('cuts level 3 from the Rendezvous only on the T-13 categories', () => {
    const t13 = ['hierarchy', 'lights', 'types', 'shapes', 'sound', 'buoyage'];
    const capped = COMPETITIONS.flatMap((c) =>
      c.events.filter((e) => e.maxLevel).map((e) => [c.id, e.code, e.maxLevel, e.categories])
    );
    expect(capped).toEqual([['rendezvous', 'T-13', 2, t13]]);
    for (const card of CATEGORIES.filter((c) => c.source && c.id !== 'weather')) {
      const deck = getPool(card.source!);
      expect(ids(getPool(card.source!, 'rendezvous')), card.id).toEqual(
        ids(t13.includes(card.id) ? deck.filter((q) => q.level < 3) : deck)
      );
    }
    const mixed = getPool('all', 'rendezvous');
    expect(mixed.filter((q) => q.category === 'weather')).toEqual([]);
    // 320, less 25 weather and the 31 level 3 questions on T-13 categories.
    expect(mixed).toHaveLength(264);
  });

  it('asks the arcs and the sailing lantern at the Rendezvous', () => {
    expect(ids(getPool('navigation-lights', 'rendezvous'))).toEqual(
      expect.arrayContaining(['nl-03', 'nl-06', 'nl-13', 'nl-20'])
    );
  });

  it('gives the Rendezvous these pools', () => {
    const sizes = Object.fromEntries(
      CATEGORIES.filter((c) => c.source).map((c) => [
        c.id,
        [questionCount(c), questionCount(c, 'rendezvous')],
      ])
    );
    expect(sizes).toEqual({
      hierarchy: [20, 17],
      lights: [33, 24],
      types: [6, 5],
      shapes: [15, 9],
      sound: [16, 15],
      distress: [24, 24],
      vhf: [17, 17],
      flags: [20, 20],
      anchors: [13, 13],
      pfd: [30, 30],
      fire: [12, 12],
      deck: [27, 27],
      weather: [25, 0],
      tides: [21, 21],
      buoyage: [30, 18],
      chart: [17, 17],
    });
  });
});

describe.each(CHOICES)('under %s, the pool, the missing list and the bar agree', (choice) => {
  it('on every category', () => {
    for (const card of CATEGORIES) {
      const list = ids(itemsForCategory(card, choice));
      if (card.source) {
        expect(list, card.id).toEqual(ids(getPool(card.source, choice)));
        expect(questionCount(card, choice), card.id).toBe(list.length);
        for (const weakSpotsOnly of [false, true]) {
          const queue = planQueue(
            poolFor(card.source, choice),
            (q) => q.id,
            { ...DEFAULT_PLAN, weakSpotsOnly, count: 400 },
            { ...EMPTY, items: Object.fromEntries(everyId.map((id) => [id, { answered: 3, correct: 0 }])) }
          );
          expect(ids(queue).sort(), card.id).toEqual([...list].sort());
        }
      }
      if (list.length === 0) continue;
      const mine = new Set(list);
      const p = rightOnlyOn(mine);
      expect(cardMasteryPct(p, card, choice), card.id).toBe(100);
      for (const id of mine) {
        const one = { ...p, items: { ...p.items, [id]: { answered: 1, correct: 0 } } };
        expect(cardMasteryPct(one, card, choice), `${card.id} ignores ${id}`).toBeLessThan(100);
      }
    }
  });

  it('the overall figure counts each question it covers once', () => {
    const p = rightOnlyOn(new Set(everyId));
    // The category tallies are what All topics (and a competition that leaves
    // nothing out) totals, so give the ledger the matching ones.
    for (const c of CATEGORIES) {
      const home = c.source
        ? COLREGS_QUESTIONS.filter((q) => q.category === c.source).length
        : itemsForCategory(c).length;
      p.cats[c.id] = { answered: home, correct: home, last: 1 };
    }
    // 264 or 320 questions, the two roses' 64 points, the bells game's 144,
    // the 38 flags of the hoists game and, outside the Rendezvous, semaphore's 52.
    expect(masteryTotals(p, choice)).toEqual({
      pct: 100,
      answered: (choice === 'rendezvous' ? 264 : 320 + 52) + 64 + 144 + 38,
    });
  });
});

describe('a ledger from before per-item tallies', () => {
  const p: Progress = {
    ...EMPTY,
    cats: { shapes: { answered: 10, correct: 8, last: 1 }, flags: { answered: 4, correct: 3, last: 1 } },
  };
  it('still reads on a whole card, and is not claimed by a narrowed one', () => {
    const [shapes, flags] = [categoryById('shapes')!, categoryById('flags')!];
    expect(cardMasteryPct(p, shapes)).toBe(80);
    expect(cardMasteryPct(p, shapes, 'amr')).toBe(80);
    expect(cardMasteryPct(p, shapes, 'rendezvous')).toBe(0);
    // Signal flags is not a T-13 category, so its card is whole either way.
    expect(cardMasteryPct(p, flags, 'rendezvous')).toBe(75);
  });

  it('level 3 answers never move a Rendezvous bar', () => {
    const only3: Progress = { ...p, items: { 'ds-16': { answered: 5, correct: 5 } } };
    expect(cardMasteryPct(only3, categoryById('shapes')!)).toBe(100);
    expect(cardMasteryPct(only3, categoryById('shapes')!, 'rendezvous')).toBe(0);
  });
});
