import { describe, expect, it } from 'vitest';
import { citationOf } from '../lib/citation';
import type { ColregsQuestion } from '../drills/colregs/constants';
import {
  AMIDSHIPS,
  BEARINGS,
  DECK,
  FAIR,
  KINDS,
  Kind,
  LENGTH,
  LONGEST,
  Light,
  STEM,
  VESSELS,
  Vessel,
  VesselId,
  askAbout,
  couldShow,
  describeView,
  inSight,
  itemId,
  lightName,
  vesselById,
  viewFrom,
} from '../drills/lights/table';

const of = (v: Vessel, kind: Kind) => v.lights.filter((l) => l.kind === kind);
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

describe('Rule 21: the sectors', () => {
  const light = (kind: Kind): Light => ({ kind, colour: 'white', fore: 0, side: 0, height: 1, rule: '' });
  // Written out from the Rule, not read from the table: where each sector ends,
  // in degrees from right ahead, starboard positive.
  const ends: [Kind, number, number, number][] = [
    ['masthead', -112.5, 112.5, 225],
    ['starboard', -1, 112.5, 112.5],
    ['port', -112.5, 1, 112.5],
    ['stern', 112.5, -112.5, 135],
    ['towing', 112.5, -112.5, 135],
  ];

  it.each(ends)('%s shows just inside each end and is gone just outside', (kind, from, to, degrees) => {
    expect(inSight(light(kind), from + 0.1)).toBe(true);
    expect(inSight(light(kind), from - 0.1)).toBe(false);
    expect(inSight(light(kind), to - 0.1)).toBe(true);
    expect(inSight(light(kind), to + 0.1)).toBe(false);
    expect(KINDS[kind].degrees).toBe(degrees);
    // Swept a tenth of a degree at a time, it is that many degrees wide, and a
    // sidelight one more for the overlap ahead.
    let lit = 0;
    for (let i = 0; i < 3600; i++) if (inSight(light(kind), i / 10 - 180 + 0.05)) lit++;
    expect(lit / 10).toBeCloseTo(degrees + (kind === 'port' || kind === 'starboard' ? 1 : 0), 5);
  });

  it('an all-round light shows from everywhere', () => {
    for (let b = -180; b <= 180; b += 0.5) expect(inSight(light('allRound'), b)).toBe(true);
  });

  it('both sidelights show from right ahead, and only there', () => {
    const both = BEARINGS.filter((b) => inSight(light('port'), b) && inSight(light('starboard'), b));
    expect(both).toEqual([0]);
    expect([inSight(light('port'), 40), inSight(light('starboard'), 40)]).toEqual([false, true]);
    expect([inSight(light('port'), -40), inSight(light('starboard'), -40)]).toEqual([true, false]);
  });
});

