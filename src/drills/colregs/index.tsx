import React, { useState, useEffect, useCallback, useLayoutEffect, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  CATEGORY_LABELS,
  ColregsCategory,
  ColregsQuestion,
} from './constants';
import { bestScoreKey, readBestScore, writeBestScore } from '../../lib/storage';
import { shuffle } from '../../lib/shuffle';
import { ScenarioCard } from './components/ScenarioCard';
import { VisualPanel, hasVisual } from '../../components/VisualPanel';
import { AnswerLiveRegion, answerAnnouncement } from '../../lib/answerA11y';
import { usePrefs } from '../../lib/prefs';
import { readProgress, recordAnswer } from '../../lib/progress';
import { PASS_MARK, PoolFilter, categoryBySource, poolFor } from '../../lib/syllabus';
import { asDrillAsks, pictureDrillById } from '../../lib/pictureDrills';
import { practiceName } from '../../lib/gameSettings';
import { GameMenu } from '../../components/GameMenu';
import { CompetitionChoice } from '../../lib/competitions';
import {
  DEFAULT_PLAN,
  SessionPlan,
  isDefaultPlan,
  planQueue,
  timerLabel,
} from '../../lib/session';
import { DrillProps } from '../../types';
// Only the types are needed here: the visuals themselves are drawn by the
// shared VisualPanel, which reads the same question-to-diagram maps below.
import { VesselTypeName } from './components/VesselProfile';
import { LightName } from './components/LightDisplay';
import { ScenarioType } from './components/VesselScenario';
import { BlastMark } from './components/SoundSignalDisplay';
import { DayShapeName, MastPosition, ShapeArrangement } from './components/DayShapeDisplay';
import { AnchorTypeName } from './components/AnchorDisplay';
import { BuoyName } from './components/BuoyDisplay';
import { DistressSignalName } from './components/DistressDisplay';
import { PfdFormName } from './components/PfdDisplay';
import { BoatPartName } from './components/BoatPartDisplay';
import { CloudName } from './components/CloudDisplay';
import { FlagName } from './components/SignalFlagDisplay';

type DrillState = 'idle' | 'playing' | 'finished';
type DrillMode = 'practice' | 'exam';
type CategoryFilter = ColregsCategory | 'all';
// What a run can be on: a topic, all of them, or a picture drill.
type RunFilter = PoolFilter;

// Exam mode's own clock, unchanged and not overridable: a plan's timer sets up
// a timed practice run instead, which is a different thing from sitting the
// exam.
const EXAM_QUESTION_MS = 15000;

// EMPTY, DELIBERATELY. Every one of the twenty navigation lights questions
// was audited against the leak rule the later components follow - the diagram
// may be the stimulus, never the answer - and all twenty failed it, so none of
// them carries a diagram now.
//
// The direction of the question is what decides it:
//
//   configuration -> identify   "here is a light pattern, what is this vessel"
//                               The picture is the stimulus. Correct.
//   situation -> configuration  "what colour is her sidelight", "how many
//                               masthead lights", "where is the anchor light"
//                               The picture IS the answer. A leak.
//
// The whole nav lights bank is written in the second direction: every prompt
// names the vessel or the situation and asks which lights she shows. Drawing
// the lights therefore answered the question before it was read, and
// LightDisplay makes that worse than it sounds, because it prints a text label
// beside every lit light. For nl-01, "what colour is a vessel's starboard
// sidelight", it drew a green dot captioned "Stbd". The candidate did not have
// to know the answer, or even to look hard.
//
// This is not a case for a redrawn diagram. There is nothing to draw for
// "which lights does she show" that is not the list of lights she shows, so
// text-only is the right answer and not a fallback - the same call BuoyDisplay
// makes for the meaning questions and DistressDisplay makes for the colour
// ones.
//
// nl-21 onward are that other direction, written for it. Each shows an
// arrangement and asks what she is, so the picture is the stimulus and the
// answer is a vessel or a situation the picture does not name. The twenty
// original questions keep no diagram and are not listed here.
//
// Two pairs are deliberately one light apart, because that one light is the
// question: nl-30 and nl-31 differ by a third masthead light, which is the
// signal for a tow over 200 metres, and nl-22 and nl-32 differ by the second,
// lower anchor light that a vessel of 50 metres or more must show. Drawing
// them any other way would make the pair unanswerable.
export const QUESTION_LIGHTS: Partial<Record<string, LightName[]>> = {
  'nl-21': ['masthead', 'port', 'starboard', 'stern'],
  'nl-22': ['anchor'],
  'nl-23': ['allRoundRed1', 'allRoundRed2'],
  // Rule 29(a): white OVER red. The old map had these two the wrong way up,
  // which drew the fishing signal beside the pilot question.
  'nl-24': ['allRoundWhite2', 'allRoundRed3', 'port', 'starboard', 'stern'],
  'nl-25': ['port', 'starboard', 'stern'],
  'nl-26': ['allRoundWhite', 'port', 'starboard'],
  'nl-27': ['allRoundGreen1', 'allRoundWhite2', 'port', 'starboard', 'stern'],
  'nl-28': ['allRoundRed1', 'allRoundWhite2'],
  'nl-29': ['allRoundRed1', 'allRoundWhite2', 'allRoundRed3'],
  // Rule 24(a)(i): two masthead lights for a tow of 200 m or less, three for
  // more. The old map drew one, which is no towing vessel at all.
  'nl-30': ['masthead', 'masthead2', 'port', 'starboard', 'stern', 'towing'],
  'nl-31': ['masthead', 'masthead2', 'masthead3', 'port', 'starboard', 'stern', 'towing'],
  'nl-32': ['anchor', 'allRoundWhite'],
  'nl-33': ['masthead', 'port', 'starboard', 'stern', 'allRoundYellowFlashing'],
};

export interface DayShapeSpec {
  shapes: DayShapeName[];
  position: MastPosition;
  arrangement?: ShapeArrangement;
}

