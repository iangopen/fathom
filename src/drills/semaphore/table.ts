// Semaphore, as one table. The figure, the chart, the answer key and every
// description are derived from it.
//
// SOURCE: Sea Scout Manual, 12th edition (BSA 33239, 2016, updated October
// 2019), "Semaphore", printed page 97 - the chart and the procedure under it.
// It is the book the teams have in front of them at AMR T-19.

// Where an arm points, seen by someone FACING the signaller (as the chart is
// drawn), in eighths of a turn clockwise from straight down: 0 down, 2 out to
// the viewer's left (the signaller's right), 4 up, 6 out to the viewer's right.
export type Direction = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const DIRECTIONS: Direction[] = [0, 1, 2, 3, 4, 5, 6, 7];

// `right` and `left` are the signaller's own arms.
export interface Pose {
  right: Direction;
  left: Direction;
}
const pose = (right: Direction, left: Direction): Pose => ({ right, left });

export const LETTERS: Record<string, Pose> = {
  A: pose(1, 0), B: pose(2, 0), C: pose(3, 0), D: pose(4, 0),
  E: pose(0, 5), F: pose(0, 6), G: pose(0, 7), H: pose(2, 1),
  I: pose(3, 1), J: pose(4, 6), K: pose(1, 4), L: pose(1, 5),
  M: pose(1, 6), N: pose(1, 7), O: pose(2, 3), P: pose(2, 4),
  Q: pose(2, 5), R: pose(2, 6), S: pose(2, 7), T: pose(3, 4),
  U: pose(3, 5), V: pose(4, 7), W: pose(5, 6), X: pose(7, 5),
  Y: pose(3, 6), Z: pose(7, 6),
};
export const ALPHABET = Object.keys(LETTERS);

// The "front" or interval signal: both flags down in front, staffs crossed. It
// ends a word, and it is how the signaller stands at rest.
export const INTERVAL: Pose = pose(0, 0);

// Attention: "waving both flags repeatedly overhead in a scissorlike motion".
// The chart draws it as the arms of U with motion marks, so it is only told
// from U by the wave.
export const ATTENTION: Pose = pose(3, 5);

// What someone makes: a pose, held still or waved.
export interface Made {
  pose: Pose;
  waved: boolean;
}

// The two flags are alike, so which arm made which half cannot be seen.
export function samePose(a: Pose, b: Pose): boolean {
  return (
    (a.right === b.right && a.left === b.left) || (a.right === b.left && a.left === b.right)
  );
}

export function letterOf(p: Pose): string | null {
  return ALPHABET.find((l) => samePose(LETTERS[l], p)) ?? null;
}

// ── Words for what is seen ───────────────────────────────────────────────

const HEIGHT = ['straight down', 'low', 'straight out', 'high', 'straight up'];

export function directionWords(arm: 'right' | 'left', d: Direction): string {
  const height = HEIGHT[d <= 4 ? d : 8 - d];
  if (d === 0 || d === 4) return height;
  const side = d < 4 ? 'right' : 'left';
  return side === arm ? height : `across the body, ${height}`;
}

// Positions only, never the letter.
export function describePose(p: Pose, waved = false): string {
  if (samePose(p, INTERVAL)) return 'both flags down in front, crossed';
  const arms = `right arm ${directionWords('right', p.right)}; left arm ${directionWords('left', p.left)}`;
  return waved ? `both flags waving; ${arms}` : arms;
}

// ── Letters to drill ─────────────────────────────────────────────────────

export type Way = 'receive' | 'send';

export const WAYS: { id: Way; name: string; blurb: string }[] = [
  { id: 'receive', name: 'Receive', blurb: 'The figure signals. Type what you read.' },
  { id: 'send', name: 'Send', blurb: 'You get the letters. Set both arms for each one.' },
];

export interface SemaphoreItem {
  // The ledger key.
  id: string;
  way: Way;
  letter: string;
  label: string;
}

export const itemId = (way: Way, letter: string) => `semaphore:${way}:${letter}`;

export const SEMAPHORE_ITEMS: SemaphoreItem[] = WAYS.flatMap(({ id: way, name }) =>
  ALPHABET.map((letter) => ({ id: itemId(way, letter), way, letter, label: `${name} ${letter}` }))
);

// ── A T-19 message ───────────────────────────────────────────────────────

// Four two-letter words and one of three, of random letters: the past sheets
// are not real words either.
const MESSAGE_SHAPE = [2, 2, 2, 2, 3];

