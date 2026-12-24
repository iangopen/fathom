import { shuffle } from '../../lib/shuffle';
import { capitalise, colourName, countWord } from '../../lib/visualA11y';

// Night lights. VESSELS is the one table: the scene, the diagram from above,
// the list of lights, the description, the questions, the options and the
// explanations are all read from it. lightsTable.test.ts holds it to Rule 21
// and Annex I, and docs/night-lights-table.md is printed from it.
//
// The design is design/night-lights-mockup.html.

export const LIGHTS_TITLE = 'Night lights';
export const LIGHTS_BLURB = 'Say what a vessel is from the lights she shows at night.';
export const LIGHTS_PROMPT = 'What is this vessel?';
// Said in the question while the light cannot flash (reduced motion).
export const FLASHING_NOTE = 'The yellow light is flashing.';

// ── The kinds of light, and Rule 21's sectors ────────────────────────────
//
// Bearings are where YOU are, seen from her: degrees clockwise from right
// ahead, so 90 is her starboard beam and -90 (or 270) her port beam.

const ABAFT = 90 + 22.5;
// Each sidelight shows this far across the bow. Annex I section 9(a)(i) wants
// the cut-off between 1 and 3 degrees outside the sector, so from right ahead
// both are in sight.
const CROSS = 1;

export const KINDS = {
  masthead: { name: 'Masthead light', from: -ABAFT, to: ABAFT, degrees: 225 },
  starboard: { name: 'Green sidelight', from: -CROSS, to: ABAFT, degrees: 112.5 },
  port: { name: 'Red sidelight', from: -ABAFT, to: CROSS, degrees: 112.5 },
  stern: { name: 'Sternlight', from: ABAFT, to: 360 - ABAFT, degrees: 135 },
  towing: { name: 'Towing light', from: ABAFT, to: 360 - ABAFT, degrees: 135 },
  allRound: { name: 'all-round light', from: -180, to: 180, degrees: 360 },
} as const;
export type Kind = keyof typeof KINDS;

export const COLOURS = { white: '#ffffff', red: '#ff4b3e', green: '#2fe07a', yellow: '#ffd21f' } as const;
export type Colour = keyof typeof COLOURS;

export interface Light {
  kind: Kind;
  colour: Colour;
  // Fore and aft: her stem is at STEM, her stern at STERN, amidships between.
  fore: number;
  // Athwartships, starboard positive. 0 is the centreline.
  side: number;
  // Above the waterline.
  height: number;
  // The Rule that prescribes it.
  rule: string;
  flashing?: true;
}

// The hull every light is placed on. Heights are larger than life, so lights in
// one line read apart on a phone.
export const STEM = 1.1;
export const STERN = -1;
export const LENGTH = STEM - STERN;
export const AMIDSHIPS = (STEM + STERN) / 2;
// The uppermost continuous deck, which Annex I measures heights from.
export const DECK = 0.3;

export function lightName({ kind, colour, flashing }: Light): string {
  if (kind !== 'allRound') return KINDS[kind].name;
  return capitalise(`${flashing ? 'flashing ' : ''}${colour} ${KINDS.allRound.name}`);
}

export function inSight({ kind }: Light, bearing: number): boolean {
  const { from, to } = KINDS[kind];
  return [bearing - 360, bearing, bearing + 360].some((b) => b >= from && b <= to);
}

// ── The vessels ──────────────────────────────────────────────────────────

const masthead = (rule: string, fore: number, height: number): Light => ({
  kind: 'masthead', colour: 'white', fore, side: 0, height, rule,
});
const allRound = (rule: string, colour: Colour, fore: number, height: number, side = 0): Light => ({
  kind: 'allRound', colour, fore, side, height, rule,
});
// Sidelights and a sternlight, under whichever paragraphs prescribe them.
const running = (sidelights: string, sternlight = sidelights): Light[] => [
  { kind: 'starboard', colour: 'green', fore: 0.3, side: 0.26, height: 0.42, rule: sidelights },
  { kind: 'port', colour: 'red', fore: 0.3, side: -0.26, height: 0.42, rule: sidelights },
  { kind: 'stern', colour: 'white', fore: STERN, side: 0, height: 0.36, rule: sternlight },
];
const towingLight: Light = {
  kind: 'towing', colour: 'yellow', fore: STERN, side: 0, height: 0.54, rule: '24(a)(iv)',
};
const anchorLights: Light[] = [
  allRound('30(a)(i)', 'white', 0.8, 1),
  allRound('30(a)(ii)', 'white', -0.95, 0.5),
];

