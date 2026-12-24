// What each competition tests, and which of it Fathom covers.
//
// Data only. The filter that turns a choice into a pool of questions is
// poolFor() in ./syllabus, and it is the only one: counts, runs, weak spots
// and bars all go through it.
//
// Everything here is taken from the competitions' own documents (named in
// `source`). Where a document gives no format for an event, `format` is null
// and nothing is drawn, rather than a guess.
//
// To add an event: one entry in `events`, with the syllabus category ids
// (./syllabus CATEGORIES) that feed it, and take it out of `uncovered`. To add
// a competition: one entry in COMPETITIONS. The switch, the Mastery page and
// the preference all read this array.

export type CompetitionId = 'amr' | 'rendezvous';

// "All topics" is not a profile. It is the absence of one, and behaves exactly
// as Fathom did before there were competitions.
export type CompetitionChoice = CompetitionId | 'all';

export interface CompetitionEvent {
  code: string;
  name: string;
  format: string | null;
  references: string[];
  // Syllabus category ids. A category may feed more than one event.
  categories: string[];
  // The part of a covered event that Fathom has nothing for.
  missing?: string;
  // The deepest question level the event tests (QuestionLevel in
  // ../drills/colregs/constants). Left out, it tests every level. The levels
  // measure depth of rule text, so only a Rules of the Road event sets this.
  maxLevel?: 1 | 2;
}

export interface Competition {
  id: CompetitionId;
  // The switch's label.
  name: string;
  fullName: string;
  source: { title: string; year: number };
  events: CompetitionEvent[];
  uncovered: { code: string; name: string }[];
}

const RULES_AND_AIDS = ['hierarchy', 'lights', 'types', 'shapes', 'sound', 'buoyage'];

export const COMPETITIONS: Competition[] = [
  {
    id: 'amr',
    name: 'AMR',
    fullName: 'Ancient Mariner Regatta',
    source: { title: 'Boarding Guide', year: 2026 },
    events: [
      {
        code: 'S-3',
        name: 'Quiz',
        format: '20 questions · 45 min · every Scout',
        references: ['Sea Scout Manual, all Apprentice and Ordinary requirements'],
        categories: ['anchors', 'deck', 'bells', 'pfd', 'fire', 'weather'],
        missing: 'the other Apprentice and Ordinary requirements',
      },
      {
        code: 'S-5',
        name: 'Compass & Relative Bearings',
        format: 'Ship event',
        references: [],
        categories: ['compass', 'relative'],
      },
      {
        code: 'T-7',
        name: 'Marine Distress Competency',
        format: 'Practical drill, with a VHF distress call',
        references: ['Sea Scout Manual'],
        categories: ['vhf', 'distress'],
        missing: 'the practical drill',
      },
      {
        code: 'T-14',
        name: 'Piloting',
        format: 'Chart work',
        references: [],
        categories: ['chart', 'tides'],
        missing: 'the chart work itself',
      },
      {
        code: 'T-17',
        name: 'Rules of the Road & Aids to Navigation',
        format: '25 questions · closed book · six Scouts · 70% team average to pass',
        references: [
          'USCG COLREGs',
          'Inland Rules',
          'Sea Scout Manual, Ordinary 9a, 9e, 9f and Able 9a',
        ],
        categories: RULES_AND_AIDS,
      },
      {
        code: 'T-18',
        name: 'International Code Flags',
        format: 'Two teams · each sends two messages and receives two · 10 min or less, penalties included',
        references: ['Pub. 102, International Code of Signals'],
        categories: ['flags', 'hoists'],
        missing: 'handling flags on a halyard',
      },
      {
        code: 'T-19',
        name: 'Semaphore',
        format: 'Four Scouts · two teams · each sends one message and receives one',
        references: ['Sea Scout Manual, 12th ed., p. 97'],
        categories: ['semaphore'],
        missing: 'reading aloud to a teammate who records',
      },
    ],
    uncovered: [
      { code: 'T-12 (A)', name: 'Sailing' },
      { code: 'T-16', name: 'First Aid' },
    ],
  },
  {
    id: 'rendezvous',
    name: 'Rendezvous',
    fullName: 'Rendezvous',
    source: { title: 'Rendezvous Manual', year: 2025 },
    events: [
      {
        code: 'S-4',
        name: 'Compass and Relative Bearings',
        format: null,
        references: [],
        categories: ['compass', 'relative'],
      },
      {
        code: 'S-6',
        name: "Mariner's Quiz",
        format: '30 questions · 45 min · every crewmember',
        references: ['Sea Scout Manual, 12th ed.'],
        categories: ['pfd', 'fire', 'bells'],
        missing: 'the Sea Scouting, customs, station bill, drill and lookout topics',
      },
      {
        code: 'T-3',
        name: 'Radio Communications',
        format: null,
        references: [],
        categories: ['vhf', 'distress'],
      },
      {
        code: 'T-4',
        name: 'Charting',
        format: null,
        references: [],
        categories: ['chart', 'tides'],
      },
      {
        code: 'T-11',
        name: 'Ground Tackle and Motor Boating',
        format: null,
        references: [],
        categories: ['anchors', 'deck'],
        missing: 'motor boating',
      },
      {
        code: 'T-13',
        name: 'Rules of the Road & Aids to Navigation',
        format: '25 questions · 30 min · team of 6 · 112/150 to pass',
        references: [
          'International and Inland Rules as published in the Sea Scout Manual, 12th ed., pp. 173-187',
        ],
        categories: RULES_AND_AIDS,
        // The Manual's chapter, not the full rule text.
        maxLevel: 2,
      },
      {
        code: 'T-16',
        name: 'International Code Flags',
        format: 'Two teams · each sends two messages and receives two · 10 min or less, penalties included',
        references: ['Pub. 102, International Code of Signals'],
        categories: ['flags', 'hoists'],
        missing: 'handling flags on a halyard',
      },
    ],
    uncovered: [
      { code: 'T-2', name: 'First Aid' },
      { code: 'T-9', name: 'Sailing' },
    ],
  },
];

export function competitionById(choice: CompetitionChoice): Competition | undefined {
  return COMPETITIONS.find((c) => c.id === choice);
}

// Stored values are hostile input: anything that is not one of the ids above
// reads as "never chosen".
export function isCompetitionChoice(value: unknown): value is CompetitionChoice {
  return value === 'all' || COMPETITIONS.some((c) => c.id === value);
}

export function competitionCovers(competition: Competition, categoryId: string): boolean {
  return competitionDepth(competition, categoryId) > 0;
}

// The deepest question level a competition asks on a category: the deepest any
// of the events it feeds asks, or 0 when none of them test it.
export function competitionDepth(competition: Competition, categoryId: string): number {
  return Math.max(
    0,
    ...competition.events
      .filter((e) => e.categories.includes(categoryId))
      .map((e) => e.maxLevel ?? 3)
  );
}