// Shapes listed top-down (first entry is the uppermost shape).
//
// The same direction rule as QUESTION_LIGHTS above: the drawing is the
// stimulus and the question asks what it means. ds-01 to ds-15 used to ask
// the other way - "which shape does a vessel at anchor display?" beside a
// drawing of the ball - so the drawing was the answer. They were flipped, or
// dropped where the flip was already a vessel-types question; see the note at
// the head of the day shapes bank in constants.ts.
export const QUESTION_SHAPES: Partial<Record<string, DayShapeSpec>> = {
  // Rule 30(a)(i): one ball in the fore part - at anchor.
  'ds-01': { shapes: ['ball'], position: 'forward' },
  // Rule 25(e): one cone, apex downwards, forward - under sail and machinery.
  'ds-03': { shapes: ['cone-down'], position: 'forward' },
  // Rule 24(a)(v) / 24(e)(iii): one diamond - either end of a long tow.
  'ds-04': { shapes: ['diamond'], position: 'main' },
  // Rule 30(d)(ii): three balls in a vertical line - aground.
  'ds-07': { shapes: ['ball', 'ball', 'ball'], position: 'forward' },
  // Rule 27(f): mineclearance - one ball near the foremast head and one at
  // each end of the fore yard.
  'ds-08': { shapes: ['ball', 'ball', 'ball'], position: 'forward', arrangement: 'yardarm' },
  // Rule 26(c)(ii): the extra cone, apex up, toward outlying gear over 150 m.
  'ds-10': { shapes: ['cone-up'], position: 'forward' },
  // Rule 30(e): the anchor ball a small vessel need not exhibit. The answer is
  // a length, which the drawing does not show.
  'ds-12': { shapes: ['ball'], position: 'forward' },
  // Rule 30(f): the three balls a vessel under 12 m aground need not exhibit.
  'ds-13': { shapes: ['ball', 'ball', 'ball'], position: 'forward' },
  // Annex I s6: the ball whose minimum dimensions are in question. Not drawn
  // to scale, so it does not answer it.
  'ds-16': { shapes: ['ball'], position: 'main' },
};

// Blast sequences in order, left to right.
export const QUESTION_SOUNDS: Partial<Record<string, BlastMark[]>> = {
  // Rule 34(a): "I am altering my course to starboard."
  'ss-01': ['short'],
  // Rule 34(a): "I am altering my course to port."
  'ss-02': ['short', 'short'],
  // Rule 34(a): "I am operating astern propulsion."
  'ss-03': ['short', 'short', 'short'],
  // Rule 35(a): power-driven, making way in restricted visibility.
  'ss-04': ['prolonged'],
  // Rule 35(b): power-driven, underway but stopped.
  'ss-05': ['prolonged', 'prolonged'],
  // Rule 35(c): NUC / RAM / constrained by draft / sailing / fishing / towing.
  'ss-06': ['prolonged', 'short', 'short'],
  // Rule 32(b): a short blast - shown only after answering, see below.
  'ss-07': ['short'],
  // Rule 35(g): at anchor - rapid ringing of the bell for about 5 seconds.
  'ss-08': ['bell'],
  // Rule 34(d): the doubt signal - at least five short and rapid blasts.
  'ss-09': ['short', 'short', 'short', 'short', 'short'],
  // Rule 34(e): nearing a bend - one prolonged blast.
  'ss-10': ['prolonged'],
  // Rule 34(c)(i): "I intend to overtake you on your starboard side."
  'ss-11': ['prolonged', 'prolonged', 'short'],
  // Rule 34(c)(i): "I intend to overtake you on your port side."
  'ss-12': ['prolonged', 'prolonged', 'short', 'short'],
  // Rule 34(c)(ii): agreement by the vessel about to be overtaken.
  'ss-13': ['prolonged', 'short', 'prolonged', 'short'],
  // Rule 35(g): at anchor, warning an approaching vessel.
  'ss-14': ['short', 'prolonged', 'short'],
  // Rule 35(h): aground - three separate strokes, the rapid ringing, three
  // more. Drawn as just the ringing it would have been a vessel at anchor.
  'ss-15': ['stroke', 'stroke', 'stroke', 'bell', 'stroke', 'stroke', 'stroke'],
  // Rule 32(c): a prolonged blast - shown only after answering, see below.
  'ss-16': ['prolonged'],
};

// Questions whose drawing is withheld until they are answered. These are the
// ones that cannot be flipped: ss-07 and ss-16 ask how long a short and a
// prolonged blast last, and the sound diagram's legend states exactly that
// ("short 1s", "prolonged 4-6s"). Asked the other way they would be the same
// question. So the drawing is the explanation's illustration, not the
// stimulus: VisualPanel draws nothing for them until `revealed` is true.
//
// dk-13 joined them when the drawings were given text equivalents. It asks
// which side is the port side and answers "the left-hand side" - and the
// drawing picks out the left-hand half of the hull. A description of it could
// not avoid saying "left", and the picture was saying it to sighted players
// all along. It draws once the question is answered, as the illustration.
export const QUESTION_VISUAL_AFTER_ANSWER: ReadonlySet<string> = new Set(['ss-07', 'ss-16', 'dk-13']);

// Gap between blasts, in seconds, for signals whose rule states its own
// interval. Anything absent here uses SoundSignalDisplay's default 1s gap.
export const QUESTION_SOUND_GAPS: Partial<Record<string, number>> = {
  // Rule 35(b): "two prolonged blasts in succession, with an interval of
  // about 2 seconds between them."
  'ss-05': 2,
};

// Vessel shown for the type-identification questions. No text in the diagram
// names the type - the day shapes and rig are the whole question.
export const QUESTION_VESSEL_TYPES: Partial<Record<string, VesselTypeName>> = {
  'vt-01': 'nuc',
  'vt-02': 'ram',
  'vt-03': 'cbd',
  'vt-04': 'fishing',
  'vt-05': 'sailing',
  'vt-06': 'towing',
};

