import {
  COLREGS_DECK_BY_CATEGORY,
  COLREGS_QUESTIONS,
  ColregsCategory,
  ColregsQuestion,
} from '../drills/colregs/constants';
import { BELLS_ITEMS } from '../drills/bells/table';
import { COMPASS_POINTS, RELATIVE_POINTS } from '../drills/compass/constants';
import { SEMAPHORE_ITEMS } from '../drills/semaphore/table';
import { HOIST_ITEMS } from '../drills/hoists/table';
import { PICTURE_DRILLS, PictureDrillId } from './pictureDrills';
import { CompetitionChoice, competitionById, competitionCovers, competitionDepth } from './competitions';
import {
  Progress,
  itemsAnswered,
  itemsMasteryPct,
  masteryPct,
  overallPct,
  totalAnswered,
} from './progress';

// The chart table indexes the syllabus, not just the question bank, so a
// category can appear here before it has any questions behind it. `status`
// says which of the three it is:
//
//   live    - drilled here, from the real COLREGS bank in ../colregs/constants
//   compass - bearings work, which the separate Compass drill already covers.
//             Those questions are generated from the 32-point tables rather
//             than being cited multiple-choice, so they cannot be run through
//             this drill's quiz screen. The card names where they live.
//   game    - the same idea, drilled by a game whose drill id is the card's:
//             ship's bells and semaphore, each generated from its own table
//             (GAME_ITEMS below).
//   soon    - on the syllabus, no questions written yet
//
// Nothing here hardcodes a question count. A live category's count is read
// from the bank, so it cannot drift from the content.
export type CategoryStatus = 'live' | 'compass' | 'game' | 'soon';

export interface ChartCategory {
  id: string;
  name: string;
  section: string;
  rule: string;
  status: CategoryStatus;
  blurb: string;
  topics: string[];
  // Only set for status 'live' - the bank category this card drills.
  source?: ColregsCategory;
}

