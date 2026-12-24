import { shuffle } from '../../lib/shuffle';
import { SIGNALS, Signal } from './book';
import { ANSWERING, FlagId, SUBSTITUTES, codeFrom, hoistFor, hoistNames } from './flags';

// The event (AMR T-18, Rendezvous T-16): two messages sent and two received on
// one clock that counts up. The figures are the event's.
export const LIMIT_MS = 20 * 60000;
export const TARGET_MS = 10 * 60000;
export const WRONG_MS = 2 * 60000;
export const FAULT_MS = 60000;

export type Way = 'send' | 'receive';

export interface Leg {
  way: Way;
  signal: Signal;
}

// One message, judged. `wrong` is why the message is wrong; `fault` is the
// procedure error. Each is null when there is none.
export interface Result extends Leg {
  wrong: string | null;
  fault: string | null;
}

const flagsOf = (s: Signal) => hoistFor(s.code) ?? [];
const needsSubstitute = (s: Signal) => flagsOf(s).some((f) => SUBSTITUTES.includes(f));

// At the AMR the teams take turns. At the Rendezvous one team sends both of its
// messages first. Each way has one hoist of two flags and one of three, and at
// least one of the four needs a substitute.
export function drawExam(rendezvous: boolean): Leg[] {
  const ways: Way[] = rendezvous ? ['send', 'send', 'receive', 'receive'] : ['send', 'receive', 'send', 'receive'];
  const sizes = { send: shuffle([2, 3]), receive: shuffle([2, 3]) };
  const repeated = Math.floor(Math.random() * ways.length);
  const used = new Set<string>();
  return ways.map((way, i) => {
    const size = sizes[way].shift();
    const [signal] = shuffle(
      SIGNALS.filter((s) => s.code.length === size && !used.has(s.code) && (i !== repeated || needsSubstitute(s)))
    );
    used.add(signal.code);
    return { way, signal };
  });
}

// `answered`: the answering pennant was up before the hoist was lowered.
export function judgeSent(signal: Signal, flags: readonly FlagId[], answered: boolean): Result {
  const reads = codeFrom(flags);
  return {
    way: 'send',
    signal,
    wrong:
      reads === signal.code
        ? null
        : `You hoisted ${hoistNames(flags)}, which ${reads ? `reads ${reads}` : 'is not a code'}. It should be ${hoistNames(flagsOf(signal))}.`,
    fault: answered ? null : 'You lowered the hoist before the answering pennant was up.',
  };
}

// The receiver acknowledges with the answering pennant or R, and nothing else.
export function judgeTaken(signal: Signal, typed: string, meaning: string, reply: readonly FlagId[]): Result {
  const wrong = [
    typed === signal.code ? '' : `You read ${typed}.`,
    meaning === signal.meaning ? '' : `You chose “${meaning}”`,
  ].filter(Boolean);
  const acknowledged = reply.length === 1 && (reply[0] === ANSWERING || reply[0] === 'R');
  return {
    way: 'receive',
    signal,
    wrong: wrong.length > 0 ? wrong.join(' ') : null,
    fault: acknowledged
      ? null
      : reply.length === 0
        ? 'You did not acknowledge it.'
        : `You acknowledged it with ${hoistNames(reply)}. It should be the answering pennant or R.`,
  };
}

// A message the clock ran out on.
export const unfinished = (leg: Leg): Result => ({ ...leg, wrong: 'Not finished in time.', fault: null });

export interface Score {
  wrong: number;
  faults: number;
  // The time taken, then with the penalties.
  ms: number;
  total: number;
  stopped: boolean;
  satisfactory: boolean;
}

export function scoreExam(results: readonly Result[], ms: number, stopped: boolean): Score {
  const wrong = results.filter((r) => r.wrong !== null).length;
  const faults = results.filter((r) => r.fault !== null).length;
  const total = ms + wrong * WRONG_MS + faults * FAULT_MS;
  return { wrong, faults, ms, total, stopped, satisfactory: !stopped && total <= TARGET_MS };
}

// The right meaning and three from signals close to it in the book, so that the
// choice rests on reading every flag.
export function meaningsFor(signal: Signal): string[] {
  const at = SIGNALS.indexOf(signal);
  const near = SIGNALS.map((s, i) => ({ s, far: Math.abs(i - at) }))
    .filter((n) => n.far > 0)
    .sort((a, b) => a.far - b.far)
    .slice(0, 8)
    .map((n) => n.s.meaning);
  return shuffle([signal.meaning, ...shuffle(near).slice(0, 3)]);
}