export interface Vessel {
  // Answers are recorded under it (itemId), so it must never change.
  id: string;
  // The option. It must not say a colour or a light: that is on the screen.
  name: string;
  lights: Light[];
  // Drawn with sails after the answer, instead of a deckhouse.
  sail?: true;
  // Vessels whose name is also true of her, so never a wrong option here.
  also?: readonly string[];
  // Opens with her Rule, which citationOf reads.
  explanation: string;
}

// "Probably 50 metres or more" is deliberate: a shorter vessel may show the
// second masthead light or the second anchor light.
const VESSEL_LIST = [
  {
    id: 'power-under-50',
    name: 'Ordinary power-driven vessel underway, under 50 metres',
    lights: [masthead('23(a)(i)', 0.4, 0.95), ...running('23(a)(iii)', '23(a)(iv)')],
    explanation:
      'Rule 23(a): A masthead light with sidelights and a sternlight is a power-driven vessel underway. She shows the same whether she is moving or stopped. A vessel of 50 metres or more must show a second masthead light, further aft and higher, so one alone means she is shorter than that.',
  },
  {
    id: 'power-50-or-more',
    name: 'Ordinary power-driven vessel underway, probably 50 metres or more',
    lights: [masthead('23(a)(i)', 0.6, 0.8), masthead('23(a)(ii)', -0.45, 1.2), ...running('23(a)(iii)', '23(a)(iv)')],
    explanation:
      'Rule 23(a): Two masthead lights on separate masts, the after one higher, is a power-driven vessel that is probably 50 metres or more. At that length she must show both. A shorter vessel may, so the second light does not prove it. From right ahead the two line up and look like a vessel towing.',
  },
  {
    id: 'air-cushion',
    name: 'Air-cushion vessel, not in displacement mode',
    lights: [
      masthead('23(a)(i)', 0.4, 1.2),
      { ...allRound('23(b)', 'yellow', -0.1, 0.95), flashing: true },
      ...running('23(a)(iii)', '23(a)(iv)'),
    ],
    explanation:
      'Rule 23(b): An air-cushion vessel riding on her cushion adds an all-round flashing yellow light to the lights of a power-driven vessel. Wind can push her sideways over the water, so she may not be going the way her sidelights suggest. A towing light is yellow too, but it is steady and shows only from astern.',
  },
  {
    id: 'sailing',
    name: 'Sailing vessel underway',
    lights: running('25(a)(i)', '25(a)(ii)'),
    sail: true,
    explanation:
      'Rule 25(a): Sidelights and a sternlight with no masthead light is a sailing vessel underway. Once she uses her engine she is a power-driven vessel and must show a masthead light. A vessel being towed shows the same lights, under Rule 24(e), so look ahead of her for the vessel that is towing.',
  },
  {
    id: 'sailing-optional',
    name: 'Sailing vessel underway, with the optional lights aloft',
    lights: [allRound('25(c)', 'red', 0.15, 1.5), allRound('25(c)', 'green', 0.15, 1.33), ...running('25(a)(i)', '25(a)(ii)')],
    sail: true,
    also: ['sailing'],
    explanation:
      'Rule 25(c): Red over green at the top of the mast is a sailing vessel. She may add these two all-round lights to her sidelights and sternlight, but not to the combined lantern allowed to one under 20 metres. "Red over green, sailing machine" is the rhyme.',
  },
  {
    id: 'trawling-making-way',
    name: 'Fishing by trawling, making way',
    lights: [allRound('26(b)(i)', 'green', 0, 1.2), allRound('26(b)(i)', 'white', 0, 1), ...running('26(b)(iii)')],
    explanation:
      'Rule 26(b): Green over white is trawling, which means dragging a net or other gear through the water. Sidelights and a sternlight are added only when she is making way. She shows no masthead light, so she is under 50 metres: a longer trawler must add one, abaft the green light and higher.',
  },
  {
    id: 'trawling-not-making-way',
    name: 'Fishing by trawling, not making way',
    lights: [allRound('26(b)(i)', 'green', 0, 1.2), allRound('26(b)(i)', 'white', 0, 1)],
    explanation:
      'Rule 26(b): Green over white is trawling. She shows no sidelights and no sternlight, so she is not making way through the water. Rule 26(a) gives a fishing vessel these same lights underway or at anchor, so she adds no anchor light.',
  },
  {
    id: 'fishing-making-way',
    name: 'Fishing other than trawling, making way',
    lights: [allRound('26(c)(i)', 'red', 0, 1.2), allRound('26(c)(i)', 'white', 0, 1), ...running('26(c)(iii)')],
    explanation:
      'Rule 26(c): Red over white is fishing with gear other than a trawl. Sidelights and a sternlight are added only when she is making way. If her gear reaches out more than 150 metres, she shows one more all-round white light on that side, so keep clear of it.',
  },
  {
    id: 'fishing-not-making-way',
    name: 'Fishing other than trawling, not making way',
    lights: [allRound('26(c)(i)', 'red', 0, 1.2), allRound('26(c)(i)', 'white', 0, 1)],
    explanation:
      'Rule 26(c): Red over white is fishing with gear other than a trawl. She shows no sidelights and no sternlight, so she is not making way through the water. Turn the pair over, white over red, and it is a pilot vessel.',
  },
  {
    id: 'pilot',
    name: 'Pilot vessel on duty, underway',
    lights: [allRound('29(a)(i)', 'white', 0, 1.2), allRound('29(a)(i)', 'red', 0, 1), ...running('29(a)(ii)')],
    explanation:
      'Rule 29(a): White over red at or near the masthead is a vessel on pilotage duty. Underway she adds sidelights and a sternlight, moving or not; at anchor she adds anchor lights instead. Turn the pair over, red over white, and it is a vessel fishing.',
  },
  {
    id: 'nuc-making-way',
    name: 'Not under command, making way',
    lights: [allRound('27(a)(i)', 'red', 0, 1.2), allRound('27(a)(i)', 'red', 0, 1), ...running('27(a)(iii)')],
    explanation:
      'Rule 27(a): Two all-round red lights in a line is a vessel not under command. Sidelights and a sternlight say she is still making way, though she cannot keep clear of you. From astern she shows two reds and a white, and a vessel aground that is under 50 metres can look the same.',
  },
  {
    id: 'nuc-not-making-way',
    name: 'Not under command, not making way',
    lights: [allRound('27(a)(i)', 'red', 0, 1.2), allRound('27(a)(i)', 'red', 0, 1)],
    explanation:
      'Rule 27(a): Two all-round red lights and nothing else is a vessel not under command and not making way. Making way, she would add sidelights and a sternlight. A vessel aground shows two reds as well, but always with her anchor light or lights, under Rule 30(d).',
  },
  {
    id: 'ram-making-way',
    name: 'Restricted in her ability to manoeuvre, making way',
    lights: [
      masthead('27(b)(iii)', 0.4, 1.3),
      allRound('27(b)(i)', 'red', -0.1, 1.1),
      allRound('27(b)(i)', 'white', -0.1, 0.93),
      allRound('27(b)(i)', 'red', -0.1, 0.76),
      ...running('27(b)(iii)'),
    ],
    explanation:
      'Rule 27(b): Red, white, red in a line is a vessel restricted in her ability to manoeuvre by the work she is doing, such as laying a buoy or a cable. The masthead light, sidelights and sternlight are added when she is making way.',
  },
  {
    id: 'ram-not-making-way',
    name: 'Restricted in her ability to manoeuvre, not making way',
    lights: [
      allRound('27(b)(i)', 'red', -0.1, 1.1),
      allRound('27(b)(i)', 'white', -0.1, 0.93),
      allRound('27(b)(i)', 'red', -0.1, 0.76),
    ],
    explanation:
      'Rule 27(b): Red, white, red in a line and nothing else is a vessel restricted in her ability to manoeuvre and not making way. Making way, she would add a masthead light, sidelights and a sternlight. At anchor she would add her anchor light or lights.',
  },
  {
    id: 'constrained-by-draft',
    name: 'Constrained by her draft',
    lights: [
      masthead('23(a)(i)', 0.6, 0.75),
      masthead('23(a)(ii)', -0.45, 1),
      allRound('28', 'red', -0.45, 1.46),
      allRound('28', 'red', -0.45, 1.31),
      allRound('28', 'red', -0.45, 1.16),
      ...running('23(a)(iii)', '23(a)(iv)'),
    ],
    explanation:
      'Rule 28: Three all-round red lights in a line, added to the lights of a power-driven vessel, is a vessel constrained by her draft. This is in the International Rules only: the Inland Rules have no such vessel, and their Rule 28 is left blank. The three reds are optional even where the Rule applies.',
  },
  {
    id: 'mineclearance',
    name: 'Engaged in mineclearance, underway',
    lights: [
      masthead('23(a)(i)', 0.4, 1.35),
      allRound('27(f)', 'green', 0.4, 1.15),
      allRound('27(f)', 'green', 0.4, 0.95, 0.3),
      allRound('27(f)', 'green', 0.4, 0.95, -0.3),
      ...running('23(a)(iii)', '23(a)(iv)'),
    ],
    // Rule 3(g) counts her as restricted, though Rule 27(b) gives her other lights.
    also: ['ram-making-way', 'ram-not-making-way'],
    explanation:
      'Rule 27(f): Three all-round green lights, one near the foremast head and one at each end of the fore yard, is a vessel clearing mines. She adds them to the lights of a power-driven vessel. It is dangerous to come within 1000 metres of her.',
  },
  {
    id: 'towing-200-or-less',
    name: 'Towing, tow 200 metres or less',
    lights: [masthead('24(a)(i)', 0.4, 1.15), masthead('24(a)(i)', 0.4, 0.95), ...running('24(a)(ii)', '24(a)(iii)'), towingLight],
    explanation:
      'Rule 24(a): Two masthead lights in one line is a vessel towing, with 200 metres or less from her stern to the after end of the tow. From astern she shows a yellow towing light over her sternlight. A vessel pushing ahead or towing alongside looks the same from forward, under Rule 24(c). From astern that one shows a sternlight alone under the International Rules, and two yellow lights under the Inland Rules.',
  },
  {
    id: 'towing-over-200',
    name: 'Towing, tow over 200 metres',
    lights: [
      masthead('24(a)(i)', 0.4, 1.33),
      masthead('24(a)(i)', 0.4, 1.14),
      masthead('24(a)(i)', 0.4, 0.95),
      ...running('24(a)(ii)', '24(a)(iii)'),
      towingLight,
    ],
    explanation:
      'Rule 24(a): Three masthead lights in one line is a vessel towing, with more than 200 metres from her stern to the after end of the tow. The third light is the warning, so never pass close behind her. From astern a yellow towing light shows over her sternlight, whatever the length of the tow.',
  },
  {
    id: 'anchored-under-50',
    name: 'At anchor, under 50 metres',
    lights: [allRound('30(b)', 'white', 0.75, 0.8)],
    explanation:
      'Rule 30(b): One all-round white light is a vessel under 50 metres at anchor. Be careful with it at sea, because a lone white light may also be a sternlight: a power-driven or sailing vessel looks the same from astern. Watch whether it moves before you decide.',
  },
  {
    id: 'anchored-50-or-more',
    name: 'At anchor, probably 50 metres or more',
    lights: anchorLights,
    explanation:
      'Rule 30(a): An all-round white light forward and a lower one at the stern is a vessel at anchor, probably 50 metres or more. At that length she must show both, and a shorter vessel may. Underway it is the other way about: the after masthead light is the higher one, and sidelights show too.',
  },
  {
    id: 'aground-50-or-more',
    name: 'Aground, probably 50 metres or more',
    lights: [
      allRound('30(d)(i)', 'red', 0, 1.2),
      allRound('30(d)(i)', 'red', 0, 1),
      allRound('30(a)(i)', 'white', 0.8, 0.8),
      allRound('30(a)(ii)', 'white', -0.95, 0.5),
    ],
    explanation:
      'Rule 30(d): Two all-round red lights with the lights of a vessel at anchor is a vessel aground. Two white lights mean she is probably 50 metres or more; a shorter one may show only one. Two reds without any anchor light would be a vessel not under command.',
  },
] as const satisfies readonly Vessel[];