export const CATEGORIES: ChartCategory[] = [
  {
    id: 'compass',
    name: 'Compass bearings',
    section: 'Navigation',
    rule: 'Bearings and points',
    status: 'compass',
    blurb:
      'True, magnetic and compass bearings, the 32-point system, and converting between them without a calculator.',
    topics: [
      'Cardinal and intercardinal points',
      'Variation and deviation',
      'True / magnetic / compass conversion',
      'Reciprocal bearings',
    ],
  },
  {
    id: 'relative',
    name: 'Relative bearings',
    section: 'Navigation',
    rule: 'Rules 7, 13, 14',
    status: 'compass',
    blurb:
      'Reading another vessel off your own head: bearings relative to the bow, constant-bearing situations, and what each means for risk of collision.',
    topics: [
      'Ahead, bow, beam, quarter, astern',
      'Relative vs true bearing',
      'Constant bearing, decreasing range',
      'Head-on, crossing, overtaking',
    ],
  },
  {
    id: 'hierarchy',
    name: 'Vessel hierarchy',
    section: 'Rules of the road',
    rule: 'Rule 18',
    status: 'live',
    source: 'vessel-hierarchy',
    blurb:
      'Who keeps out of whose way. The pecking order from not under command down to seaplanes, and the exceptions in narrow channels and traffic schemes.',
    topics: [
      'Rule 18 order of precedence',
      'Not under command',
      'Restricted in ability to manoeuvre',
      'Constrained by draft',
      'Give-way and stand-on duties',
    ],
  },
  {
    id: 'lights',
    name: 'Navigation lights',
    section: 'Rules of the road',
    rule: 'Rules 20-31',
    status: 'live',
    source: 'navigation-lights',
    blurb:
      'Light identification by night: masthead lights, sidelights, sternlights and the all-round combinations that name a vessel at a glance.',
    topics: [
      'Arcs of visibility',
      'Towing and pushing',
      'Fishing and trawling',
      'NUC, RAM, CBD',
      'Anchored and aground',
    ],
  },
  {
    id: 'types',
    name: 'Vessel types',
    section: 'Rules of the road',
    rule: 'Rules 3, 27',
    status: 'live',
    source: 'vessel-types',
    blurb:
      'Definitions that decide everything else: what counts as a power-driven vessel, a sailing vessel, a vessel engaged in fishing, a WIG craft.',
    topics: [
      'Rule 3 definitions',
      'Towing and dredging',
      'Mineclearance',
      'Pilot vessels',
      'WIG and seaplanes',
    ],
  },
  {
    id: 'shapes',
    name: 'Day shapes',
    section: 'Rules of the road',
    rule: 'Rules 24-30',
    status: 'live',
    source: 'day-shapes',
    blurb:
      'Balls, cones and diamonds read the way you meet them - the shape is shown and you say what she is. The NUC, RAM, CBD and fishing shapes are the Vessel types questions, drilled here as well.',
    topics: [
      'Anchor ball and aground',
      'Sail under power',
      'The tow diamond',
      'Mineclearance',
      'Outlying gear',
      'NUC, RAM, CBD and fishing',
    ],
  },
  {
    id: 'sound',
    name: 'Sound signals',
    section: 'Signals and communication',
    rule: 'Rules 32-35',
    status: 'live',
    source: 'sound-signals',
    blurb:
      'Manoeuvring and warning signals in sight of one another, and the fog signals for every vessel type in restricted visibility.',
    topics: [
      'Short and prolonged blasts',
      'Overtaking in a narrow channel',
      'Doubt signal',
      'Fog signals underway',
      'Anchored and aground signals',
    ],
  },
  {
    id: 'distress',
    name: 'Distress signals',
    section: 'Signals and communication',
    rule: 'Annex IV',
    status: 'live',
    source: 'distress-signals',
    blurb:
      'The signals that say a vessel is in distress and needs help - pyrotechnics, flags, sound, radio and the ones improvised from what is aboard - and the ban on using any of them for anything else.',
    topics: [
      'Red flares and orange smoke',
      'The code signal November over Charlie',
      'Square flag with a ball',
      'Arms raised and lowered',
      'SOS, Mayday and EPIRB',
      'Misuse of distress signals',
    ],
  },
  {
    id: 'vhf',
    name: 'VHF procedure',
    section: 'Signals and communication',
    rule: 'Radio procedure',
    status: 'live',
    source: 'vhf-procedure',
    blurb:
      'The three priority calls and which situation earns which, the order a distress call is given in, and the channel discipline that keeps 16 clear for the boat that needs it next.',
    topics: [
      'Mayday, Pan-Pan and Securite',
      'Channel 16 and working channels',
      'The order of a distress call',
      'Mayday Relay',
      'DSC alerts',
      'Over, Out and radio silence',
    ],
  },
  {
    id: 'flags',
    name: 'Signal flags',
    section: 'Signals and communication',
    rule: 'International Code of Signals',
    status: 'live',
    source: 'signal-flags',
    blurb:
      'The single-letter flags that carry a whole message on their own, read the way you meet them - a flag flying off somebody\'s halyard and a decision to make about it. The fifteen that actually matter on the water, not a march through all twenty-six.',
    topics: [
      'Alpha: diver down, keep clear',
      'Bravo: dangerous cargo',
      'Oscar: man overboard',
      'Echo and India: altering course',
      'Golf and Hotel: the pilot',
      'Papa, the Blue Peter',
    ],
  },
  {
    id: 'hoists',
    name: 'Flag hoists',
    section: 'Signals and communication',
    rule: 'Pub. 102',
    status: 'game',
    blurb:
      'Hoists of two and three code flags, with the code book on the table: read one, make one, find what it means, then sit the whole event against the clock.',
    topics: [
      'All forty flags and pennants',
      'The substitutes, for a repeated letter',
      'Finding a signal by code or by word',
      'The answering pennant',
      'Two messages sent and two received',
    ],
  },
  {
    id: 'semaphore',
    name: 'Semaphore',
    section: 'Signals and communication',
    rule: 'Sea Scout Manual, p. 97',
    status: 'game',
    blurb:
      'Two flags and eight positions for each arm: read a signaller letter by letter, then send a message yourself, with the attention, interval and ending signals in their places.',
    topics: [
      'All twenty-six letters',
      'Reading at a set pace',
      'Sending letters and words',
      'Attention, the interval and AR',
      'The answers K, C and R',
    ],
  },
  {
    id: 'anchors',
    name: 'Anchor types',
    section: 'Seamanship',
    rule: 'Ground tackle',
    status: 'live',
    source: 'anchor-types',
    blurb:
      'The five anchors a candidate is expected to know on sight, and which bottom each one is for: fluke, plow, claw, grapnel and mushroom.',
    topics: [
      'Fluke (Danforth)',
      'Plow (CQR / Delta)',
      'Claw (Bruce)',
      'Grapnel',
      'Mushroom and permanent moorings',
      'Matching anchor to bottom',
    ],
  },
  {
    id: 'pfd',
    name: 'PFD types',
    section: 'Seamanship',
    rule: 'Life-saving equipment',
    status: 'live',
    source: 'pfd-types',
    blurb:
      'Which life jacket is which and which one the water you are on actually calls for - read in both labelling schemes, because the Type codes and the new performance levels are both aboard boats right now.',
    topics: [
      'Type I to Type V',
      'Performance levels 50 to 150',
      'Turning an unconscious wearer',
      'Throwables are not wearables',
      'Special-use devices must be worn',
      'Matching the device to the water',
    ],
  },
  {
    id: 'fire',
    name: 'Fire safety',
    section: 'Seamanship',
    rule: 'Fire safety',
    status: 'live',
    source: 'fire-safety',
    blurb:
      'What is burning decides what puts it out. The five classes of fire, the agent each one takes, and the handful of moves - shut the fuel off, do not fling the hatch open - that decide how a small fire ends.',
    topics: [
      'Classes A, B, C, D and K',
      'Why water is wrong on fuel',
      'The fire triangle',
      'Using an extinguisher: PASS',
      'Engine compartment fires',
      'Extinguisher ratings',
    ],
  },
  {
    id: 'deck',
    name: 'Deck seamanship',
    section: 'Seamanship',
    rule: 'Hull, rigging and helm',
    status: 'live',
    source: 'deck-seamanship',
    blurb:
      'The working vocabulary of the deck: naming the parts of a boat off a diagram, the words for the parts of a rope and what it is made of, and what an order to the helm actually asks the helmsman to do.',
    topics: [
      'Bow, stern, transom, keel',
      'Freeboard, draft and beam',
      'Knot, hitch and bend',
      'Bitter end, standing part, bight',
      'Rope materials and lay',
      'Midships, steady, shift your rudder',
    ],
  },
  {
    id: 'bells',
    name: 'Bells and time',
    section: 'Seamanship',
    rule: 'Watches and bells',
    status: 'game',
    blurb:
      "Ship's bells and the 24-hour clock: what time the strikes mean, what to strike at a given time, and which watch it is.",
    topics: [
      'The seven watches',
      'Strikes in pairs, eight at the end',
      'The two dog watches',
      '12-hour and 24-hour time',
    ],
  },
  {
    id: 'weather',
    name: 'Weather and sea state',
    section: 'Weather and tides',
    rule: 'Beaufort, cloud and lore',
    status: 'live',
    source: 'weather',
    blurb:
      'Reading the weather off the deck with nothing in your hand: the thirteen Beaufort forces and the sea that names each one, what a cloud form is telling you and how long you have, and the two old sayings that are actually worth something.',
    topics: [
      'The 13 Beaufort forces, 0 to 12',
      'Sea state and the first whitecap',
      'Cirrus, cumulus and cumulonimbus',
      'Mackerel sky and a halo',
      'Red sky at night and at morning',
      'Backing and veering wind',
    ],
  },
  {
    id: 'tides',
    name: 'Tides and currents',
    section: 'Weather and tides',
    rule: 'Tides and tidal currents',
    status: 'live',
    source: 'tides',
    blurb:
      'Flood, ebb and the slack between them; springs and neaps and the moon that sets them; and the distinction the whole card turns on - the tide is the water going up and down, the tidal current is the water going sideways, and they do not always turn together.',
    topics: [
      'Flood, ebb and slack water',
      'Spring and neap tides',
      'New, full and quarter moons',
      'Range, and the king tide',
      'Tide against tidal current',
      'Wind against tide',
    ],
  },
  {
    id: 'buoyage',
    name: 'Buoyage / IALA marks',
    section: 'Aids to navigation',
    rule: 'IALA-B / US ATON',
    status: 'live',
    source: 'buoyage',
    blurb:
      'The five mark types by shape, colour and topmark, read for IALA Region B as the United States buoys it - plus the ICW overlay, and what changes the day you charter in Region A.',
    topics: [
      'Lateral marks, red right returning',
      'Cardinal marks and their cones',
      'Isolated danger and safe water',
      'Special marks',
      'ICW triangle and square',
      'Region A against Region B',
    ],
  },
  {
    id: 'chart',
    name: 'Chart symbols',
    section: 'Aids to navigation',
    rule: 'U.S. Chart No. 1',
    status: 'live',
    source: 'chart-symbols',
    blurb:
      'Reading a US chart: what a light description says, what an abbreviation beside a sounding means, and which notes are telling you not to trust the position.',
    topics: [
      'Light characters and periods',
      'Nature of the bottom',
      'Depths, units and drying heights',
      'Wrecks, beacons and racons',
      'Doubtful positions',
      'What the magenta is for',
    ],
  },
];