// Anchor shown for the five identification questions. Same contract as the
// vessel profiles: the silhouette is the whole question, so nothing in the
// diagram names the type.
//
// The bottom-matching questions (an-06 onward) deliberately have no diagram.
// They ask which anchor suits a given bottom, and drawing one anchor beside
// that prompt would either give the answer away or illustrate a wrong one.
export const QUESTION_ANCHORS: Partial<Record<string, AnchorTypeName>> = {
  'an-01': 'fluke',
  'an-02': 'plow',
  'an-03': 'claw',
  'an-04': 'grapnel',
  'an-05': 'mushroom',
};

// The mark shown for the identification questions. Same contract as the
// anchors and the vessel profiles: the picture is the whole question, so
// nothing in it names the type.
//
// The questions about what a mark MEANS rather than what it looks like - the
// direction "red right returning" applies in, which side of a cardinal the
// safe water is on, what the two regions share - have no diagram on purpose.
// A picture of one mark beside a question about the system would illustrate an
// answer that is not being asked for.
//
// by-19 to by-30 extend the card, and only by-19 carries a picture - a
// drawing, since the one junction photograph found had legible letters on
// it. The rest split two ways. by-23, by-25, by-26 and by-28 to by-30 are
// meaning questions - how far to trust a buoy, which way to steer off a range,
// what a river-mile board counts, what an orange shape on a white mark says -
// and a regulatory mark would be the worst picture of all, because the real
// thing prints its message inside the shape. by-20, by-21, by-22, by-24 and by-27 are
// identification questions that WOULD take a photograph, but no licensed one
// passed: every US daybeacon photographed on Commons shows its number, and
// none of a green-topped junction can, a range pair or a Western Rivers
// crossing daymark turned up at all. The prompt describes the mark in full,
// the way it always has, so each is answerable as text.
export const QUESTION_BUOYS: Partial<Record<string, BuoyName>> = {
  'by-01': 'port-hand',
  'by-02': 'starboard-hand',
  'by-04': 'cardinal-north',
  'by-05': 'cardinal-south',
  'by-06': 'cardinal-east',
  'by-07': 'cardinal-west',
  'by-09': 'isolated-danger',
  'by-11': 'safe-water',
  'by-12': 'special',
  'by-14': 'icw-triangle',
  'by-15': 'icw-square',
  'by-19': 'junction-red-top',
};

// The distress signal shown for the eight that have a visual form. The rest of
// Annex IV cannot be drawn - a gun fired at one-minute intervals, SOS by any
// signalling method, a spoken Mayday, an EPIRB alert - and those are asked as
// text questions instead.
//
// di-16 asks which signal is NOT on the list and di-09 asks for the interval a
// gun is fired at: both are deliberately without a picture, the first because
// it is about four signals at once and the second because the answer is a
// duration. Neither is an oversight.
export const QUESTION_DISTRESS: Partial<Record<string, DistressSignalName>> = {
  'di-01': 'parachute-flare',
  'di-02': 'hand-flare',
  'di-03': 'orange-smoke',
  'di-04': 'star-rocket',
  'di-05': 'flag-nc',
  'di-06': 'flag-and-ball',
  'di-07': 'arms',
  'di-08': 'flames',
  // The dye marker is not on the Annex IV list - di-20 asks exactly that - but
  // what it looks like on the water is the stimulus, so it is pictured.
  'di-20': 'dye-marker',
};

// The PFD shown for the five identification questions, keyed by FORM rather
// than by type code - see the note in components/PfdDisplay.tsx, which has to
// answer to two labelling schemes at once.
//
// The near-shore vest (pf-08) has no diagram: it is the same yoke form as the
// offshore jacket and differs by bulk and buoyancy, so a drawing of it would
// be a drawing of pf-01 with a different answer. The scenario and performance
// level questions have none either - "which device for this situation" is not
// answered by a picture of one device.
export const QUESTION_PFDS: Partial<Record<string, PfdFormName>> = {
  'pf-01': 'offshore-vest',
  'pf-02': 'flotation-aid',
  'pf-03': 'ring-buoy',
  'pf-04': 'throwable-cushion',
  'pf-05': 'inflatable',
};

// The part picked out in brass on the boat diagram. Only the nomenclature half
// of the deck seamanship card has a picture: a rope term and a helm order are
// both words about words, and drawing a rope beside "what is the standing
// part" would show a rope with no knot in it and no part being worked.
export const QUESTION_BOAT_PARTS: Partial<Record<string, BoatPartName>> = {
  'dk-01': 'bow',
  'dk-02': 'stern',
  'dk-03': 'transom',
  'dk-04': 'keel',
  'dk-05': 'gunwale',
  'dk-06': 'freeboard',
  'dk-07': 'draft',
  'dk-08': 'rudder',
  'dk-09': 'waterline',
  'dk-10': 'beam',
  'dk-11': 'thwart',
  'dk-12': 'amidships',
  'dk-13': 'port-side',
};

// The cloud form shown for the five identification questions. Same contract as
// the buoys and the anchors: the picture is the whole stimulus and names
// nothing.
//
// Only the identify direction is drawn. wx-19 asks which form calls for action
// now and wx-18 asks what makes a halo - the first would be answered outright
// by drawing the storm cloud, and the second is about ice crystals, which no
// silhouette can show. The Beaufort half of the card carries no picture at all:
// see the note at the head of CloudDisplay.tsx for why a drawn sea state would
// be inventing a distinction the drawing cannot really hold.
export const QUESTION_CLOUDS: Partial<Record<string, CloudName>> = {
  'wx-13': 'cirrus',
  'wx-14': 'cumulus',
  'wx-15': 'cumulonimbus',
  'wx-16': 'mackerel',
  'wx-17': 'halo',
};