export type VesselId = (typeof VESSEL_LIST)[number]['id'];
export const VESSELS: readonly (Vessel & { id: VesselId })[] = VESSEL_LIST;
export const vesselById = (id: VesselId): Vessel & { id: VesselId } => VESSELS.find((v) => v.id === id)!;

// The ledger's key for a vessel.
export const itemId = (id: string): string => `lights:${id}`;

// ── What is seen from a bearing ──────────────────────────────────────────

export const STEP = 5;
export const BEARINGS: readonly number[] = Array.from({ length: 360 / STEP }, (_, i) => i * STEP - 180);

// How far right of the middle of the scene a point of hers is drawn.
export function across(fore: number, side: number, bearing: number): number {
  const t = (bearing * Math.PI) / 180;
  return fore * Math.sin(t) - side * Math.cos(t);
}

// Closer than this across, two lights read as one above the other.
const IN_LINE = 0.08;
// Closer than this both ways, two of one colour read as one light: a dot's
// width in the scene.
const RUN_TOGETHER = 0.055;
const EPSILON = 1e-9;

export interface Seen {
  light: Light;
  x: number;
  // Directly under the light before it, as part of one vertical line. Annex I
  // spaces the lights of a line equally (2(i)) and hangs the sidelights at
  // least twice as far below a fishing vessel's pair (2(j)), so a light that
  // far below a pair is not part of its line.
  inLine: boolean;
}

