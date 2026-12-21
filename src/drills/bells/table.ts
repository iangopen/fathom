// Ship's bells and 24-hour time. WATCHES is the one table: the questions, the
// answers, the reference on the menu and every description are derived from it.
//
// The US convention, the one past AMR answer keys use. A bell for each half
// hour of a watch, eight at its end, so eight bells belongs to the watch that
// is ENDING: 0800 is eight bells in the morning watch. The first dog watch ends
// on four; the second starts again at one and ends on eight.

export interface Watch {
  id: string;
  name: string;
  // Minutes after midnight.
  start: number;
  // What is struck at each half hour after the start, in order.
  bells: number[];
}

const FULL_WATCH = [1, 2, 3, 4, 5, 6, 7, 8];

export const WATCHES: Watch[] = [
  { id: 'first', name: 'First watch', start: 20 * 60, bells: FULL_WATCH },
  { id: 'middle', name: 'Middle watch', start: 0, bells: FULL_WATCH },
  { id: 'morning', name: 'Morning watch', start: 4 * 60, bells: FULL_WATCH },
  { id: 'forenoon', name: 'Forenoon watch', start: 8 * 60, bells: FULL_WATCH },
  { id: 'afternoon', name: 'Afternoon watch', start: 12 * 60, bells: FULL_WATCH },
  { id: 'first-dog', name: 'First dog watch', start: 16 * 60, bells: [1, 2, 3, 4] },
  { id: 'second-dog', name: 'Second dog watch', start: 18 * 60, bells: [1, 2, 3, 8] },
];

const DAY = 24 * 60;
const pad = (n: number) => String(n).padStart(2, '0');