// The flag shown for the fifteen identification questions. Same contract as
// the buoys: the picture is the whole stimulus and names neither the letter
// nor the meaning.
//
// The last five carry no picture, and each for its own reason. sf-16 and sf-17
// are about how the Code works rather than about one flag. sf-18, sf-19 and
// sf-20 run the OTHER way - they give the meaning and ask which flag, so a
// drawing of the answer beside the question would be the answer. That is the
// same direction rule the navigation lights bank is written against.
export const QUESTION_FLAGS: Partial<Record<string, FlagName>> = {
  'sf-01': 'alpha',
  'sf-02': 'bravo',
  'sf-03': 'charlie',
  'sf-04': 'delta',
  'sf-05': 'echo',
  'sf-06': 'foxtrot',
  'sf-07': 'golf',
  'sf-08': 'hotel',
  'sf-09': 'india',
  'sf-10': 'november',
  'sf-11': 'oscar',
  'sf-12': 'papa',
  'sf-13': 'quebec',
  'sf-14': 'sierra',
  'sf-15': 'victor',
};

export const QUESTION_SCENARIOS: Partial<Record<string, ScenarioType>> = {
  'vh-01': 'priority-nuc',
  'vh-02': 'sail-keeps-clear-ram',
  'vh-03': 'crossing-stbd',
  'vh-04': 'head-on',
  'vh-05': 'overtaking',
  'vh-06': 'overtaking',
  'vh-07': 'crossing-port',
  'vh-08': 'standon-may-act',
  'vh-09': 'fishing-over-sailing',
  'vh-10': 'hierarchy-ladder',
  'vh-11': 'sail-vs-sail',
  'vh-12': 'sail-vs-sail',
  'vh-13': 'being-overtaken',
  'vh-14': 'narrow-channel',
  'vh-15': 'narrow-channel',
  'vh-16': 'narrow-channel',
  'vh-17': 'priority-nuc',
  // vh-18 (restricted visibility), vh-19 (seaplanes) and vh-20 (risk of
  // collision) have no scenario: none of the diagrams depicts them, and
  // borrowing one would attach a caption that contradicts the question.
};

// The bank lists the correct answer first in 73% of its 78 questions (option
// D is correct exactly once in the whole bank), so drilling in source order
// can be beaten by always pressing the first button. Settling a presentation
// order per drawn question fixes that without touching the content, and it is
// settled once per draw rather than per render so the options cannot reorder
// underneath the pointer. Everything downstream compares option TEXT, never an
// index, so the reorder cannot desync from the answer.
export function presentationOrder(question: ColregsQuestion): string[] {
  return shuffle(question.options);
}

// What a filter draws from, within the chosen competition. poolFor in
// ../../lib/syllabus is the one filter; this only gives it the drill's name.
export function getPool(
  filter: RunFilter,
  competition: CompetitionChoice = 'all'
): ColregsQuestion[] {
  return poolFor(filter, competition);
}

// The one place a run's questions are chosen. With the default plan this is
// just `shuffle(pool)` - which is exactly what startDrill did before plans
// existed - so an unplanned run draws from the same deck it always did.
function buildQueue(
  filter: RunFilter,
  plan: SessionPlan,
  competition: CompetitionChoice
): ColregsQuestion[] {
  return planQueue(getPool(filter, competition), (q) => q.id, plan, readProgress());
}

// Practice draws with replacement, so without this the same question can come
// up twice running. Excluding the one just answered fixes that; falling back to
// the unfiltered pool keeps a one-question category from having nothing to draw.
export function pickExcluding(pool: ColregsQuestion[], excludeId: string | null): ColregsQuestion {
  const candidates = excludeId === null ? pool : pool.filter(q => q.id !== excludeId);
  const from = candidates.length > 0 ? candidates : pool;
  return from[Math.floor(Math.random() * from.length)];
}

export const CATEGORY_ORDER: CategoryFilter[] = [
  'all',
  'navigation-lights',
  'sound-signals',
  'vessel-hierarchy',
  'day-shapes',
  'vessel-types',
  'anchor-types',
  'buoyage',
  'chart-symbols',
  'distress-signals',
  'vhf-procedure',
  'pfd-types',
  'fire-safety',
  'deck-seamanship',
  'signal-flags',
  'weather',
  'tides',
];

// `sub` is the descriptor only - the question count is prepended at render
// time from the pool itself, so adding questions cannot leave a stale number.
const CATEGORY_META: Record<CategoryFilter, { label: string; sub: string }> = {
  'all':               { label: 'All rules of the road', sub: 'across every topic'       },
  'navigation-lights': { label: 'Navigation lights',     sub: 'lights and arcs'          },
  'sound-signals':     { label: 'Sound signals',         sub: 'blasts and fog signals'   },
  'vessel-hierarchy':  { label: 'Vessel hierarchy',      sub: 'give-way rules'           },
  'day-shapes':        { label: 'Day shapes',            sub: 'shapes and marks'         },
  'vessel-types':      { label: 'Vessel types',          sub: 'identify by shape and rig' },
  'anchor-types':      { label: 'Anchor types',          sub: 'ground tackle and holding' },
  'buoyage':           { label: 'Buoyage',                sub: 'IALA marks and the ICW'   },
  'chart-symbols':     { label: 'Chart symbols',          sub: 'symbols and abbreviations' },
  'distress-signals':  { label: 'Distress signals',       sub: 'the Annex IV list'        },
  'vhf-procedure':     { label: 'VHF procedure',          sub: 'priority calls on 16'     },
  'pfd-types':         { label: 'PFD types',              sub: 'types and levels'         },
  'fire-safety':       { label: 'Fire safety',            sub: 'classes and agents'       },
  'deck-seamanship':   { label: 'Deck seamanship',        sub: 'boat, rope and helm'      },
  'weather':           { label: 'Weather and sea state',   sub: 'Beaufort, cloud and lore' },
  'tides':             { label: 'Tides and currents',      sub: 'flood, ebb and slack'     },
  'signal-flags':      { label: 'Signal flags',            sub: 'single-letter meanings'   },
};

// The syllabus card a question belongs to, so its answer lands on the right
// mastery bar. Read from the question rather than from the run's filter, so a
// mixed run credits each card it actually drew from.
function progressIdFor(question: ColregsQuestion): string | null {
  return categoryBySource(question.category)?.id ?? null;
}