// The first four sections are each anchored to a published source - the
// COLREGS and its annexes, the International Code of Signals, IALA and U.S.
// Chart No. 1. The last two are not, and that is the line between them and
// everything above.
//
// Seamanship is the boat and her gear: anchors, PFDs, fire safety and the
// working vocabulary of the deck. Four cards about equipment you can put your
// hand on and words you have to know.
//
// Weather and tides was carved out of Seamanship once it had six cards, and
// the split is not just about size. Weather and tides are the ENVIRONMENT
// rather than the boat - nothing on either card is about a piece of kit, and
// both are read off the sky and the water rather than off anything aboard.
// Splitting them left Seamanship as the four boat-and-gear cards it had always
// really been, and gave the two environment cards a name that says what they
// are.
//
// Order is deliberate: the sections a candidate is examined on out of a
// publication come first, in the order the publications sit in; the two that
// rest on observation come last. Adding a seventh here puts a seventh card on
// the hub and a seventh line in About with no other edit - see sections()
// below, and NON_COLREGS_CATEGORIES in ../drills/colregs/constants.
export const SECTION_ORDER: string[] = [
  'Navigation',
  'Rules of the road',
  'Signals and communication',
  'Aids to navigation',
  'Seamanship',
  'Weather and tides',
];

export function categoryById(id: string): ChartCategory | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

