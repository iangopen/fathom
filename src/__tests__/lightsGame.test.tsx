/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import axe from 'axe-core';
import App from '../App';
import { Plan } from '../drills/lights/Plan';
import { Scene } from '../drills/lights/Scene';
import {
  COLOURS,
  FAIR,
  KINDS,
  VESSELS,
  describeView,
  inSight,
  itemId,
  lightName,
  vesselById,
} from '../drills/lights/table';
import { PICTURE_DRILLS } from '../lib/pictureDrills';
import { readPrefs } from '../lib/prefs';
import { readProgress } from '../lib/progress';
import { TILES } from '../lib/games';

const PREFS = 'nauticalmaster:charttable:prefs';
const LEDGER = 'nauticalmaster:charttable:progress';
const COUNT = VESSELS.length;

const buttons = (name: string) => [...document.querySelectorAll('button')].filter((b) => b.textContent === name);
const click = (name: string) => {
  if (buttons(name).length !== 1) throw new Error(`${buttons(name).length} buttons are called ${name}`);
  fireEvent.click(buttons(name)[0]);
};
const open = (settings: object = {}, other: object = {}) => {
  localStorage.setItem(PREFS, JSON.stringify({ ...other, games: { 'night-lights': settings } }));
  render(<App />);
  fireEvent.click(document.querySelectorAll('.ct-game')[TILES.findIndex((t) => t.id === 'night-lights')]);
};
const main = () => document.querySelector('main')!;
const scene = () => document.querySelector('.ct-scene')!;
const words = () => document.querySelector('.ct-instrument p')!.textContent!;
const options = () => [...document.querySelectorAll('.ct-option')].map((o) => o.children[1].firstChild!.textContent!);
const bests = () => [...document.querySelectorAll('.ct-bests')].map((b) => b.textContent!.split(': ')[1]);
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const spoken = () => document.querySelector('[data-answer-status]')!.textContent;

// The vessel on screen, read from the description alone, as a player who cannot
// see the drawing would.
const byWords = new Map(VESSELS.flatMap((v) => FAIR[v.id].map((b) => [describeView(v, b), v] as const)));
const onScreen = () => {
  const vessel = byWords.get(words());
  expect(vessel, words()).toBeDefined();
  return vessel!;
};
const answer = (right: boolean) => {
  const { name } = onScreen();
  const at = options().findIndex((o) => (o === name) === right);
  fireEvent.click(document.querySelectorAll('.ct-option')[at]);
};
const next = () =>
  fireEvent.click([...document.querySelectorAll('button')].find((b) => /^(Next question|See results)$/.test(b.textContent!))!);
const run = (limit = 200, right = true) => {
  const ids: string[] = [];
  while (document.querySelector('.ct-option') && ids.length < limit) {
    ids.push(onScreen().id);
    answer(right);
    next();
  }
  return ids;
};

function reduceMotion(on: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: on && query.includes('reduce'),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete (window as { matchMedia?: unknown }).matchMedia;
});