// The label voice (design/tokens.json "label"): status lines and kickers.
const metaRow: React.CSSProperties = {
  fontFamily: 'var(--ct-font-sans)',
  fontWeight: 500,
  fontSize: 13,
  lineHeight: 1.4,
  color: 'var(--ct-muted)',
};

const titleOf = (filter: RunFilter): string =>
  pictureDrillById(filter)?.title ?? CATEGORY_META[filter as CategoryFilter].label;

function isCategoryFilter(value: string | undefined): value is CategoryFilter {
  return value !== undefined && (CATEGORY_ORDER as string[]).includes(value);
}

export default function ColregsDrill({ focus, start, onExit }: DrillProps) {
  const { prefs } = usePrefs();
  const { competition } = prefs;

  // A hub card names the category it is for, so the drill opens on that
  // category's mode picker. Opened without one, it starts at its own category
  // list exactly as before.
  // A tile on the welcome page opens a picture drill, which has its own menu
  // and settings and is otherwise the same run.
  const picture = pictureDrillById(focus);
  const pictureSettings = picture && prefs.games[picture.id];
  const focused: RunFilter | null = picture ? picture.id : isCategoryFilter(focus) ? focus : null;

  const [drillState, setDrillState] = useState<DrillState>('idle');
  const [menuStep, setMenuStep] = useState<'category' | 'mode'>(
    focused ? 'mode' : 'category'
  );
  const [categoryFilter, setCategoryFilter] = useState<RunFilter>(focused ?? 'all');

  // The plan the current run was built from. Kept so "Drill it again" repeats
  // the same exercise rather than quietly reverting to the standard one.
  const [plan, setPlan] = useState<SessionPlan>(start?.plan ?? DEFAULT_PLAN);
  // A deck run walks a fixed queue and ends; the alternative is practice's
  // endless draw. An exam is always a deck; a practice run becomes one as soon
  // as a plan shapes it.
  const [deckRun, setDeckRun] = useState(false);
  // A picture drill's endless practice: the whole drill, reshuffled each time
  // it runs out, so nothing comes round again until everything has.
  const [endless, setEndless] = useState(false);
  // Per-question clock for this run, or null for untimed. Exam mode always
  // sets EXAM_QUESTION_MS here; a planned practice run sets its own.
  const [questionMs, setQuestionMs] = useState<number | null>(null);

  const [deck, setDeck] = useState<ColregsQuestion[]>([]);
  const [deckTotal, setDeckTotal] = useState(0);
  const [current, setCurrent] = useState<ColregsQuestion | null>(null);
  const [options, setOptions] = useState<string[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  // Set when a timed question's clock runs out unanswered. It locks the
  // options and brings up the Next button exactly as answering does, so a
  // question is never left with no way forward and never moves on by itself.
  const [timeExpired, setTimeExpired] = useState(false);
  const [drillMode, setDrillMode] = useState<DrillMode>('practice');
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);

  // Bests are kept per category+mode: an 8-question Day Shapes exam and a
  // 36-question All-COLREGS exam are not comparable, so they get their own
  // keys rather than overwriting one shared number.
  // A competition that leaves questions out is a different exam again; one that
  // leaves nothing out is the same exam and keeps the same best.
  const pool = getPool(categoryFilter, competition);
  const narrowed = pool.length !== getPool(categoryFilter).length;
  const keyFor = (mode: DrillMode) =>
    bestScoreKey(
      'colregs',
      categoryFilter,
      // Each combination of a picture drill's settings is its own exercise.
      pictureSettings && mode === 'practice'
        ? practiceName([pictureSettings.questions, pictureSettings.clock, pictureSettings.weak], {})
        : mode,
      ...(narrowed ? [competition] : [])
    );
  const bestKey = keyFor(drillMode);
  const [bestScore, setBestScore] = useState(() => readBestScore(bestKey));

  const [timeLeft, setTimeLeft] = useState(EXAM_QUESTION_MS);

  // advance() runs from a timeout and needs the run's clock without taking a
  // dependency that would re-create it mid-question.
  const questionMsRef = useRef<number | null>(null);

  const timerRef = useRef<number | null>(null);
  const timedOutRef = useRef(false);

  // Every draw goes through here, so a question can never reach the screen
  // with the previous question's option order still on it.
  const showQuestion = useCallback((question: ColregsQuestion) => {
    const asked = picture ? asDrillAsks(picture, question) : question;
    setCurrent(asked);
    setOptions(presentationOrder(asked));
  }, [picture]);

  // Only the per-question clock is left to cancel - there is no pending
  // advance to call off any more.
  const clearTimers = useCallback(() => {
    if (timerRef.current) cancelAnimationFrame(timerRef.current);
  }, []);

  // Lets advance exclude the outgoing question without taking `current` as a
  // dependency, which would re-create it and restart the exam timer effect.
  const currentIdRef = useRef<string | null>(null);
  useEffect(() => { currentIdRef.current = current?.id ?? null; }, [current]);

  // --- Advance to next question ---

  const advance = useCallback((currentDeck: ColregsQuestion[], usesDeck: boolean) => {
    timedOutRef.current = false;
    setSelectedAnswer(null);
    setTimeExpired(false);

    if (usesDeck) {
      // Front-first: the question on screen is deck[0], so moving on drops it
      // and asks the new front. See planQueue in ../../lib/session.
      const next = currentDeck.slice(1);
      if (next.length === 0) {
        setDrillState('finished');
        setDeck([]);
        return;
      }
      setDeck(next);
      showQuestion(next[0]);
    } else if (endless) {
      let next = currentDeck.slice(1);
      if (next.length === 0) {
        next = buildQueue(categoryFilter, plan, competition);
        // Never the same picture twice running, across the join either.
        if (next.length > 1 && next[0].id === currentIdRef.current) next = [...next.slice(1), next[0]];
      }
      setDeck(next);
      showQuestion(next[0]);
    } else {
      showQuestion(pickExcluding(getPool(categoryFilter, competition), currentIdRef.current));
    }

    if (questionMsRef.current !== null) setTimeLeft(questionMsRef.current);
  }, [categoryFilter, competition, endless, plan, showQuestion]);

  // --- Answer selection ---

  const handleSelect = useCallback((answer: string) => {
    if (selectedAnswer !== null) return;

    const isCorrect = answer === current?.correctAnswer;
    setSelectedAnswer(answer);
    setAnswered(prev => prev + 1);
    if (isCorrect) setScore(prev => prev + 1);

    // Recorded against the syllabus card this run belongs to, which is what
    // fills the mastery bars on the hub. Storage is best-effort, so a failure
    // here cannot interrupt the run.
    const progressId = current ? progressIdFor(current) : null;
    if (progressId && current) recordAnswer(progressId, isCorrect, current.id);

    if (!isCorrect && prefs.haptics && typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(60);
      } catch {
        // Vibration is a nicety and is refused outright on some platforms.
      }
    }

    // Stops this question's clock. Nothing is scheduled to follow it: the run
    // waits here until the reader presses Next. This used to queue an advance
    // 1.2s (correct) or 2s (wrong) later, which is not long enough to read an
    // explanation and a rule citation, and gave the reader no say in it.
    clearTimers();
  }, [selectedAnswer, current, clearTimers, prefs.haptics]);

  // --- The one way forward ---

  // Every advance in the drill goes through here, and the only thing that
  // calls it is the Next button. There is no timer path any more.
  const handleNext = useCallback(() => {
    clearTimers();
    advance(deck, deckRun);
  }, [advance, clearTimers, deck, deckRun]);

  // --- Exam timer ---

  useEffect(() => {
    // Untimed runs never start the loop at all, which is what an unplanned
    // practice run is.
    if (drillState !== 'playing' || questionMs === null) return;

    let last = performance.now();
    const loop = (now: number) => {
      const delta = now - last;
      last = now;
      setTimeLeft(prev => {
        const next = prev - delta;
        if (next <= 0 && !timedOutRef.current) {
          timedOutRef.current = true;
          setAnswered(a => a + 1);
          // The clock running out ends the question, it does not end the
          // reading of it: the options lock, practice reveals the answer, and
          // the Next button is what moves on.
          setTimeExpired(true);
          return 0;
        }
        return Math.max(0, next);
      });
      if (timedOutRef.current) return;
      timerRef.current = requestAnimationFrame(loop);
    };
    timerRef.current = requestAnimationFrame(loop);
    return () => { if (timerRef.current) cancelAnimationFrame(timerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drillState, questionMs, current?.id]);

  // Cleanup
  useEffect(() => () => clearTimers(), [clearTimers]);

  // --- Start ---

  const startDrill = (mode: DrillMode, runPlan: SessionPlan = plan, runsOn = false) => {
    clearTimers();
    const queue = buildQueue(categoryFilter, runPlan, competition);
    if (queue.length === 0) return;

    // Exam mode keeps its own fixed clock; only a practice run takes the
    // plan's. An exam is always a deck, and a practice run becomes one the
    // moment the plan shapes it - untouched, it draws without end as before.
    const perQuestion = mode === 'exam' ? EXAM_QUESTION_MS : runPlan.perQuestionMs;
    const usesDeck = !runsOn && (mode === 'exam' || !isDefaultPlan(runPlan));

    setPlan(runPlan);
    setDrillMode(mode);
    setDeckRun(usesDeck);
    setEndless(runsOn);
    setQuestionMs(perQuestion);
    questionMsRef.current = perQuestion;
    setScore(0);
    setAnswered(0);
    setSelectedAnswer(null);
    setTimeExpired(false);
    setTimeLeft(perQuestion ?? EXAM_QUESTION_MS);
    timedOutRef.current = false;

    if (usesDeck) {
      setDeck(queue);
      setDeckTotal(queue.length);
      showQuestion(queue[0]);
    } else {
      setDeck(runsOn ? queue : []);
      setDeckTotal(0);
      showQuestion(queue[0]);
    }
    setDrillState('playing');
  };

  // A picture drill's run: practice is its settings, the exam is every picture
  // once and reads none of them.
  const startPictures = (mode: DrillMode) => {
    if (!pictureSettings || mode === 'exam') {
      startDrill('exam', DEFAULT_PLAN);
      return;
    }
    const { questions, clock, weak } = pictureSettings;
    startDrill(
      'practice',
      {
        // A count even for the whole drill: with none, a weak-spots plan is
        // only the weak ones.
        count: questions === '10' ? 10 : pool.length,
        perQuestionMs: clock === 'none' ? null : Number(clock) * 1000,
        weakSpotsOnly: weak === 'on',
      },
      questions === 'endless'
    );
  };

  // Launched from a category screen: go straight into the run it configured.
  // A layout effect rather than a plain one, so the drill's own menu never
  // paints for a frame first.
  const plannedStartRef = useRef(false);
  useLayoutEffect(() => {
    if (!start || plannedStartRef.current) return;
    plannedStartRef.current = true;
    startDrill(start.mode === 'exam' ? 'exam' : 'practice', start.plan);
  // startDrill is re-created every render; the ref is what makes this run once.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  const resetToMenu = () => {
    clearTimers();
    // Launched from a category screen, that screen is the way back - it is
    // where the exercise was set up.
    if (onExit) {
      onExit();
      return;
    }
    setDrillState('idle');
    setMenuStep(focused ? 'mode' : 'category');
    setCurrent(null);
    setOptions([]);
    setSelectedAnswer(null);
    setTimeExpired(false);
  };

  // Swap in the stored best whenever the category+mode pair changes, so the
  // figure on screen always belongs to the combination being played.
  useEffect(() => {
    setBestScore(readBestScore(bestKey));
  }, [bestKey]);

  // Persist on the spot when a run beats the stored best. Writing here rather
  // than from an effect on bestScore keeps the value and the key it is written
  // under from ever drifting apart when the category or mode changes.
  const recordBest = (value: number) => {
    if (value <= bestScore) return;
    setBestScore(value);
    writeBestScore(bestKey, value);
  };

  const handleFinish = () => {
    recordBest(score);
    setDrillState('finished');
    clearTimers();
  };

  // Sync finished state when exam deck empties
  useEffect(() => {
    if (drillState === 'finished') {
      recordBest(score);
    }
  }, [drillState, score]);

  // --- Visual aid ---

  // The diagram itself is drawn by the shared VisualPanel, off the same maps
  // declared above; this only asks whether there is one. It is asked with the
  // same `revealed` the panel gets, so a drawing held back until the answer
  // (QUESTION_VISUAL_AFTER_ANSWER) gets its column when it appears.
  const showPanel = current ? hasVisual(current.id, selectedAnswer !== null) : false;

  // A question is finished - by an answer or by the clock - and is waiting for
  // the reader to move it on.
  const awaitingNext = selectedAnswer !== null || timeExpired;
  // A deck knows when it is on its last question, so the button can say where
  // it leads rather than promising a question that is not coming.
  const isLastOfDeck = deckRun && deck.length <= 1;

  const timerSeconds = Math.ceil(timeLeft / 1000);
  const timerWarning = timerSeconds <= 5;

  // --- Announcing the result, and where focus goes (src/lib/answerA11y.tsx) ---

  // Derived, so it is '' before an answer and goes back to '' the moment the
  // next question loads, which is what lets an identical "Correct." be heard
  // again on the question after.
  const announcement =
    awaitingNext && current
      ? answerAnnouncement({
          correct: selectedAnswer === current.correctAnswer,
          timedOut: timeExpired && selectedAnswer === null,
          answer: current.correctAnswer,
          // The exam holds the verdict back on screen; it is not given away here.
          withheld: drillMode === 'exam',
        })
      : '';

  const promptRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);

  // A finished question: practice puts focus on the feedback heading, so the
  // explanation reads next and Next is the next Tab. The exam shows no
  // feedback, so focus goes straight to Next. Either way it is no longer left
  // on an option.
  useEffect(() => {
    if (!awaitingNext) return;
    (drillMode === 'practice' ? feedbackRef.current : nextRef.current)?.focus();
  }, [awaitingNext, drillMode]);

  // Every new question - the first of a run, and each one Next brings up -
  // puts focus on its prompt.
  useEffect(() => {
    if (drillState === 'playing' && current) promptRef.current?.focus();
  }, [drillState, current?.id]);

  useEffect(() => {
    if (drillState === 'finished') resultRef.current?.focus();
  }, [drillState]);

  // ── RENDER ──

  if (drillState === 'idle' && menuStep === 'category') {
    return (
      <section className="ct-fade" style={{ padding: '28px 0 0' }}>
        <div className="ct-panel">
          <div style={metaRow}>Rules of the road</div>
          <h1 className="ct-title" style={{ marginTop: 8 }}>
            Collision regulations
          </h1>
          <p className="ct-body" style={{ maxWidth: '52ch', margin: '12px 0 0' }}>
            Choose a topic to study, or test across all of them.
          </p>
        </div>

        <div className="ct-cardgrid" style={{ marginTop: 14 }}>
          {/* A category the chosen competition does not test has nothing to draw. */}
          {CATEGORY_ORDER.filter((cat) => getPool(cat, competition).length > 0).map((cat) => {
            const meta = CATEGORY_META[cat];
            return (
              <button
                key={cat}
                className="ct-card"
                onClick={() => {
                  setCategoryFilter(cat);
                  setMenuStep('mode');
                }}
              >
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <span className="ct-section-title" style={{ fontSize: 17, lineHeight: 1.25 }}>
                    {meta.label}
                  </span>
                  <span className="ct-counter" style={{ whiteSpace: 'nowrap', color: 'var(--ct-heading)' }}>
                    {getPool(cat, competition).length} Q
                  </span>
                </span>
                <span className="ct-label">
                  {meta.sub}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  if (drillState === 'idle' && picture && pictureSettings) {
    const total = { '10': 10, all: pool.length, endless: null }[pictureSettings.questions];
    const best = (mode: DrillMode, outOf: number | null) => {
      const n = readBestScore(keyFor(mode));
      return n === 0 ? null : outOf === null ? `${n}` : `${n} of ${outOf}`;
    };
    return (
      <GameMenu
        game={picture.id}
        section={picture.group}
        title={picture.title}
        blurb={picture.blurb}
        practiceBest={best('practice', total)}
        examRules={`All ${pool.length} pictures once, 15 seconds each.`}
        examBest={best('exam', pool.length)}
        onPractice={() => startPictures('practice')}
        onExam={() => startPictures('exam')}
      />
    );
  }

  if (drillState === 'idle') {
    // Only a topic gets here: a picture drill has the menu above.
    const meta = CATEGORY_META[categoryFilter as CategoryFilter];
    return (
      <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
        {/* Focused from a hub card, there is no in-drill category list to go
            back to - the hub itself is the way back, and the masthead already
            offers it. */}
        {!focused && (
          <button className="ct-link" onClick={() => setMenuStep('category')}>
            <ArrowLeft size={12} strokeWidth={2} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 5 }} />All topics
          </button>
        )}

        <h1 className="ct-title" style={{ marginTop: focused ? 0 : 16 }}>
          {meta.label}
        </h1>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, marginTop: 8, ...metaRow }}>
          <span>{meta.sub}</span>
          <span>{pool.length} questions</span>
          {bestScore > 0 && <span>Best {bestScore}</span>}
        </div>

        <div className="ct-rule" style={{ margin: '26px 0 22px' }} />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <button className="ct-solid" onClick={() => startDrill('practice')}>
            Practice · untimed
          </button>
          <button className="ct-ghost" onClick={() => startDrill('exam')}>
            Exam · {pool.length} Q · 15s each
          </button>
        </div>

        <p
          style={{
            maxWidth: '56ch',
            marginTop: 22,
            fontSize: 15,
            lineHeight: 1.55,
            color: 'var(--ct-muted)',
          }}
        >
          Practice draws without end and shows the rule behind every answer. The exam is one
          pass through the whole topic, fifteen seconds a question, with the explanations
          held back.
        </p>
      </section>
    );
  }

  if (drillState === 'playing' && current) {
    // An endless practice draw has no end to show progress towards, so the
    // run of pips belongs to deck runs only.
    const asked = deckTotal - deck.length;
    const pips = deckRun
      ? Array.from({ length: deckTotal }, (_, i) =>
          i < asked ? 'var(--ct-progress)' : i === asked ? 'var(--ct-heading)' : 'var(--ct-track)'
        )
      : null;

    return (
      <section className="ct-panel" style={{ marginTop: 24 }}>
        {/* The screen's h1 (audit F-04): what is being drilled, the same title
            as the menu. Focus still goes to the h2 prompt. */}
        <h1 className="sr-only">{titleOf(categoryFilter)}</h1>
        {/* Mounted, empty, with the question view; only its text changes. */}
        <AnswerLiveRegion message={announcement} />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            ...metaRow,
          }}
        >
          {/* A picture drill follows the games: Finish keeps an endless run's
              score, Abandon leaves any other run without one. */}
          <button className="ct-link ct-link-danger" onClick={picture && !endless ? resetToMenu : handleFinish}>
            <ArrowLeft size={12} strokeWidth={2} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 5 }} />
            {endless ? 'Finish' : 'Abandon'}
          </button>
          <span>
            {drillMode === 'exam'
              ? 'Exam · timed'
              : questionMs === null
                ? 'Practice · untimed'
                : `Practice · ${timerLabel(questionMs)} each`}
          </span>
          <span
            className="ct-counter"
            style={{
              color: questionMs !== null && timerWarning ? 'var(--ct-port)' : 'var(--ct-muted)',
            }}
          >
            {questionMs !== null ? `${timerSeconds}s` : `${answered} answered`}
          </span>
        </div>

        {pips && (
          <div style={{ display: 'flex', gap: 4, margin: '14px 0 0' }} aria-hidden="true">
            {pips.map((color, i) => (
              <span
                key={i}
                style={{ flex: 1, height: 6, borderRadius: 'var(--ct-radius-pill)', background: color }}
              />
            ))}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 14,
            marginTop: 20,
            ...metaRow,
          }}
        >
          {deckRun ? (
            <span className="ct-counter">
              Q {asked + 1} / {deckTotal}
            </span>
          ) : (
            <span className="ct-counter">Score {score}</span>
          )}
          <span>{picture ? picture.title : CATEGORY_LABELS[current.category]}</span>
        </div>

        <h2
          ref={promptRef}
          tabIndex={-1}
          className="ct-title"
          style={{ marginTop: 8, maxWidth: '44ch' }}
        >
          {current.prompt}
        </h2>

        <div className={`ct-quizbody${showPanel ? ' ct-has-visual' : ''}`}>
          {/* These two are siblings, and their keys MUST differ. Both were
              keyed on the bare question id, and React's response to two
              children sharing a key is documented as "may be duplicated
              and/or omitted": it stopped unmounting the diagram, so every
              picture drawn stayed in the DOM and piled up under the next
              question - including questions built with no diagram on purpose,
              where the previous anchor then sat beside "which anchor for this
              bottom?" and gave the answer away. The id still drives the
              remount; the prefix is what keeps the two apart. */}
          {showPanel && (
            <VisualPanel
              key={`visual-${current.id}`}
              questionId={current.id}
              revealed={selectedAnswer !== null}
            />
          )}

          <ScenarioCard
            key={`card-${current.id}`}
            question={current}
            options={options}
            selectedAnswer={selectedAnswer}
            // Practice reveals the verdict in place - and does so on a
            // timeout too, where the reader has the most to learn and nothing
            // of their own to look at. The exam still holds it back.
            reveal={awaitingNext && drillMode === 'practice'}
            locked={awaitingNext}
            colorblind={prefs.colorblind}
            showCitations={prefs.showCitations}
            onSelect={handleSelect}
            awaitingNext={awaitingNext}
            nextLabel={isLastOfDeck ? 'See results' : 'Next question'}
            onNext={handleNext}
            feedbackRef={feedbackRef}
            nextRef={nextRef}
          />
        </div>
      </section>
    );
  }

  if (drillState === 'finished') {
    const total = deckRun ? deckTotal : answered;
    const pass = total > 0 && score / total >= PASS_MARK;

    return (
      <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
        <div style={metaRow}>
          {drillMode === 'exam' ? 'Exam result' : 'Practice result'} ·{' '}
          {titleOf(categoryFilter)}
        </div>

        <h1
          ref={resultRef}
          tabIndex={-1}
          style={{
            margin: '10px 0 0',
            fontFamily: 'var(--ct-font-title)',
            fontWeight: 600,
            fontSize: 56,
            lineHeight: 1,
            letterSpacing: '-0.01em',
            color: pass ? 'var(--ct-stbd)' : 'var(--ct-port)',
          }}
        >
          {pass ? 'Pass' : 'Not yet'}
        </h1>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 30,
            marginTop: 18,
            ...metaRow,
          }}
        >
          <span>
            Score{' '}
            <strong className="ct-counter ct-figure" style={{ fontSize: 15 }}>
              {score}/{total}
            </strong>
          </span>
          <span>
            Pass mark{' '}
            <strong className="ct-counter ct-figure" style={{ fontSize: 15 }}>
              {Math.round(PASS_MARK * 100)}%
            </strong>
          </span>
          {bestScore > 0 && (
            <span>
              Best <strong className="ct-counter ct-figure" style={{ fontSize: 15 }}>{bestScore}</strong>
            </span>
          )}
        </div>

        <div className="ct-rule" style={{ margin: '26px 0 22px' }} />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <button className="ct-solid" onClick={() => (picture ? startPictures(drillMode) : startDrill(drillMode))}>
            Drill it again
          </button>
          <button className="ct-ghost" onClick={resetToMenu}>
            {picture ? 'Back to the menu' : focused ? 'Back to the topic' : 'All topics'}
          </button>
        </div>
      </section>
    );
  }

  return null;
}