// ── Sections ─────────────────────────────────────────────────────────────
//
// The hub is a welcome screen that lists SECTIONS, and a section card opens
// that section's own category list. Both read this rather than counting
// sections themselves, so adding a sixth section to SECTION_ORDER puts a sixth
// card on the hub with no other edit. A section declared in SECTION_ORDER with
// no categories behind it is dropped rather than drawn empty.

export interface SyllabusSection {
  name: string;
  categories: ChartCategory[];
}

export function sections(): SyllabusSection[] {
  return SECTION_ORDER.map((name) => ({
    name,
    categories: CATEGORIES.filter((c) => c.section === name),
  })).filter((s) => s.categories.length > 0);
}

export function sectionByName(name: string): SyllabusSection | undefined {
  return sections().find((s) => s.name === name);
}

// ── The one filter ───────────────────────────────────────────────────────

const PICTURE_POOLS = new Map<string, ColregsQuestion[]>(
  PICTURE_DRILLS.map((drill) => [
    drill.id,
    drill.questionIds.map((id) => {
      const question = COLREGS_QUESTIONS.find((q) => q.id === id);
      if (!question) throw new Error(`${drill.id} lists ${id}, which is not in the bank`);
      return question;
    }),
  ])
);

// THE ONE PLACE that decides which questions a run draws from, and where a
// competition narrows the bank. getPool (and so every queue
// planQueue builds), questionCount, itemsForCategory and the bars all read
// this, which is what makes them agree. Never filter by competition or by
// level anywhere else.
//
// With 'all' it hands back the bank and the decks themselves, untouched. With
// a competition: a category it does not test is empty, and a question deeper
// than the category's events test is left out. 'all' as the FILTER is the mixed
// run: every question that is on at least one of the competition's cards.
//
// A picture drill is its own list, whatever the competition: the front page
// does not show that choice.
export type PoolFilter = ColregsCategory | PictureDrillId | 'all';

export function poolFor(filter: PoolFilter, choice: CompetitionChoice = 'all'): ColregsQuestion[] {
  const pictures = PICTURE_POOLS.get(filter);
  if (pictures) return pictures;
  return bankPool(filter as ColregsCategory | 'all', choice);
}

function bankPool(filter: ColregsCategory | 'all', choice: CompetitionChoice): ColregsQuestion[] {
  const deck = filter === 'all' ? COLREGS_QUESTIONS : COLREGS_DECK_BY_CATEGORY[filter];
  const competition = competitionById(choice);
  if (!competition) return deck;

  const depth = (source: ColregsCategory) => {
    const card = categoryBySource(source);
    return card ? competitionDepth(competition, card.id) : 0;
  };
  return deck.filter((q) =>
    (filter === 'all' ? [q.category, ...(q.alsoOn ?? [])] : [filter]).some(
      (source) => q.level <= depth(source)
    )
  );
}

// Question count for a card, read from the bank rather than stored, so adding
// a question to ../colregs/constants updates the chart table for free.
export function questionCount(cat: ChartCategory, choice: CompetitionChoice = 'all'): number {
  if (cat.status !== 'live' || !cat.source) return 0;
  return poolFor(cat.source, choice).length;
}

export const LIVE_CATEGORIES: ChartCategory[] = CATEGORIES.filter(
  (c) => c.status === 'live'
);

// The share of a run that has to be right for it to read as a pass.
export const PASS_MARK = 0.7;