describe('the vessels', () => {
  it('are these 21, and no id has changed: answers are stored under them', () => {
    expect(VESSELS.map((v) => itemId(v.id))).toEqual([
      'lights:power-under-50',
      'lights:power-50-or-more',
      'lights:air-cushion',
      'lights:sailing',
      'lights:sailing-optional',
      'lights:trawling-making-way',
      'lights:trawling-not-making-way',
      'lights:fishing-making-way',
      'lights:fishing-not-making-way',
      'lights:pilot',
      'lights:nuc-making-way',
      'lights:nuc-not-making-way',
      'lights:ram-making-way',
      'lights:ram-not-making-way',
      'lights:constrained-by-draft',
      'lights:mineclearance',
      'lights:towing-200-or-less',
      'lights:towing-over-200',
      'lights:anchored-under-50',
      'lights:anchored-50-or-more',
      'lights:aground-50-or-more',
    ]);
  });

  it('show these lights, top to bottom, read from Rules 23 to 30', () => {
    // M masthead, T towing light, S sternlight, g r sidelights, and the
    // all-round lights in capitals: W R G, and Y for the flashing yellow.
    const letter = (l: Light) =>
      ({ masthead: 'M', towing: 'T', stern: 'S', starboard: 'g', port: 'r', allRound: l.colour[0].toUpperCase() })[l.kind];
    const row = (v: Vessel) => [...v.lights].sort((a, b) => b.height - a.height).map(letter).join('');
    expect(Object.fromEntries(VESSELS.map((v) => [v.id, `${citationOf(v as unknown as ColregsQuestion)} ${row(v)}`]))).toEqual({
      'power-under-50': 'Rule 23(a) MgrS',
      'power-50-or-more': 'Rule 23(a) MMgrS',
      'air-cushion': 'Rule 23(b) MYgrS',
      sailing: 'Rule 25(a) grS',
      'sailing-optional': 'Rule 25(c) RGgrS',
      'trawling-making-way': 'Rule 26(b) GWgrS',
      'trawling-not-making-way': 'Rule 26(b) GW',
      'fishing-making-way': 'Rule 26(c) RWgrS',
      'fishing-not-making-way': 'Rule 26(c) RW',
      pilot: 'Rule 29(a) WRgrS',
      'nuc-making-way': 'Rule 27(a) RRgrS',
      'nuc-not-making-way': 'Rule 27(a) RR',
      'ram-making-way': 'Rule 27(b) MRWRgrS',
      'ram-not-making-way': 'Rule 27(b) RWR',
      'constrained-by-draft': 'Rule 28 RRRMMgrS',
      mineclearance: 'Rule 27(f) MGGGgrS',
      'towing-200-or-less': 'Rule 24(a) MMTgrS',
      'towing-over-200': 'Rule 24(a) MMMTgrS',
      'anchored-under-50': 'Rule 30(b) W',
      'anchored-50-or-more': 'Rule 30(a) WW',
      'aground-50-or-more': 'Rule 30(d) RRWW',
    });
    const flashing = VESSELS.flatMap((v) => v.lights.filter((l) => l.flashing).map(lightName));
    expect(flashing).toEqual(['Flashing yellow all-round light']);
  });

  it('say in their explanation what the lights alone cannot', () => {
    const says = (id: VesselId) => vesselById(id).explanation;
    expect(says('constrained-by-draft')).toMatch(/International Rules only/);
    expect(says('anchored-under-50')).toMatch(/lone white light may also be a sternlight/);
    expect(says('sailing')).toMatch(/Rule 24\(e\)/);
    expect(says('towing-200-or-less')).toMatch(/pushing ahead or towing alongside/);
    expect(says('nuc-making-way')).toMatch(/aground that is under 50 metres can look the same/);
  });

  it('are named without a colour or a light, which would be on the screen', () => {
    for (const v of VESSELS) {
      expect(v.name, v.id).not.toMatch(/\b(red|green|white|yellow|masthead|sidelights?|sternlight|one|two|three|over (red|green|white))\b/i);
    }
    expect(new Set(VESSELS.map((v) => v.name)).size).toBe(21);
  });
});