describe('the scene', () => {
  const draw = (id: (typeof VESSELS)[number]['id'], bearing: number, revealed: boolean) =>
    render(
      <Scene vessel={vesselById(id)} bearing={bearing} revealed={revealed} a11y={{ name: 'Lights at night', describedBy: 'd' }} />
    ).container.querySelector('svg')!;
  const dots = (svg: Element) => [...svg.querySelectorAll('circle[r="4.6"]')];

  it('before an answer draws the sky, the sea and the lights in sight, and nothing of the vessel', () => {
    for (const v of VESSELS) {
      for (const bearing of FAIR[v.id].filter((_, i) => i % 6 === 0)) {
        const svg = draw(v.id, bearing, false);
        expect(svg.querySelector('.ct-hull, polygon, polyline, path, line, text, image, title'), v.id).toBeNull();
        const lit = v.lights.filter((l) => inSight(l, bearing));
        expect(dots(svg).map((d) => d.getAttribute('fill')).sort()).toEqual(lit.map((l) => COLOURS[l.colour]).sort());
        expect(svg.querySelectorAll('ellipse')).toHaveLength(lit.length);
        // Take the lights away and every vessel's drawing is the same one.
        svg.querySelectorAll('g').forEach((g) => g.remove());
        const empty = svg.outerHTML.replace(/_r_\w+_/g, 'id');
        expect(empty).toBe(bare);
        // Nor does the markup name anything.
        expect(svg.outerHTML).not.toMatch(new RegExp(v.id));
        cleanup();
      }
    }
  });
  let bare = '';
  beforeEach(() => {
    const svg = draw('sailing', 40, false);
    svg.querySelectorAll('g').forEach((g) => g.remove());
    bare = svg.outerHTML.replace(/_r_\w+_/g, 'id');
    cleanup();
  });

  it('after it draws the hull, and leaves every light where it was', () => {
    const at = (svg: Element) => dots(svg).map((d) => [d.getAttribute('cx'), d.getAttribute('cy')]);
    for (const v of VESSELS) {
      const before = at(draw(v.id, FAIR[v.id][3], false));
      cleanup();
      const svg = draw(v.id, FAIR[v.id][3], true);
      expect(at(svg)).toEqual(before);
      // Two sails and a hull, or a deckhouse and a hull.
      expect(svg.querySelectorAll('.ct-hull polygon')).toHaveLength(v.sail ? 3 : 2);
      expect(svg.querySelectorAll('.ct-hull rect').length > 0).toBe(v.lights.some((l) => l.height > 0.6));
      cleanup();
    }
    expect(draw('mineclearance', 30, true).querySelectorAll('.ct-hull line')).toHaveLength(2); // her yard
  });

  it('turns her: from her starboard side the bow is to the right, and green shows', () => {
    const x = (bearing: number) => Number(dots(draw('power-50-or-more', bearing, false))[0].getAttribute('cx'));
    expect(x(90)).toBeGreaterThan(320); // the forward masthead light
    cleanup();
    expect(x(-90)).toBeLessThan(320);
    cleanup();
    const colours = (b: number) => dots(draw('sailing', b, false)).map((d) => d.getAttribute('fill'));
    expect(colours(90)).toEqual([COLOURS.green]);
    cleanup();
    expect(colours(-90)).toEqual([COLOURS.red]);
    cleanup();
    // Right ahead her starboard side, and the green, is on your left.
    const [green, red] = dots(draw('sailing', 0, false));
    expect([green.getAttribute('fill'), red.getAttribute('fill')]).toEqual([COLOURS.green, COLOURS.red]);
    expect(Number(green.getAttribute('cx'))).toBeLessThan(Number(red.getAttribute('cx')));
  });

  it('only the air-cushion vessel flashes, and not under reduced motion', () => {
    for (const v of VESSELS) {
      expect(draw(v.id, FAIR[v.id][0], false).querySelectorAll('.ct-flashing')).toHaveLength(v.id === 'air-cushion' ? 1 : 0);
      cleanup();
    }
    reduceMotion(true);
    expect(draw('air-cushion', 60, false).querySelector('.ct-flashing')).toBeNull();
  });

  it('the yellow light flashes 120 times a minute', () => {
    render(<App />);
    const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('');
    const [, ms] = css.match(/\.ct-flashing \{ animation: ct-flash (\d+)ms step-end infinite; \}/)!;
    expect(60000 / Number(ms)).toBe(120);
  });
});

describe('the diagram after an answer', () => {
  it('lists every light with its degrees and whether it is in sight', () => {
    for (const v of VESSELS) {
      for (const bearing of [0, 50, -100, 160]) {
        const { container } = render(<Plan vessel={v} bearing={bearing} />);
        const rows = [...container.querySelectorAll('li')].map((li) => li.textContent!);
        const names = [...new Set(v.lights.map(lightName))];
        expect(rows).toHaveLength(names.length);
        for (const name of names) {
          const same = v.lights.filter((l) => lightName(l) === name);
          const count = same.length > 1 ? `${same.length} × ` : '';
          const sight = inSight(same[0], bearing) ? 'in sight' : 'hidden from you';
          expect(rows).toContain(`${count}${name} ${KINDS[same[0].kind].degrees}°, ${sight}`);
        }
        // One sector or ring for each, under her hull and the line to you.
        expect(container.querySelectorAll('svg path, svg circle')).toHaveLength(names.length + 2);
        cleanup();
      }
    }
  });
});