export function to24(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}${pad(minutes % 60)}`;
}

// Noon and midnight are named: "12:00 a.m." means different things to
// different people.
export function to12(minutes: number): string {
  if (minutes % DAY === 0) return '12:00 midnight';
  if (minutes === DAY / 2) return '12:00 noon';
  const hour = Math.floor(minutes / 60);
  return `${hour % 12 || 12}:${pad(minutes % 60)} ${hour < 12 ? 'a.m.' : 'p.m.'}`;
}

// When a watch starts and ends, as it is written: the first watch is 2000-2400.
export function watchHours(watch: Watch): [string, string] {
  return [to24(watch.start), to24(watch.start + watch.bells.length * 30)];
}

// ── Strikes ──────────────────────────────────────────────────────────────

// How a count is rung: in pairs, with an odd one last. Data rather than a
// drawing, so a sound module can ring the same thing.
export function strikeGroups(bells: number): number[] {
  return [...Array<number>(Math.floor(bells / 2)).fill(2), ...(bells % 2 ? [1] : [])];
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];

// "five strikes: two, two, one". What is heard, never what it means.
export function describeStrikes(bells: number): string {
  if (bells === 0) return 'no strikes';
  const count = `${WORDS[bells]} ${bells === 1 ? 'strike' : 'strikes'}`;
  if (bells <= 2) return count;
  return `${count}: ${strikeGroups(bells).map((n) => WORDS[n]).join(', ')}`;
}

export function bellsLabel(bells: number): string {
  return `${WORDS[bells]} ${bells === 1 ? 'bell' : 'bells'}`;
}

// ── Every half hour of the day ───────────────────────────────────────────

export interface HalfHour {
  // Minutes after midnight, 0-1410. Midnight is 0.
  minutes: number;
  bells: number;
  watch: Watch;
}

export const HALF_HOURS: HalfHour[] = WATCHES.flatMap((watch) =>
  watch.bells.map((bells, i) => ({
    minutes: (watch.start + (i + 1) * 30) % DAY,
    bells,
    watch,
  }))
).sort((a, b) => a.minutes - b.minutes);

// ── Questions ────────────────────────────────────────────────────────────

export type BellsRound = 'toTime' | 'toBells' | 'clock';

export const ROUNDS: { id: BellsRound; name: string; blurb: string }[] = [
  {
    id: 'toTime',
    name: 'Bells to time',
    blurb: 'You get the watch and the strikes. Type the 24-hour time.',
  },
  {
    id: 'toBells',
    name: 'Time to bells',
    blurb: 'You get the time. Strike the bells and pick the watch.',
  },
  {
    id: 'clock',
    name: '24-hour clock',
    blurb: 'Turn 12-hour times into 24-hour times, and back.',
  },
];

export interface BellsItem {
  // The ledger key.
  id: string;
  round: BellsRound;
  at: HalfHour;
  // What has to be produced. A clock question goes one way or the other.
  wants: '24-hour' | '12-hour' | 'bells';
  // One line, for the "What you are missing" list.
  label: string;
}

// Each round asks all 48 half hours once. On the clock round the direction
// alternates, so every hour is asked both ways (one on the hour, the other on
// the half) and noon and midnight are only ever asked by name.
function wantsFor(round: BellsRound, minutes: number): BellsItem['wants'] {
  if (round === 'toTime') return '24-hour';
  if (round === 'toBells') return 'bells';
  return (Math.floor(minutes / 60) + (minutes % 60) / 30) % 2 === 0 ? '24-hour' : '12-hour';
}

function labelFor(round: BellsRound, { minutes, bells, watch }: HalfHour): string {
  if (round === 'toTime') return `${capital(bellsLabel(bells))}, ${watch.name.toLowerCase()}: what time?`;
  if (round === 'toBells') return `${to24(minutes)}: how many bells, and which watch?`;
  return wantsFor(round, minutes) === '24-hour'
    ? `${to12(minutes)} on the 24-hour clock`
    : `${to24(minutes)} on the 12-hour clock`;
}

export const BELLS_ITEMS: BellsItem[] = ROUNDS.flatMap(({ id: round }) =>
  HALF_HOURS.map((at) => ({
    id: `bells:${round}:${to24(at.minutes)}`,
    round,
    at,
    wants: wantsFor(round, at.minutes),
    label: labelFor(round, at),
  }))
);

// ── Answers ──────────────────────────────────────────────────────────────

// Four digits, with or without a colon. 2400 is midnight too. null is "not a
// time", which is a slip of the fingers rather than an answer.
export function parse24(text: string): number | null {
  const m = /^(\d{2}):?(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const [hour, minute] = [Number(m[1]), Number(m[2])];
  if (minute > 59 || hour > 24 || (hour === 24 && minute > 0)) return null;
  return (hour * 60 + minute) % DAY;
}

export function parse12(text: string, half: 'a.m.' | 'p.m.'): number | null {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const [hour, minute] = [Number(m[1]), Number(m[2])];
  if (minute > 59 || hour < 1 || hour > 12) return null;
  return (hour % 12) * 60 + minute + (half === 'p.m.' ? DAY / 2 : 0);
}

export function answerText({ wants, at }: BellsItem): string {
  if (wants === 'bells') return `${bellsLabel(at.bells)}, ${at.watch.name.toLowerCase()}`;
  return wants === '24-hour' ? to24(at.minutes) : to12(at.minutes);
}

// The line under the verdict.
export function explain({ round, at }: BellsItem): string {
  const time = at.minutes === 0 ? '0000, also written 2400,' : to24(at.minutes);
  if (round === 'clock') {
    const hour = Math.floor(at.minutes / 60);
    if (at.minutes === 0) return '12:00 midnight is 0000, also written 2400.';
    const how =
      hour === 0
        ? ' The hour after midnight is 00.'
        : hour > 12
          ? ` From 1 p.m. on, add 12 to the hour: ${hour - 12} + 12 = ${hour}.`
          : hour === 12
            ? ' The hour after noon stays 12.'
            : ' Before noon the hour is the same, written with two digits.';
    return `${to12(at.minutes)} is ${time}.${how}`;
  }
  const [from, to] = watchHours(at.watch);
  const last = at.minutes === (at.watch.start + at.watch.bells.length * 30) % DAY;
  return `${time} is ${bellsLabel(at.bells)} in the ${at.watch.name.toLowerCase()}, which runs ${from} to ${to}. ${
    last
      ? 'It is the last bell of that watch, not the start of the next.'
      : 'One bell is struck for each half hour of the watch.'
  }`;
}

export function capital(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Twenty seconds a question, against the other drills' fifteen: this answer is
// produced, up to eight strikes and a watch, rather than picked.
export const BELLS_EXAM_MS = 20000;

// One sentence, shared by the game's menu and its welcome tile.
export const BELLS_BLURB =
  'Bells and the 24-hour clock: tell the time from the strikes, and strike it from the time.';
