import { PICTURE_DRILLS, PictureDrillId } from './pictureDrills';
import { ROUNDS } from '../drills/bells/table';
import { VESSELS } from '../drills/lights/table';
import { DEFAULT_PACE, PACES, WAYS } from '../drills/semaphore/table';
import { SKILLS } from '../drills/hoists/table';

// What each game lets a player set before a practice run. This is the one
// declaration: the menu draws its rows from it (components/GameMenu), prefs
// remembers and checks the values against it, and the best-score keys are
// built from them. An exam reads only the settings marked `both`; everything
// else about it is fixed by its game.

export interface Choice {
  id: string;
  label: string;
  // One line under the row while this choice is the chosen one.
  hint?: string;
}

export interface Setting {
  id: string;
  label: string;
  choices: readonly Choice[];
  // The default. It must be the id of one of the choices.
  initial: string;
  // Also decides which exam is sat, so the menu puts it above both blocks.
  both?: true;
  // What a run is on: the first row of the menu, above everything else.
  first?: true;
  // Left off the menu while it would change nothing.
  shown?: (values: GameValues) => boolean;
}

export type GameValues = Record<string, string>;

// ── Time, the same in every game ─────────────────────────────────────────

const RUNS = 'As many as you can before the time is up.';
export const TIMES = [
  { id: '30', label: '30s', hint: RUNS },
  { id: '60', label: '60s', hint: RUNS },
  { id: '120', label: '2 min', hint: RUNS },
  { id: 'none', label: 'No limit', hint: 'The run has no clock. Press Finish when you are done.' },
] as const;
type TimeId = (typeof TIMES)[number]['id'];

const time = (initial: TimeId) => ({ id: 'time', label: 'Time', choices: TIMES, initial }) as const;

// A run's length in milliseconds, or null for no limit.
export const timeMs = (id: TimeId): number | null => (id === 'none' ? null : Number(id) * 1000);

// ── The games ────────────────────────────────────────────────────────────

const SOME = 'Only these are asked. The rose still shows all 32.';
const POINTS = {
  id: 'points',
  label: 'Points asked',
  choices: [
    { id: '4', label: '4', hint: SOME },
    { id: '8', label: '8', hint: SOME },
    { id: '16', label: '16', hint: SOME },
    { id: '32', label: '32', hint: 'Every point on the rose is asked.' },
  ],
  initial: '32',
} as const;

const rose = (fixedHint: string) =>
  ({
    id: 'rose',
    label: 'Rose',
    choices: [
      { id: 'fixed', label: 'Fixed', hint: fixedHint },
      {
        id: 'turned',
        label: 'Turned',
        hint: 'Turned to a random heading for each point, so it has to be found, not remembered by position.',
      },
    ],
    initial: 'fixed',
  }) as const;

// ── The picture drills, all alike ────────────────────────────────────────

const PICTURE_SETTINGS = [
  {
    id: 'questions',
    label: 'Questions',
    choices: [
      { id: '10', label: '10', hint: 'Ten pictures from the drill.' },
      { id: 'all', label: 'All', hint: 'Every picture in the drill, once.' },
      { id: 'endless', label: 'Endless', hint: 'The whole drill, over and over. Press Finish when you are done.' },
    ],
    initial: '10',
  },
  {
    id: 'clock',
    label: 'Time per question',
    choices: [
      { id: 'none', label: 'None' },
      { id: '10', label: '10s' },
      { id: '20', label: '20s' },
    ],
    initial: 'none',
  },
  {
    id: 'weak',
    label: 'Focus on weak ones',
    choices: [
      { id: 'off', label: 'Off', hint: 'The pictures come in random order.' },
      { id: 'on', label: 'On', hint: 'The ones you miss more than you get right come first.' },
    ],
    initial: 'off',
  },
] as const;

// In a drill of ten or fewer, "10" would be "All" under another name.
const pictureSettings = (pictures: number): readonly Setting[] =>
  pictures > 10
    ? PICTURE_SETTINGS
    : PICTURE_SETTINGS.map((s) =>
        s.id === 'questions'
          ? { ...s, choices: s.choices.filter((c) => c.id !== '10'), initial: 'all' }
          : s
      );

// Night lights has the same three, but its vessels are asked from a new side
// each time, so a run is a number of questions and not a list of pictures.
const LIGHTS_SETTINGS = [
  {
    id: 'questions',
    label: 'Questions',
    choices: [
      { id: '10', label: '10', hint: 'Ten vessels, each seen from a random side.' },
      { id: '20', label: '20', hint: `Twenty of the ${VESSELS.length} vessels, each seen from a random side.` },
      { id: 'endless', label: 'Endless', hint: 'Every vessel, over and over, from a new side each time. Press Finish when you are done.' },
    ],
    initial: '10',
  },
  PICTURE_SETTINGS[1],
  {
    ...PICTURE_SETTINGS[2],
    choices: [{ id: 'off', label: 'Off', hint: 'The vessels come in random order.' }, PICTURE_SETTINGS[2].choices[1]],
  },
] as const;