export interface View {
  seen: Seen[];
  // Two of her lights run together from here, so they cannot be counted.
  blurred: boolean;
  // Two views are the same when this matches: the colours from top to bottom,
  // and which of them line up.
  signature: string;
}

export function viewFrom(vessel: Vessel, bearing: number): View {
  const all = vessel.lights
    .filter((light) => inSight(light, bearing))
    .map((light) => ({ light, x: across(light.fore, light.side, bearing) }))
    .sort((a, b) => b.light.height - a.light.height || a.x - b.x);
  const apart = all.filter(
    (a, i) =>
      !all.slice(0, i).some(
        (b) =>
          a.light.colour === b.light.colour &&
          Math.abs(a.x - b.x) < RUN_TOGETHER &&
          Math.abs(a.light.height - b.light.height) < RUN_TOGETHER
      )
  );
  const seen: Seen[] = [];
  apart.forEach(({ light, x }, i) => {
    const above = apart[i - 1];
    let inLine = above !== undefined && above.light.height > light.height && Math.abs(above.x - x) < IN_LINE;
    if (inLine && seen[i - 1].inLine) {
      const pair = apart[i - 2].light.height - above.light.height;
      inLine = above.light.height - light.height < 2 * pair - EPSILON;
    }
    seen.push({ light, x, inLine });
  });
  // Lights level with each other have no order from top to bottom.
  const words = seen.map(({ light, inLine }) => `${inLine ? '|' : ' '}${light.colour}${light.flashing ? '*' : ''}`);
  const bands: string[] = [];
  seen.forEach(({ light }, i) => {
    if (i > 0 && seen[i - 1].light.height === light.height) bands[bands.length - 1] += `=${words[i]}`;
    else bands.push(words[i]);
  });
  return {
    seen,
    blurred: apart.length < all.length,
    signature: bands.map((band) => band.split('=').sort().join('=')).join(','),
  };
}