describe('Annex I: the positions', () => {
  const above = (l: Light) => l.height - DECK;

  it.each(VESSELS)('$id', (v) => {
    const masts = of(v, 'masthead').sort((a, b) => b.fore - a.fore);
    const foremost = masts[0];
    const separate = new Set(masts.map((l) => l.fore)).size;
    const sidelights = [...of(v, 'port'), ...of(v, 'starboard')];

    for (const l of v.lights) {
      expect(l.fore).toBeLessThanOrEqual(STEM);
      expect(above(l)).toBeGreaterThan(0);
      if (l.kind === 'masthead' || l.kind === 'stern' || l.kind === 'towing') expect(l.side).toBe(0);
    }

    if (separate === 2) {
      const aftermost = masts[masts.length - 1];
      // 2(a)(ii): the after one higher.
      expect(aftermost.height).toBeGreaterThan(foremost.height);
      // 3(a): half her length apart, and the forward one in her first quarter.
      expect(foremost.fore - aftermost.fore).toBeGreaterThanOrEqual(LENGTH / 2 - 1e-9);
      expect(STEM - foremost.fore).toBeLessThanOrEqual(LENGTH / 4 + 1e-9);
    }
    // 3(d): on one mast, forward of amidships.
    if (separate === 1) expect(foremost.fore).toBeGreaterThan(AMIDSHIPS);

    for (const s of sidelights) {
      // 3(b), and 2(g): three quarters is the International figure. The Inland
      // one, a metre lower, is met with it.
      if (foremost) {
        expect(s.fore).toBeLessThanOrEqual(foremost.fore);
        expect(above(s)).toBeLessThanOrEqual(0.75 * above(foremost));
        expect(foremost.height - s.height).toBeGreaterThan(LENGTH / 50);
      }
      expect(Math.sign(s.side)).toBe(s.kind === 'starboard' ? 1 : -1);
    }

    // 2(f)(i): masthead lights above every other light. 2(f)(ii) lets the
    // lights of Rules 27(b)(i) and 28 go above the after one.
    if (masts.length > 0) {
      const lowest = Math.min(...masts.map((l) => l.height));
      const others = v.lights.filter((l) => l.kind !== 'masthead');
      for (const l of others) {
        if (l.height < lowest) continue;
        expect(['27(b)(i)', '28'], `${v.id}: ${lightName(l)}`).toContain(l.rule);
        expect(l.height).toBeGreaterThan(Math.max(...masts.map((m) => m.height)));
      }
    }

    // 2(i)(iii): three in a vertical line are equally spaced.
    const columns = new Map<string, number[]>();
    for (const l of v.lights.filter((l) => l.kind === 'allRound' || l.kind === 'masthead')) {
      const key = `${l.rule} ${l.fore} ${l.side}`;
      columns.set(key, [...(columns.get(key) ?? []), l.height].sort((a, b) => b - a));
    }
    for (const c of columns.values()) {
      if (c.length === 3) expect(near(c[0] - c[1], c[1] - c[2])).toBe(true);
    }

    // 2(j): a fishing vessel's lower light, at least twice the gap between the
    // pair above her sidelights.
    const pair = v.lights.filter((l) => /^26\([bc]\)\(i\)$/.test(l.rule)).sort((a, b) => b.height - a.height);
    if (pair.length > 0) {
      expect(pair).toHaveLength(2);
      for (const s of sidelights) {
        expect(pair[1].height - s.height).toBeGreaterThanOrEqual(2 * (pair[0].height - pair[1].height));
      }
    }

    // 2(k): the forward anchor light higher than the after one, by 4.5 metres
    // in 50.
    const [fwd, aft] = ['30(a)(i)', '30(a)(ii)'].map((r) => v.lights.find((l) => l.rule === r));
    if (fwd && aft) {
      expect(fwd.fore).toBeGreaterThan(aft.fore);
      expect(fwd.height - aft.height).toBeGreaterThanOrEqual((4.5 / 50) * LENGTH);
      expect(above(fwd)).toBeGreaterThanOrEqual((6 / 50) * LENGTH);
    }

    // Rule 24(a)(iv): the towing light in a vertical line above the sternlight.
    for (const t of of(v, 'towing')) {
      const [stern] = of(v, 'stern');
      expect([t.fore, t.side]).toEqual([stern.fore, stern.side]);
      expect(t.height).toBeGreaterThan(stern.height);
    }
  });

  it('covers every rule on some vessel', () => {
    const count = (test: (v: Vessel) => boolean) => VESSELS.filter(test).length;
    expect(count((v) => new Set(of(v, 'masthead').map((l) => l.fore)).size === 2)).toBe(2);
    expect(count((v) => new Set(of(v, 'masthead').map((l) => l.fore)).size === 1)).toBe(6);
    expect(count((v) => v.lights.some((l) => l.rule.startsWith('26')))).toBe(4);
    expect(count((v) => v.lights.some((l) => l.rule === '30(a)(ii)'))).toBe(2);
    expect(count((v) => v.lights.some((l) => l.rule === '28'))).toBe(1);
  });
});