// Keyed by the drill's id in ./games. A game's is also its syllabus card.
export const GAME_SETTINGS = {
  ...(Object.fromEntries(
    PICTURE_DRILLS.map((d) => [d.id, pictureSettings(d.questionIds.length)])
  ) as unknown as Record<PictureDrillId, typeof PICTURE_SETTINGS>),
  'night-lights': LIGHTS_SETTINGS,
  compass: [time('60'), POINTS, rose('North stays up.')],
  relative: [time('60'), POINTS, rose('Dead ahead stays up. Port red, starboard green.')],
  bells: [
    {
      id: 'round',
      label: 'Round',
      choices: ROUNDS.map((r) => ({ id: r.id, label: r.name, hint: r.blurb })),
      initial: 'toTime',
      both: true,
    },
    time('none'),
  ],
  semaphore: [
    {
      id: 'direction',
      label: 'Direction',
      choices: WAYS.map((w) => ({ id: w.id, label: w.name, hint: w.blurb })),
      initial: 'receive',
      both: true,
    },
    {
      id: 'chart',
      label: 'Semaphore chart',
      choices: [
        { id: 'chart', label: 'Shown', hint: 'The alphabet stays beside the game, as at the event.' },
        { id: 'nochart', label: 'Hidden', hint: 'From memory. Best scores are kept separately.' },
      ],
      initial: 'chart',
      both: true,
    },
    {
      id: 'content',
      label: 'Letters or words',
      choices: [
        { id: 'letters', label: 'Single letters' },
        { id: 'words', label: 'Short words' },
      ],
      initial: 'letters',
    },
    {
      id: 'pace',
      label: 'Pace, letters a minute',
      choices: PACES.map((p) => ({ id: String(p), label: String(p) })),
      initial: String(DEFAULT_PACE),
      // The figure only signals when you are receiving.
      shown: (values) => values.direction === 'receive',
    },
    time('none'),
  ],
  hoists: [
    { id: 'skill', label: 'What to practise', choices: SKILLS, initial: 'read', first: true },
    {
      id: 'chart',
      label: 'Flag chart',
      choices: [
        { id: 'chart', label: 'Shown', hint: 'All forty flags with their names, as in the book at the event.' },
        { id: 'nochart', label: 'Hidden', hint: 'From memory, and the locker loses its letters. Best scores are kept separately.' },
      ],
      initial: 'chart',
      both: true,
    },
    {
      id: 'flags',
      label: 'Flags in a hoist',
      choices: [
        { id: '2', label: '2', hint: 'Two letters.' },
        { id: '3', label: '3', hint: 'Two letters and a numeral, or three letters for a medical signal.' },
        { id: 'both', label: 'Both' },
      ],
      initial: 'both',
    },
    time('none'),
    {
      ...PICTURE_SETTINGS[2],
      choices: [
        { id: 'off', label: 'Off', hint: 'Every flag comes up about as often as the others.' },
        { id: 'on', label: 'On', hint: 'Hoists with the flags you miss most come first.' },
      ],
    },
  ],
} as const satisfies Record<string, readonly Setting[]>;

export type GameId = keyof typeof GAME_SETTINGS;
// The chosen id of every setting of a game.
export type SettingsOf<G extends GameId> = {
  [S in (typeof GAME_SETTINGS)[G][number] as S['id']]: S['choices'][number]['id'];
};
export type AllGameSettings = { [G in GameId]: SettingsOf<G> };

const GAME_IDS = Object.keys(GAME_SETTINGS) as GameId[];
export const isGameId = (id: string): id is GameId => GAME_IDS.includes(id as GameId);
export const settingsFor = (game: GameId): readonly Setting[] => GAME_SETTINGS[game];

const asObject = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};

// Every setting of every game, from whatever was stored: a value that is not
// one of the setting's choices reads as its default, one setting at a time.
export function readGameSettings(stored: unknown): AllGameSettings {
  const games = asObject(stored);
  const read = (game: GameId) => {
    const values = asObject(games[game]);
    return Object.fromEntries(
      settingsFor(game).map((s) => {
        const chosen = s.choices.find((c) => c.id === values[s.id]);
        return [s.id, chosen ? chosen.id : s.initial];
      })
    );
  };
  return Object.fromEntries(GAME_IDS.map((game) => [game, read(game)])) as AllGameSettings;
}

export const DEFAULT_GAME_SETTINGS = readGameSettings(null);

export const isDefaultSettings = (game: GameId, values: GameValues): boolean =>
  settingsFor(game).every((s) => values[s.id] === s.initial);

// ── Best scores ──────────────────────────────────────────────────────────

// The part of a best-score key that names a practice run: `practice:` and the
// value of each setting that changes what a score is worth. Two combinations
// per game were runs before there were settings, as "practice" and "timed
// attack"; `old` gives them those names, so the bests stored then are still
// the ones read and written. Nothing is migrated.
export function practiceName(values: string[], old: Record<string, 'practice' | 'timed'>): string {
  const combination = values.join(':');
  return old[combination] ?? `practice:${combination}`;
}