// No letter twice running: the Manual separates doubles with an extra interval,
// and the past sheets have none.
export function randomWord(length: number, random: () => number = Math.random): string {
  let word = '';
  while (word.length < length) {
    const letter = ALPHABET[Math.floor(random() * ALPHABET.length)];
    if (!word.endsWith(letter)) word += letter;
  }
  return word;
}

export function randomMessage(random: () => number = Math.random): string[] {
  return MESSAGE_SHAPE.map((n) => randomWord(n, random));
}

export type Step =
  | { kind: 'attention' }
  | { kind: 'letter'; letter: string; word: number }
  | { kind: 'interval' }
  // The A and the R that end the message.
  | { kind: 'end'; letter: string };

export function messageSteps(words: string[]): Step[] {
  return [
    { kind: 'attention' },
    ...words.flatMap((w, word): Step[] => [
      ...[...w].map((letter): Step => ({ kind: 'letter', letter, word })),
      { kind: 'interval' },
    ]),
    { kind: 'end', letter: 'A' },
    { kind: 'end', letter: 'R' },
  ];
}

// The receiver's side: K to the attention, C to each word, R to the AR.
export function expectedReplies(words: string[]): string[] {
  return ['K', ...words.map(() => 'C'), 'R'];
}

export function matches(step: Step, made: Made): boolean {
  if (step.kind === 'attention') {
    // The Manual waves the overhead position; the event's sheet says "Waving
    // J". Either one is taken.
    return made.waved && (samePose(made.pose, ATTENTION) || samePose(made.pose, LETTERS.J));
  }
  if (made.waved) return false;
  return samePose(made.pose, step.kind === 'interval' ? INTERVAL : LETTERS[step.letter]);
}

export interface Mark {
  ok: boolean;
  // null when the step was skipped.
  made: Made | null;
}

// Judges one signal against the step it should be. Returns a mark for every
// step it used up. Leaving out a procedure signal, or a word's last letter,
// costs that step alone: the signal is then judged as the step after it.
export function judge(steps: Step[], at: number, made: Made): Mark[] {
  if (matches(steps[at], made)) return [{ ok: true, made }];
  const next = steps[at + 1];
  const skippable =
    next && (steps[at].kind === 'attention' || steps[at].kind === 'interval' || next.kind === 'interval');
  if (skippable && matches(next, made)) return [{ ok: false, made: null }, { ok: true, made }];
  return [{ ok: false, made }];
}

export interface MessageScore {
  way: Way;
  words: string[];
  // What was read or sent, word by word; '-' for a letter that was not one.
  got: string[];
  letters: number;
  procedure: number;
  ms: number;
}
export const MESSAGE_LETTERS = MESSAGE_SHAPE.reduce((a, b) => a + b, 0);
// A side's half of the 14: attention, five intervals and AR, or K, five Cs and R.
export const MESSAGE_PROCEDURE = MESSAGE_SHAPE.length + 2;

export function scoreSend(words: string[], marks: Mark[], ms: number): MessageScore {
  const steps = messageSteps(words);
  const right = (kind: Step['kind']) => steps.filter((s, i) => s.kind === kind && marks[i]?.ok).length;
  return {
    way: 'send',
    words,
    got: words.map((_, word) =>
      steps
        .map((s, i) => {
          if (s.kind !== 'letter' || s.word !== word) return '';
          const made = marks[i]?.made;
          return (made && !made.waved && letterOf(made.pose)) || '-';
        })
        .join('')
    ),
    letters: right('letter'),
    // A and R are one signal, so one point, for both.
    procedure: right('attention') + right('interval') + (right('end') === 2 ? 1 : 0),
    ms,
  };
}

export function scoreReceive(
  words: string[],
  got: string[],
  replies: string[],
  ms: number
): MessageScore {
  return {
    way: 'receive',
    words,
    got,
    letters: words.reduce((n, w, i) => n + [...w].filter((l, j) => got[i]?.[j] === l).length, 0),
    procedure: expectedReplies(words).filter((r, i) => replies[i] === r).length,
    ms,
  };
}

// Only correct letters count, so guessing does not make anyone faster.
export function lettersPerMinute(correct: number, ms: number): number {
  return ms > 0 ? Math.round(correct / (ms / 60000)) : 0;
}

export const PACES = [10, 20, 30, 40, 60];
export const DEFAULT_PACE = 20;

// One sentence, shared by the game's menu and its welcome tile.
export const SEMAPHORE_BLURB =
  'Two flags, one letter at a time: read the signaller, then send a message yourself, against the clock.';