describe('fair views', () => {
  // The same comparison written another way: colours from the top down, and the
  // lights grouped into the vertical lines they form.
  const looks = (v: Vessel, b: number) => {
    const { seen } = viewFrom(v, b);
    const rows = [...new Set(seen.map((s) => s.light.height))].map((h) =>
      seen.filter((s) => s.light.height === h).map((s) => s.light.colour + (s.light.flashing ? '!' : '')).sort().join('+')
    );
    return JSON.stringify([rows, seen.map((s) => s.inLine).join()]);
  };

  it('every vessel has at least one, and this many of the 72', () => {
    expect(Object.fromEntries(VESSELS.map((v) => [v.id, FAIR[v.id].length]))).toEqual({
      'power-under-50': 45,
      'power-50-or-more': 44,
      'air-cushion': 72,
      sailing: 45,
      'sailing-optional': 72,
      'trawling-making-way': 72,
      'trawling-not-making-way': 72,
      'fishing-making-way': 72,
      'fishing-not-making-way': 72,
      pilot: 72,
      'nuc-making-way': 72,
      'nuc-not-making-way': 72,
      'ram-making-way': 72,
      'ram-not-making-way': 72,
      'constrained-by-draft': 72,
      mineclearance: 66,
      'towing-200-or-less': 44,
      'towing-over-200': 45,
      'anchored-under-50': 72,
      'anchored-50-or-more': 72,
      'aground-50-or-more': 72,
    });
  });

  it('are shown by no other vessel from any side, but for the lone white light', () => {
    for (const v of VESSELS) {
      const others = VESSELS.filter((o) => o.id !== v.id);
      const shownByOthers = new Set(others.flatMap((o) => BEARINGS.map((b) => looks(o, b))));
      for (const b of FAIR[v.id]) {
        expect(shownByOthers.has(looks(v, b)), `${v.id} at ${b}`).toBe(v.id === 'anchored-under-50');
      }
    }
    expect(couldShow(viewFrom(vesselById('anchored-under-50'), 0).signature)).toEqual([
      'power-under-50', 'power-50-or-more', 'sailing', 'anchored-under-50',
    ]);
  });

  it('leave out what the plan says they do', () => {
    // From astern a power-driven vessel is one white light, and the two tows
    // are the same yellow over white.
    for (const id of ['power-under-50', 'power-50-or-more', 'sailing', 'towing-200-or-less', 'towing-over-200'] as const) {
      expect(FAIR[id].every((b) => Math.abs(b) < 112.5), id).toBe(true);
    }
    // From right ahead two masts line up, like a tow.
    expect(FAIR['power-50-or-more']).not.toContain(0);
    expect(FAIR['towing-200-or-less']).not.toContain(0);
    // From abeam the lights at her yard ends are one behind the other.
    expect(BEARINGS.filter((b) => !FAIR.mineclearance.includes(b))).toEqual([-95, -90, -85, 85, 90, 95]);
  });

  it('would leave a vessel aground under 50 metres none: not under command looks the same', () => {
    const [red1, red2, white] = vesselById('aground-50-or-more').lights;
    const shorter: Vessel = { ...vesselById('aground-50-or-more'), lights: [red1, red2, { ...white, fore: 0.75, height: 0.75 }] };
    const nuc = new Set(BEARINGS.map((b) => viewFrom(vesselById('nuc-making-way'), b).signature));
    const alone = BEARINGS.filter((b) => !nuc.has(viewFrom(shorter, b).signature));
    // Only end on, where nothing but the gap between the lights is different.
    expect(alone.every((b) => Math.abs(Math.sin((b * Math.PI) / 180)) < 0.11)).toBe(true);
  });

  it('tell restricted from fishing by the spacing Annex I 2(j) requires', () => {
    const fishing = viewFrom(vesselById('fishing-making-way'), -40);
    const restricted = viewFrom(vesselById('ram-not-making-way'), -40);
    expect(fishing.seen.map((s) => s.light.colour)).toEqual(['red', 'white', 'red']);
    expect(restricted.seen.map((s) => s.light.colour)).toEqual(['red', 'white', 'red']);
    expect(Math.abs(fishing.seen[2].x - fishing.seen[1].x)).toBeLessThan(0.08);
    expect(fishing.seen.map((s) => s.inLine)).toEqual([false, true, false]);
    expect(restricted.seen.map((s) => s.inLine)).toEqual([false, true, true]);
  });
});

describe('the questions', () => {
  const byName = (name: string) => VESSELS.find((v) => v.name === name)!;
  const asked = Array.from({ length: 2000 }, (_, i) => askAbout(VESSELS[i % VESSELS.length].id));

  it('2,000 of them: four options, and exactly one could show the view', () => {
    for (const q of asked) {
      const right = vesselById(q.vessel);
      expect(FAIR[q.vessel]).toContain(q.bearing);
      expect(new Set(q.options).size).toBe(4);
      const { signature } = viewFrom(right, q.bearing);
      const could = q.options.map(byName).filter((v) => BEARINGS.some((b) => viewFrom(v, b).signature === signature));
      expect(could.map((v) => v.id), `${q.vessel} at ${q.bearing}`).toEqual([q.vessel]);
      // Nor a name that is true of her as well.
      for (const o of q.options) expect(right.also ?? []).not.toContain(byName(o).id);
    }
  });

  it('follow the answer-length rule', () => {
    let longest = 0;
    let shortest = 0;
    for (const { vessel, options } of asked) {
      const right = vesselById(vessel).name;
      const wrong = options.filter((o) => o !== right).map((o) => o.length);
      expect(right.length, right).toBeLessThanOrEqual(LONGEST * Math.max(...wrong));
      if (right.length > Math.max(...wrong)) longest++;
      if (right.length < Math.min(...wrong)) shortest++;
    }
    expect(longest / asked.length).toBeLessThanOrEqual(0.35);
    expect(shortest / asked.length).toBeLessThanOrEqual(0.25);
  });

  it('offer the vessels people mix up', () => {
    const wrongs = (id: VesselId) => new Set(asked.filter((q) => q.vessel === id).flatMap((q) => q.options.map((o) => byName(o).id)));
    for (const [a, b] of [
      ['trawling-making-way', 'fishing-making-way'],
      ['trawling-not-making-way', 'fishing-not-making-way'],
      ['towing-200-or-less', 'towing-over-200'],
      ['nuc-not-making-way', 'aground-50-or-more'],
      ['pilot', 'fishing-making-way'],
      ['power-under-50', 'power-50-or-more'],
      ['anchored-50-or-more', 'anchored-under-50'],
    ] as [VesselId, VesselId][]) {
      expect(wrongs(a), `${a} / ${b}`).toContain(b);
      expect(wrongs(b), `${b} / ${a}`).toContain(a);
    }
    // And not the same three every time.
    for (const v of VESSELS) expect(wrongs(v.id).size, v.id).toBeGreaterThan(4);
  });
});