const SHOWS = new Map(VESSELS.map((v) => [v.id, new Set(BEARINGS.map((b) => viewFrom(v, b).signature))]));

// Every vessel that could show this view from some side.
export const couldShow = (signature: string): VesselId[] =>
  VESSELS.filter((v) => SHOWS.get(v.id)!.has(signature)).map((v) => v.id);

// The one exception to "never ask a view that another vessel could show". She
// is never offered against one that could, and her explanation says so.
const LONE_WHITE: VesselId = 'anchored-under-50';

// The bearings a vessel is asked from.
export const FAIR: Record<VesselId, number[]> = Object.fromEntries(
  VESSELS.map((v) => [
    v.id,
    BEARINGS.filter((b) => {
      const view = viewFrom(v, b);
      return !view.blurred && (v.id === LONE_WHITE || couldShow(view.signature).length === 1);
    }),
  ])
) as Record<VesselId, number[]>;

// ── The question ─────────────────────────────────────────────────────────

// How many lights apart two vessels are: a light added, taken away, changed or
// moved in the order from top to bottom each counts one.
function lightsApart(a: Vessel, b: Vessel): number {
  const row = (v: Vessel) =>
    [...v.lights].sort((p, q) => q.height - p.height).map((l) => `${l.kind}${l.colour}${l.flashing ?? ''}`);
  const [from, to] = [row(a), row(b)];
  let last = to.map((_, i) => i + 1);
  last.unshift(0);
  from.forEach((light, i) => {
    const next = [i + 1];
    to.forEach((other, j) => next.push(Math.min(last[j + 1] + 1, next[j] + 1, last[j] + Number(light !== other))));
    last = next;
  });
  return last[to.length];
}

