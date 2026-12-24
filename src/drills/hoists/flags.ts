import { FlagName, flagWords } from '../colregs/components/SignalFlagDisplay';
import { capitalise, countWord } from '../../lib/visualA11y';
import { shuffle } from '../../lib/shuffle';

// The set of forty and the substitute rule. Source for both: Pub. 102,
// International Code of Signals, US edition, revised 2020. The set is ch. 1
// sec. 3 (p. 4), the substitutes ch. 1 sec. 5 (p. 8), the colours its plate.

export type FlagId = string;
type Kind = 'letter' | 'numeral' | 'substitute' | 'answering';

export interface Flag {
  // What the ledger and the hoists use: 'A', '7', 'sub1', 'answer'.
  id: FlagId;
  kind: Kind;
  // On the chart and under a flag in the locker.
  short: string;
  name: string;
  // Its drawing, in SignalFlagDisplay's table.
  cloth: FlagName;
}

const LETTER_CLOTHS: FlagName[] = [
  'alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel', 'india', 'juliett', 'kilo', 'lima',
  'mike', 'november', 'oscar', 'papa', 'quebec', 'romeo', 'sierra', 'tango', 'uniform', 'victor', 'whiskey', 'xray',
  'yankee', 'zulu',
];
const NUMERAL_CLOTHS: FlagName[] = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'zero'];

export const ANSWERING: FlagId = 'answer';
// In order: the first repeats the first flag, and so on.
export const SUBSTITUTES: FlagId[] = ['sub1', 'sub2', 'sub3'];

export const FLAGS: Flag[] = [
  ...LETTER_CLOTHS.map((cloth): Flag => {
    const id = cloth[0].toUpperCase();
    return { id, kind: 'letter', short: id, name: capitalise(cloth), cloth };
  }),
  ...NUMERAL_CLOTHS.map((cloth, i): Flag => {
    const id = String((i + 1) % 10);
    return { id, kind: 'numeral', short: id, name: id, cloth };
  }),
  ...(['first', 'second', 'third'] as const).map((nth, i): Flag => {
    const short = ['1st', '2nd', '3rd'][i];
    return { id: SUBSTITUTES[i], kind: 'substitute', short, name: `${short} substitute`, cloth: `${nth}-substitute` };
  }),
  { id: ANSWERING, kind: 'answering', short: 'Ans', name: 'Answering pennant', cloth: 'answering' },
];

const BY_ID = new Map(FLAGS.map((f) => [f.id, f]));
export function flagById(id: FlagId): Flag {
  const flag = BY_ID.get(id);
  if (!flag) throw new Error(`No flag '${id}'`);
  return flag;
}

// ── The substitute rule, both ways ───────────────────────────────────────
//
// A set has one of every flag, so a repeated one needs a substitute. The first
// substitute repeats the first flag of the class (letters or numerals) just
// before it, the second the second and the third the third. A place already
// taken by a substitute counts: 1100 is 1, 1st, 0, 3rd. No substitute is used
// twice in a group.

const isNumeral = (c: string) => /[0-9]/.test(c);

// The flags for a code, top to bottom, or null if one set cannot make it.
export function hoistFor(code: string): FlagId[] | null {
  const flags: FlagId[] = [];
  // The code so far within the class now being hoisted.
  let run = '';
  for (const c of code) {
    if (!/[A-Z0-9]/.test(c)) return null;
    if (run && isNumeral(run[0]) !== isNumeral(c)) run = '';
    if (flags.includes(c)) {
      const substitute = SUBSTITUTES.find((s, i) => run[i] === c && !flags.includes(s));
      if (!substitute) return null;
      flags.push(substitute);
    } else flags.push(c);
    run += c;
  }
  return flags;
}

// The code a hoist reads, or null if it reads as none: a flag used twice, a
// substitute with nothing to repeat, or the answering pennant.
export function codeFrom(flags: readonly FlagId[]): string | null {
  if (flags.length === 0 || new Set(flags).size !== flags.length) return null;
  let code = '';
  let run = '';
  for (const id of flags) {
    const nth = SUBSTITUTES.indexOf(id);
    const c = nth < 0 ? id : run[nth];
    if (c === undefined || c.length !== 1) return null;
    if (run && isNumeral(run[0]) !== isNumeral(c)) run = '';
    code += c;
    run += c;
  }
  return code;
}

// What each flag of a code's hoist stands for: itself, or what it repeats.
export function readHoist(code: string): { flag: Flag; repeats: string | null }[] {
  return (hoistFor(code) ?? []).map((id, i) => {
    const flag = flagById(id);
    return { flag, repeats: flag.kind === 'substitute' ? code[i] : null };
  });
}

// ── In words ─────────────────────────────────────────────────────────────

// Shape, colours and pattern, never a name: a description can be read before
// the answer.
export function describeHoist(flags: readonly FlagId[]): string {
  const words = flags.map((id) => flagWords(flagById(id).cloth));
  if (words.length === 1) return `One flag on a halyard on the left: ${words[0]}.`;
  const nth = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];
  return (
    `${capitalise(countWord(words.length))} flags on a halyard on the left, from top to bottom. ` +
    words.map((w, i) => `${nth[i] ?? `Number ${i + 1}`}, ${w}.`).join(' ')
  );
}

export const hoistNames = (flags: readonly FlagId[]): string => flags.map((id) => flagById(id).name).join(', ');

export const itemId = (flag: FlagId): string => `hoist:${flag}`;

// The locker's order. With the chart hidden it is none, because alphabetical
// order would name every flag.
export const lockerOrder = (lettered: boolean): readonly Flag[] => (lettered ? FLAGS : shuffle(FLAGS));
