import { Progress, readProgress } from '../../lib/progress';
import { SessionPlan, planQueue } from '../../lib/session';
import { shuffle } from '../../lib/shuffle';
import { SIGNALS, Signal } from './book';
import { meaningsFor } from './exam';
import { FLAGS, FlagId, hoistFor, itemId, lockerOrder } from './flags';

export const HOISTS_BLURB =
  'Read a hoist of code flags, make one yourself, and find what it means in the code book, against the clock.';

// What a question asks: to read a hoist, to make one, or to read one and find
// its meaning in the book.
export const SKILLS = [
  { id: 'read', label: 'Read', hint: 'A hoist is flying. Enter its letters and numerals.' },
  { id: 'hoist', label: 'Hoist', hint: 'A code is shown. Pick its flags from the locker, top to bottom.' },
  { id: 'decode', label: 'Decode', hint: 'A hoist is flying. Find it in the code book and choose its meaning.' },
] as const;
export type Skill = (typeof SKILLS)[number]['id'];

// The flags a run records, one ledger item each. The third substitute is not
// one: it repeats a third flag, so it needs a hoist of four, and the book's
// codes have two or three.
const inBook = new Set(SIGNALS.flatMap((s) => hoistFor(s.code) ?? []));
export const HOIST_ITEMS: { id: string; label: string; flag: FlagId }[] = FLAGS.filter((f) => inBook.has(f.id)).map(
  (f) => ({ id: itemId(f.id), label: f.kind === 'letter' ? `${f.short}, ${f.name}` : f.name, flag: f.id })
);

export type Size = '2' | '3' | 'both';

export interface HoistQuestion {
  skill: Skill;
  signal: Signal;
  // Decode's four choices.
  meanings: string[];
  // Hoist's locker.
  order: ReturnType<typeof lockerOrder>;
}

// A run's questions. planQueue orders the flags (weakest first when asked), and
// each flag brings a code that flies it, so that every flag comes up about as
// often as the others. A flag whose codes have all been asked has had its turn.
export function drawHoists(
  skills: readonly Skill[],
  size: Size,
  plan: SessionPlan,
  lettered: boolean,
  progress: Progress = readProgress()
): HoistQuestion[] {
  const codes = shuffle(SIGNALS.filter((s) => size === 'both' || s.code.length === Number(size)));
  const flies = (s: Signal, flag: FlagId) => (hoistFor(s.code) ?? []).includes(flag);
  const items = HOIST_ITEMS.filter((i) => codes.some((s) => flies(s, i.flag)));
  const asked = new Set<Signal>();
  for (const item of planQueue(items, (i) => i.id, { ...plan, count: items.length }, progress)) {
    const signal = codes.find((s) => !asked.has(s) && flies(s, item.flag));
    if (signal) asked.add(signal);
  }
  const wanted = planQueue(items, (i) => i.id, plan, progress).length;
  return [...asked].slice(0, wanted).map((signal, i) => ({
    skill: skills[i % skills.length],
    signal,
    meanings: meaningsFor(signal),
    order: lockerOrder(lettered),
  }));
}
