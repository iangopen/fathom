import type { ColregsQuestion } from '../drills/colregs/constants';
import type { CompetitionChoice, CompetitionId } from './competitions';
import { CATEGORIES, PASS_MARK, categoryById, categoryBySource, poolFor } from './syllabus';
import { shuffle } from './shuffle';

// The mixed quizzes: papers that work like the written tests. This file says
// what is on one and how it is made up and marked; ./paper is the sheet the
// player fills in.
//
// To add a set quiz: one entry in QUIZZES. Its tile, start page, paper, result
// and tests follow.
//
// EVERY FIGURE IS FATHOM'S OWN UNLESS `events` SAYS OTHERWISE. `from` quotes the
// event's own document for the figures that come from it, by code, and the
// start page shows those words. A figure it leaves out is shown as ours, so
// never fill one in without the document.
export interface Quiz {
  id: string;
  title: string;
  blurb: string;
  // Syllabus category ids, all on the question bank. A topic the chosen
  // competition does not test drops out (poolFor).
  topics: readonly string[];
  questions: number;
  minutes: number;
  events?: Partial<Record<CompetitionId, QuizEvent>>;
}

export interface QuizEvent {
  code: string;
  // Right answers to pass, where the event's rule is not PASS_MARK.
  toPass?: number;
  from: { questions?: string; minutes?: string; pass?: string };
}

export const QUIZZES: readonly Quiz[] = [
  {
    id: 'rules',
    title: 'Rules of the Road and Aids to Navigation',
    blurb: 'Who gives way, lights, shapes, sound signals and buoys.',
    topics: ['hierarchy', 'lights', 'types', 'shapes', 'sound', 'buoyage'],
    questions: 25,
    minutes: 30,
    events: {
      amr: {
        code: 'T-17',
        from: { questions: 'T-17 has 25 questions.', pass: 'T-17 asks for a 70% team average.' },
      },
      rendezvous: {
        code: 'T-13',
        // 112 of 150 is 74.7%, which is 18.7 of 25.
        toPass: 19,
        from: {
          questions: 'T-13 has 25 questions.',
          minutes: 'T-13 gives 30 minutes.',
          pass: 'T-13 asks a team of six for 112 of 150, which is 19 of 25 each.',
        },
      },
    },
  },
  {
    id: 'signals',
    title: 'Signals and distress',
    blurb: 'Code flags, distress signals and calls on the VHF.',
    topics: ['flags', 'distress', 'vhf'],
    questions: 20,
    minutes: 20,
  },
  {
    id: 'seamanship',
    title: 'Seamanship and safety',
    blurb: 'Anchors, deck work, life jackets, fire, weather, tides and the chart.',
    topics: ['anchors', 'deck', 'pfd', 'fire', 'weather', 'tides', 'chart'],
    questions: 20,
    minutes: 20,
  },
];

// The one the player sets up. Its papers are kept apart under this id.
export const OWN_QUIZ = {
  id: 'own',
  title: 'Build your own',
  blurb: 'Choose the topics, how many questions and how long you have.',
} as const;

// Every topic on the question bank.
export const QUIZ_TOPICS: readonly string[] = CATEGORIES.filter((c) => c.status === 'live').map((c) => c.id);
export const QUESTION_CHOICES = [10, 20, 40] as const;
export const MINUTE_CHOICES = [null, 10, 20, 30, 45] as const;

export function quizById(id: string): Quiz | undefined {
  return QUIZZES.find((q) => q.id === id);
}

export function quizTitle(id: string): string | undefined {
  return id === OWN_QUIZ.id ? OWN_QUIZ.title : quizById(id)?.title;
}

// The topic a question is credited to: its home card.
export function homeTopic(question: ColregsQuestion): string {
  return categoryBySource(question.category)!.id;
}

// What each topic has to draw from under a competition. Two topics can list the
// same question (Day shapes also drills the Vessel types ones); it belongs to
// its home topic when that is on the paper, and otherwise to the first that
// lists it, so no question is in two of these.
export function topicPools(
  topics: readonly string[],
  competition: CompetitionChoice
): Map<string, ColregsQuestion[]> {
  const pools = new Map<string, ColregsQuestion[]>();
  const placed = new Set<string>();
  for (const topic of topics) {
    const listed = poolFor(categoryById(topic)!.source!, competition);
    const own = listed.filter((q) => {
      const home = homeTopic(q);
      return !placed.has(q.id) && (home === topic || !topics.includes(home));
    });
    own.forEach((q) => placed.add(q.id));
    if (own.length > 0) pools.set(topic, own);
  }
  return pools;
}

const sizeOf = (pools: Map<string, ColregsQuestion[]>) =>
  [...pools.values()].reduce((n, pool) => n + pool.length, 0);

// How many of `count` questions each topic gets: one each, then the next always
// to the topic furthest below its share by size. With more topics than
// questions the last ones would get none, so the builder does not offer that.
export function spread(pools: Map<string, ColregsQuestion[]>, count: number): Map<string, number> {
  const total = sizeOf(pools);
  const length = Math.min(count, total);
  const given = new Map([...pools.keys()].slice(0, length).map((topic) => [topic, 1]));
  for (let left = length - given.size; left > 0; left -= 1) {
    const short = (topic: string) => (length * pools.get(topic)!.length) / total - given.get(topic)!;
    const next = [...given.keys()]
      .filter((topic) => given.get(topic)! < pools.get(topic)!.length)
      .reduce((a, b) => (short(b) > short(a) ? b : a));
    given.set(next, given.get(next)! + 1);
  }
  return given;
}

// The questions of one paper, in the order they are asked. The ones on the last
// paper of the same quiz come up only when a topic has nothing else left.
export function drawPaper(
  topics: readonly string[],
  count: number,
  competition: CompetitionChoice,
  last: readonly string[] = []
): { topic: string; question: ColregsQuestion }[] {
  const pools = topicPools(topics, competition);
  const drawn = [...spread(pools, count)].flatMap(([topic, n]) => {
    const pool = shuffle(pools.get(topic)!);
    const fresh = pool.filter((q) => !last.includes(q.id));
    const seen = pool.filter((q) => last.includes(q.id));
    return [...fresh, ...seen].slice(0, n).map((question) => ({ topic, question }));
  });
  return shuffle(drawn);
}

// How long a paper really is: no longer than there are questions for it.
export function paperLength(topics: readonly string[], count: number, competition: CompetitionChoice): number {
  return Math.min(count, sizeOf(topicPools(topics, competition)));
}

export function eventFor(quizId: string, competition: CompetitionChoice): QuizEvent | undefined {
  return competition === 'all' ? undefined : quizById(quizId)?.events?.[competition];
}

// Right answers needed to pass a paper of `total`.
export function toPass(quizId: string, competition: CompetitionChoice, total: number): number {
  // Rounded up: 70% of 25 is 17.5, and 17 is short of it. The sliver is for
  // products such as 0.7 * 3 that land just off a whole number.
  return eventFor(quizId, competition)?.toPass ?? Math.ceil(total * PASS_MARK - 1e-9);
}