describe('the description', () => {
  it('is enough to answer from: no other vessel has one like it', () => {
    const said = new Map<string, Set<string>>();
    for (const v of VESSELS) for (const b of BEARINGS) {
      const text = describeView(v, b);
      said.set(text, (said.get(text) ?? new Set()).add(v.id));
    }
    for (const v of VESSELS) {
      if (v.id === 'anchored-under-50') continue;
      for (const b of FAIR[v.id]) expect([...said.get(describeView(v, b))!], `${v.id} at ${b}`).toEqual([v.id]);
    }
  });

  it('never names a light, her side, her work or anything of hers', () => {
    const words =
      /mast|sidelight|stern|all-round|towing|anchor|sector|degree|vessel|ship|\bher\b|\bshe\b|\bbow\b|port|starboard|power|sail|trawl|fish|pilot|command|restrict|draft|mine|tow\b|aground|cushion|yard|rule/i;
    for (const v of VESSELS) for (const b of BEARINGS) expect(describeView(v, b)).not.toMatch(words);
  });

  it('reads like this', () => {
    expect(describeView(vesselById('ram-making-way'), 50)).toBe(
      'Five lights, from the top down: a white light very high, well to the right; a red light high, in the middle; ' +
        'a white light directly under it, in the same vertical line; a red light directly under it, in the same vertical line; ' +
        'a green light low, in the middle. Nothing else shows on the dark water.'
    );
  });
});

// docs/night-lights-table.md is this table printed out, to be read against the
// book. After a change here, write it again with
// `npx vitest run src/__tests__/lightsTable.test.ts -u`.
describe('docs/night-lights-table.md', () => {
  const place = (l: Light) => {
    const along = l.fore > 0.5 ? 'forward' : l.fore > AMIDSHIPS + 0.1 ? 'forward of amidships' : l.fore > -0.3 ? 'amidships' : l.fore > -0.9 ? 'aft' : 'at the stern';
    return `${along}, ${l.side === 0 ? 'centreline' : l.side > 0 ? 'starboard side' : 'port side'}`;
  };
  const text = [
    '# Night lights: the table',
    '',
    'Printed from `src/drills/lights/table.ts` by `lightsTable.test.ts`, which fails if the two differ. Do not edit it by hand.',
    '',
    'Checked against 33 CFR 83 and 84 (Inland Rules and Annex I, eCFR, 2026-12-22) and the International Rules as amended to',
    "Resolution A.1085(28), as NOAA prints them in Coast Pilot 4, 58th edition (chapter 2; compared 2026-12-24).",
    '',
    `Fair views are counted every 5 degrees, out of ${BEARINGS.length}. A view is fair when no other vessel here could show it from any side`,
    'and all its lights can be counted. The lone white light at anchor is the exception.',
    '',
    'Height is on the scale of the drawing: the deck is at 0.3 and her length is 2.1.',
    '',
    '| Vessel | Rule | Lights | Fair views |',
    '|---|---|---|---|',
    ...VESSELS.map((v) => `| ${v.name} | ${citationOf(v as unknown as ColregsQuestion)} | ${v.lights.length} | ${FAIR[v.id].length} |`),
    ...VESSELS.flatMap((v) => [
      '',
      `## ${v.name}`,
      '',
      `Fair views: ${FAIR[v.id].length}. Ledger: \`${itemId(v.id)}\`.`,
      '',
      '| Light, top to bottom | Degrees | Rule | Where | Height |',
      '|---|---|---|---|---|',
      ...[...v.lights]
        .sort((a, b) => b.height - a.height)
        .map((l) => `| ${lightName(l)} | ${KINDS[l.kind].degrees} | ${l.rule} | ${place(l)} | ${l.height.toFixed(2)} |`),
      '',
      v.explanation,
    ]),
    '',
  ].join('\n');

  it('is this table', async () => {
    await expect(text).toMatchFileSnapshot('../../docs/night-lights-table.md');
  });
});