describe('a question', () => {
  it('is always the same one, and says the light flashes when it cannot', () => {
    reduceMotion(true);
    open({ questions: 'endless' });
    click('Start practice');
    const prompts = new Map<string, string>();
    for (let i = 0; i < COUNT; i++) {
      prompts.set(onScreen().id, document.querySelector('h2')!.textContent!);
      answer(true);
      next();
    }
    expect(prompts.size).toBe(COUNT);
    for (const [id, prompt] of prompts) {
      expect(prompt).toBe(id === 'air-cushion' ? 'What is this vessel? The yellow light is flashing.' : 'What is this vessel?');
    }
  });

  it('gives nothing away before the answer', () => {
    open({ questions: 'endless' });
    click('Start practice');
    for (let i = 0; i < COUNT * 2; i++) {
      const v = onScreen();
      expect(document.querySelector('.ct-hull, .ct-lightsplan, .ct-feedbackbox, .ct-cite')).toBeNull();
      expect(scene().getAttribute('aria-label')).toBe('Lights at night');
      expect(document.getElementById(scene().getAttribute('aria-describedby')!)!.textContent).toBe(words());
      const rest = main().cloneNode(true) as HTMLElement;
      rest.querySelectorAll('.ct-option').forEach((o) => o.remove());
      expect(rest.innerHTML).not.toContain(v.name);
      expect(rest.innerHTML).not.toContain(v.id);
      answer(true);
      next();
    }
  });

  it.each([true, false])('answered (right: %s): the vessel, the diagram, then the explanation and the Rule', (right) => {
    open();
    click('Start practice');
    const v = onScreen();
    answer(right);
    expect(spoken()).toBe(right ? 'Correct.' : `Incorrect. The answer is ${v.name}.`);
    expect(document.activeElement).toBe(document.querySelector('h3.ct-feedback'));
    expect(scene().querySelector('.ct-hull')).toBeTruthy();
    const box = document.querySelector('.ct-feedbackbox')!;
    expect([...box.children].map((c) => c.className)).toEqual(['ct-feedback', 'ct-lightsplan', 'ct-explanation', 'ct-cite']);
    expect(box.querySelector('.ct-explanation')!.textContent).toBe(v.explanation);
    expect(v.explanation.startsWith(`${box.querySelector('.ct-cite')!.textContent}:`)).toBe(true);
    expect(readProgress().items).toEqual({ [itemId(v.id)]: { answered: 1, correct: right ? 1 : 0 } });
    // A second press changes nothing.
    fireEvent.click(document.querySelectorAll('.ct-option')[0]);
    expect(readProgress().items[itemId(v.id)].answered).toBe(1);
    next();
    expect(spoken()).toBe('');
    expect(document.activeElement).toBe(document.querySelector('h2'));
  });
});

describe('practice', () => {
  it('Questions: 10, 20, or endless, which goes round them all before any comes again', () => {
    for (const questions of ['10', '20'] as const) {
      open({ questions });
      click('Start practice');
      const ids = run();
      expect(ids).toHaveLength(Number(questions));
      expect(new Set(ids).size).toBe(ids.length);
      cleanup();
    }
    open({ questions: 'endless' });
    click('Start practice');
    const ids = run(COUNT * 3);
    for (let i = 0; i < 3; i++) expect(new Set(ids.slice(i * COUNT, (i + 1) * COUNT)).size).toBe(COUNT);
    ids.slice(1).forEach((id, i) => expect(id).not.toBe(ids[i]));
    expect(buttons('Abandon')).toEqual([]);
    click('Finish');
    click('Back to the menu');
    expect(bests()[0]).toBe(`${COUNT * 3}`);
  });

  it('Time per question is the clock; running out is not recorded, and waits for Next', () => {
    open({ clock: '10' });
    click('Start practice');
    const { name } = onScreen();
    tick(9500);
    expect(spoken()).toBe('');
    tick(700);
    expect(spoken()).toBe(`Time expired. The answer is ${name}.`);
    expect(document.querySelector('.ct-lightsplan')).toBeTruthy();
    expect(readProgress().items).toEqual({});
    tick(60000);
    expect(buttons('Next question')).toHaveLength(1);
    cleanup();
    open({ clock: 'none' });
    click('Start practice');
    tick(3600000);
    expect(spoken()).toBe('');
  });

  it('Focus on weak ones asks them first, weakest first, and still fills the run', () => {
    const items = {
      [itemId('pilot')]: { answered: 4, correct: 1 },
      [itemId('sailing')]: { answered: 4, correct: 0 },
      [itemId('mineclearance')]: { answered: 4, correct: 4 },
    };
    localStorage.setItem(LEDGER, JSON.stringify({ version: 2, cats: {}, items, days: [] }));
    open({ questions: '20', weak: 'on' });
    click('Start practice');
    const ids = run();
    expect(ids.slice(0, 2)).toEqual(['sailing', 'pilot']);
    expect(new Set(ids).size).toBe(20);
  });

  it('keeps one best per combination, and Abandon keeps none', () => {
    open();
    click('Start practice');
    run(3);
    click('Abandon');
    expect(bests()).toEqual(['none yet', 'none yet']);
    click('Start practice');
    run();
    click('Back to the menu');
    expect(bests()).toEqual(['10 of 10', 'none yet']);
    expect(Object.keys(localStorage).filter((k) => k.includes(':best:'))).toEqual([
      'nauticalmaster:best:night-lights:practice:10:none:off',
    ]);
  });
});

