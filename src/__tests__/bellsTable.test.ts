import { describe, expect, it } from 'vitest';
import {
  BELLS_ITEMS,
  HALF_HOURS,
  ROUNDS,
  WATCHES,
  answerText,
  describeStrikes,
  parse12,
  parse24,
  strikeGroups,
  to12,
  to24,
  watchHours,
} from '../drills/bells/table';
import { categoryById, itemsForCategory } from '../lib/syllabus';

// Written out by hand from the brief, not from the code: every half hour of
// the day, its watch and its bells.
const DAY: Record<string, [string, string]> = {
  First: ['2030 2100 2130 2200 2230 2300 2330 0000', '1 2 3 4 5 6 7 8'],
  Middle: ['0030 0100 0130 0200 0230 0300 0330 0400', '1 2 3 4 5 6 7 8'],
  Morning: ['0430 0500 0530 0600 0630 0700 0730 0800', '1 2 3 4 5 6 7 8'],
  Forenoon: ['0830 0900 0930 1000 1030 1100 1130 1200', '1 2 3 4 5 6 7 8'],
  Afternoon: ['1230 1300 1330 1400 1430 1500 1530 1600', '1 2 3 4 5 6 7 8'],
  'First dog': ['1630 1700 1730 1800', '1 2 3 4'],
  'Second dog': ['1830 1900 1930 2000', '1 2 3 8'],
};

describe('the watches and bells table', () => {
  it('has every half hour of the day once, with its watch and bells', () => {
    const expected = Object.entries(DAY).flatMap(([watch, [times, bells]]) =>
      times.split(' ').map((time, i) => `${time} ${bells.split(' ')[i]} ${watch} watch`)
    );
    expect(expected).toHaveLength(48);
    expect(HALF_HOURS.map((h) => `${to24(h.minutes)} ${h.bells} ${h.watch.name}`)).toEqual(expected.sort());
    expect(HALF_HOURS.map((h) => h.minutes)).toEqual(Array.from({ length: 48 }, (_, i) => i * 30));
  });

  it('answers the two past AMR questions', () => {
    const at = (bells: number, watch: string) =>
      HALF_HOURS.filter((h) => h.bells === bells && h.watch.id === watch).map((h) => to24(h.minutes));
    expect(at(1, 'second-dog')).toEqual(['1830']);
    expect(at(7, 'morning')).toEqual(['0730']);
  });

  it('runs each watch over its published hours', () => {
    expect(WATCHES.map((w) => watchHours(w).join('-'))).toEqual([
      '2000-2400', '0000-0400', '0400-0800', '0800-1200', '1200-1600', '1600-1800', '1800-2000',
    ]);
  });

  it('rings in pairs with the odd one last', () => {
    expect([1, 2, 5, 8].map(strikeGroups)).toEqual([[1], [2], [2, 2, 1], [2, 2, 2, 2]]);
    expect(describeStrikes(5)).toBe('five strikes: two, two, one');
    expect(describeStrikes(1)).toBe('one strike');
  });
});

describe('the questions', () => {
  it('asks each round 48 times, under its own ledger keys, on the one card', () => {
    for (const { id } of ROUNDS) {
      expect(BELLS_ITEMS.filter((i) => i.round === id).map((i) => i.at)).toEqual(HALF_HOURS);
    }
    const ids = BELLS_ITEMS.map((i) => i.id);
    expect(new Set(ids).size).toBe(144);
    expect(ids.every((id) => /^bells:(toTime|toBells|clock):\d{4}$/.test(id))).toBe(true);
    expect(itemsForCategory(categoryById('bells')!).map((i) => i.id)).toEqual(ids);
  });

  it('asks every hour of the clock both ways', () => {
    for (let hour = 0; hour < 24; hour++) {
      const wants = BELLS_ITEMS.filter(
        (i) => i.round === 'clock' && Math.floor(i.at.minutes / 60) === hour
      ).map((i) => i.wants);
      expect(wants.sort()).toEqual(['12-hour', '24-hour']);
    }
  });

  it('accepts its own answer, however a time is written', () => {
    for (const { minutes } of HALF_HOURS) {
      const four = to24(minutes);
      expect(parse24(four)).toBe(minutes);
      expect(parse24(`${four.slice(0, 2)}:${four.slice(2)}`)).toBe(minutes);
      const [clock, half] = to12(minutes).split(' ');
      const pm = half === 'p.m.' || half === 'noon';
      expect(parse12(clock, pm ? 'p.m.' : 'a.m.')).toBe(minutes);
    }
    expect(parse24('2400')).toBe(0);
    expect(['', '730', '2430', '2500', '1260', 'noon', '07300'].map(parse24)).toEqual(Array(7).fill(null));
    expect(['0:30', '13:00', '1:60', '7', ''].map((t) => parse12(t, 'a.m.'))).toEqual(Array(5).fill(null));
  });

  it('never puts the answer in the label of the missing list', () => {
    for (const item of BELLS_ITEMS) {
      expect(item.label.toLowerCase(), item.id).not.toContain(answerText(item).toLowerCase());
    }
  });
});