// The answer-length rule: the right answer is never over 1.25 times the
// longest wrong one.
export const LONGEST = 1.25;

export interface LightsQuestion {
  vessel: VesselId;
  bearing: number;
  // Four names, in the order they are shown.
  options: string[];
}

// Three wrong names for this view. Two are the nearest to her by their lights,
// the mistakes people make; the third is drawn from the next few, so the same
// vessel does not always come with the same options.
function wrongFor(vessel: Vessel & { id: VesselId }, bearing: number): string[] {
  const taken = new Set<string>([vessel.id, ...(vessel.also ?? []), ...couldShow(viewFrom(vessel, bearing).signature)]);
  const near = shuffle(VESSELS.filter((v) => !taken.has(v.id)))
    .map((v) => ({ v, apart: lightsApart(vessel, v) }))
    .sort((a, b) => a.apart - b.apart)
    .map(({ v }) => v.name);
  const picked = near.slice(0, 2);
  // The answer-length rule (answerLength.test.ts), kept by the third name: long
  // enough that the right one does not stand out, and often enough a shorter
  // one that being the shortest says nothing either.
  const length = vessel.name.length;
  const third = [...shuffle(near.slice(2, 7)), ...near.slice(7)].filter((name) =>
    [...picked, name].some((n) => length <= n.length * LONGEST)
  );
  const shorter = picked.every((n) => n.length > length) && Math.random() < 0.5 && third.find((n) => n.length < length);
  return [...picked, shorter || third[0]];
}

const oneOf = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

export function askAbout(id: VesselId): LightsQuestion {
  const vessel = vesselById(id);
  const bearing = oneOf(FAIR[id]);
  return { vessel: id, bearing, options: shuffle([vessel.name, ...wrongFor(vessel, bearing)]) };
}

// ── In words ─────────────────────────────────────────────────────────────
//
// What a sighted player sees and nothing else: colours, how high, how far
// across, and which are in line. Never a light's name, or hers.

const heightWords = (height: number): string =>
  height < 0.6 ? 'low' : height < 0.9 ? 'at middle height' : height < 1.25 ? 'high' : 'very high';

function acrossWords(x: number): string {
  const far = Math.abs(x);
  if (far < IN_LINE) return 'in the middle';
  return `${far < 0.3 ? 'a little' : far < 0.7 ? 'well' : 'far'} to the ${x < 0 ? 'left' : 'right'}`;
}

export function describeView(vessel: Vessel, bearing: number): string {
  const { seen } = viewFrom(vessel, bearing);
  const parts = seen.map(({ light, x, inLine }, i) => {
    const what = `a ${light.flashing ? 'flashing ' : ''}${colourName(COLOURS[light.colour])} light`;
    if (inLine) return `${what} directly under it, in the same vertical line`;
    const above = seen[i - 1];
    const place = `${heightWords(light.height)}, ${acrossWords(x)}`;
    if (above && above.light.height === light.height) return `${what} level with it, ${acrossWords(x)}`;
    // Under a pair but too far down to belong to it.
    if (above && Math.abs(above.x - x) < IN_LINE) return `${what} ${place}, under the last but a long way below it`;
    return `${what} ${place}`;
  });
  const count = seen.length === 1 ? 'One light' : `${capitalise(countWord(seen.length))} lights, from the top down`;
  return `${count}: ${parts.join('; ')}. Nothing else shows on the dark water.`;
}

// Where the player is, for the diagram shown after the answer.
export function standing(bearing: number): string {
  const b = Math.abs(bearing);
  const side = bearing > 0 ? 'starboard' : 'port';
  if (b === 0) return 'You are right ahead of her.';
  if (b === 180) return 'You are right astern of her.';
  if (b === 90) return `You are on her ${side} beam.`;
  return b < 90
    ? `You are ${b} degrees off her bow, to ${side}.`
    : `You are ${180 - b} degrees off her stern, to ${side}.`;
}