// Where a card on the hub leads. The syllabus is the site's index now, so this
// is the one place that knows which drill answers which category - the hub
// just follows it, and a category that has no drill behind it yet says so by
// returning null rather than by the hub special-casing its status.
export interface DrillTarget {
  drillId: string;
  focus: string;
}

export function drillTargetFor(cat: ChartCategory): DrillTarget | null {
  // Bearings are generated from the 32-point tables rather than being written
  // multiple-choice, so they are drilled by the compass rose. The card id is
  // 'compass' or 'relative', which is exactly the game type that drill takes.
  if (cat.status === 'compass') return { drillId: 'compass', focus: cat.id };
  if (cat.status === 'game') return { drillId: cat.id, focus: cat.id };
  if (cat.status === 'live' && cat.source) return { drillId: 'colregs', focus: cat.source };
  return null;
}

// The reverse of `source`: which syllabus card a bank category belongs to.
// The drills record progress against syllabus ids, so this is what lets a
// colregs run land on the right card's mastery bar.
export function categoryBySource(source: ColregsCategory): ChartCategory | undefined {
  return CATEGORIES.find((c) => c.source === source);
}

// ── The drillable items behind a card ────────────────────────────────────
//
// One entry per thing that can be asked, with a label short enough to list.
// The weak-spot report reads this to turn ledger ids back into something a
// person recognises, and the queue builder reads it to know what "the whole
// pool" is. A category with no bank behind it yet returns nothing, which is
// what makes every consumer degrade quietly rather than special-case 'soon'.

export interface SyllabusItem {
  id: string;
  label: string;
}

// Compass points are not questions and have no ids of their own, so the ledger
// key is built from the rose they belong to and the point's abbreviation -
// 'compass:NxE', 'relative:Stbd Bow'. Both roses have 32 points with the same
// indices, so the rose has to be part of the key or they would collide.
export function itemIdForPoint(gameType: string, abbr: string): string {
  return `${gameType}:${abbr}`;
}

const GAME_ITEMS: Record<string, readonly SyllabusItem[]> = {
  bells: BELLS_ITEMS,
  semaphore: SEMAPHORE_ITEMS,
  hoists: HOIST_ITEMS,
};

export function itemsForCategory(
  cat: ChartCategory,
  choice: CompetitionChoice = 'all'
): SyllabusItem[] {
  if (cat.status === 'live' && cat.source) {
    return poolFor(cat.source, choice).map((q) => ({
      id: q.id,
      label: q.prompt,
    }));
  }
  if (cat.status === 'compass') {
    const points = cat.id === 'relative' ? RELATIVE_POINTS : COMPASS_POINTS;
    return points.map((pt) => ({ id: itemIdForPoint(cat.id, pt.abbr), label: pt.full }));
  }
  if (cat.status === 'game') return GAME_ITEMS[cat.id].map(({ id, label }) => ({ id, label }));
  return [];
}

// A card's mastery bar. It reads the per-item tallies of exactly the items
// `itemsForCategory` lists - the same set as "What you are missing" - so a
// cross-listed question counts on every card it is drilled on, from its one
// ledger record. The per-category tally is still where an answer is credited
// (its home card), and is only read here as the fallback for a ledger written
// before per-item tallies existed, so that history does not read as 0%.
//
// The fallback is only honest when the card is showing its whole deck. A tally
// cannot say which questions it was earned on, so on a card a competition has
// narrowed it would count answers to questions that are not on the card.
export function cardMasteryPct(
  p: Progress,
  cat: ChartCategory,
  choice: CompetitionChoice = 'all'
): number {
  const items = itemsForCategory(cat, choice);
  const fromItems = itemsMasteryPct(p, items.map((i) => i.id));
  if (fromItems !== null) return fromItems;
  return items.length === itemsForCategory(cat).length ? masteryPct(p, cat.id) : 0;
}

// The Mastery and Drilled figures. A competition that leaves nothing out shows
// the same totals as All topics; a narrower one counts the answers to the
// questions it tests, each question once however many cards it is on.
export function masteryTotals(
  p: Progress,
  choice: CompetitionChoice = 'all'
): { pct: number; answered: number } {
  const idsFor = (c: CompetitionChoice) => {
    const competition = competitionById(c);
    return [
      ...new Set(
        CATEGORIES.filter((cat) => !competition || competitionCovers(competition, cat.id))
          .flatMap((cat) => itemsForCategory(cat, c))
          .map((i) => i.id)
      ),
    ];
  };
  const ids = idsFor(choice);
  if (ids.length === idsFor('all').length) {
    return { pct: overallPct(p), answered: totalAnswered(p) };
  }
  return { pct: itemsMasteryPct(p, ids) ?? 0, answered: itemsAnswered(p, ids) };
}