describe('the exam', () => {
  it('is every vessel once, 15 seconds each, whatever practice is set to', () => {
    open({ questions: 'endless', clock: '20', weak: 'on' }, { competition: 'rendezvous' });
    expect(main().textContent).toContain('All 21 vessels once, 15 seconds each.');
    click('Start exam');
    expect(main().textContent).toContain('Q 1 / 21');
    expect(main().textContent).toContain('15s');
    tick(14000);
    expect(spoken()).toBe('');
    const ids = run();
    expect([...ids].sort()).toEqual(VESSELS.map((v) => v.id).sort());
    expect(document.querySelector('h1')!.textContent).toBe('Pass');
    expect(readProgress().items).toEqual(
      Object.fromEntries(VESSELS.map((v) => [itemId(v.id), { answered: 1, correct: 1 }]))
    );
    click('Back to the menu');
    expect(bests()).toEqual(['none yet', '21 of 21']);
  });

  it('keeps the verdict for the result, which says what was missed', () => {
    open();
    click('Start exam');
    const first = onScreen();
    answer(false);
    const said = document.querySelector('.ct-option.is-picked')!.children[1].textContent!;
    expect(spoken()).toBe('Answer recorded.');
    expect(document.querySelector('.ct-hull, .ct-lightsplan, .ct-feedbackbox, .is-correct, .is-wrong')).toBeNull();
    expect(document.activeElement!.textContent).toBe('Next question');
    next();
    const second = onScreen();
    tick(15200);
    expect(spoken()).toBe('Time expired.');
    next();
    run();
    expect([...document.querySelectorAll('.ct-lightsmissed li')].map((li) => li.textContent)).toEqual([
      `${first.name}You said: ${said}`,
      `${second.name}You ran out of time`,
    ]);
    expect(main().textContent).toContain('19/21');
  });

  it('can be done from the keyboard, focus never leaving the run', () => {
    open();
    const press = (el: Element) => {
      (el as HTMLElement).focus();
      expect(document.activeElement).toBe(el);
      expect((el as HTMLButtonElement).disabled).toBe(false);
      fireEvent.click(el); // what Enter does on a button
    };
    press(buttons('Start exam')[0]);
    for (let i = 0; i < COUNT; i++) {
      expect(document.activeElement).toBe(document.querySelector('h2'));
      press(document.querySelectorAll('.ct-option')[i % 4]);
      expect(document.activeElement!.textContent).toMatch(/^(Next question|See results)$/);
      press(document.activeElement!);
    }
    expect(document.activeElement).toBe(document.querySelector('h1'));
  });
});

describe('the old picture drill', () => {
  it('is gone from the picture drills, and its bests are left in storage unread', () => {
    expect(PICTURE_DRILLS.map((d) => d.id as string)).not.toContain('pic-lights');
    localStorage.setItem('nauticalmaster:best:colregs:pic-lights:exam', '13');
    localStorage.setItem('nauticalmaster:best:colregs:pic-lights:practice:10:none:off', '9');
    open();
    expect(bests()).toEqual(['none yet', 'none yet']);
    click('Start practice');
    run();
    expect(localStorage.getItem('nauticalmaster:best:colregs:pic-lights:exam')).toBe('13');
    expect(localStorage.getItem('nauticalmaster:best:colregs:pic-lights:practice:10:none:off')).toBe('9');
  });

  it('settings stored for it are ignored', () => {
    localStorage.setItem(PREFS, JSON.stringify({ games: { 'pic-lights': { questions: 'all' } } }));
    expect(readPrefs().games['night-lights']).toEqual({ questions: '10', clock: 'none', weak: 'off' });
    expect(readPrefs().games).not.toHaveProperty('pic-lights');
  });
});

describe('axe', () => {
  it('finds nothing on the menu, a question, its answer and the exam result', async () => {
    vi.useRealTimers();
    open({ weak: 'on' });
    const violations = async () => (await axe.run(document.body)).violations.map((v) => v.id);
    expect(await violations()).toEqual([]);
    click('Start practice');
    expect(await violations()).toEqual([]);
    answer(false);
    expect(await violations()).toEqual([]);
    click('Abandon');
    click('Start exam');
    run(200, false);
    expect(document.querySelectorAll('.ct-lightsmissed li')).toHaveLength(COUNT);
    expect(await violations()).toEqual([]);
  }, 30000);
});
