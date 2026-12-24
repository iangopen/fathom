import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COLREGS_QUESTIONS } from '../drills/colregs/constants';
import { COMPETITIONS, CompetitionChoice } from '../lib/competitions';
import { TILES, drillForTopic } from '../lib/games';
import { Paper, answersOf, blanks, handedIn, markPaper, msLeft, newPaper, questionOf, ranOut, readLast, readPaper, storeLast, storePaper, withQuestion } from '../lib/paper';
import { MINUTE_CHOICES, OWN_QUIZ, QUESTION_CHOICES, QUIZZES, QUIZ_TOPICS, drawPaper, eventFor, paperLength, spread, toPass, topicPools } from '../lib/quizzes';
import { categoryById, poolFor } from '../lib/syllabus';

const CHOICES: CompetitionChoice[] = ['amr', 'rendezvous', 'all'];
const PAPERS = 200;
const everyQuiz = QUIZZES.flatMap((quiz) => CHOICES.map((choice) => ({ quiz, choice, name: `${quiz.id}, ${choice}` })));

// Storage for the node environment.
function memory(): Storage {
  const held = new Map<string, string>();
  return {
    getItem: (k: string) => held.get(k) ?? null,
    setItem: (k: string, v: string) => void held.set(k, v),
    removeItem: (k: string) => void held.delete(k),
    clear: () => held.clear(),
    key: () => null,
    length: 0,
  };
}
beforeEach(() => vi.stubGlobal('window', { localStorage: memory(), sessionStorage: memory() }));
afterEach(() => vi.unstubAllGlobals());

const spec = (quizId = 'rules', competition: CompetitionChoice = 'all') => {
  const quiz = QUIZZES.find((q) => q.id === quizId)!;
  return { quizId, competition, topics: [...quiz.topics], count: quiz.questions, minutes: quiz.minutes };
};
// A paper with its first `right` answered rightly and the next `wrong` wrongly.
function filled(paper: Paper, right: number, wrong = 0): Paper {
  return {
    ...paper,
    questions: paper.questions.map((q, i) => {
      const { correctAnswer } = questionOf(q);
      if (i < right) return { ...q, answer: correctAnswer };
      return i < right + wrong ? { ...q, answer: q.options.find((o) => o !== correctAnswer)! } : q;
    }),
  };
}

describe('the declarations', () => {
  it('are the three quizzes, on bank topics, each topic in one of them', () => {
    expect(QUIZZES.map((q) => [q.id, q.questions, q.minutes])).toEqual([
      ['rules', 25, 30],
      ['signals', 20, 20],
      ['seamanship', 20, 20],
    ]);
    expect(QUIZZES.flatMap((q) => q.topics).sort()).toEqual([...QUIZ_TOPICS].sort());
  });

  it("the rules quiz has the six topics of both competitions' rules event", () => {
    const [rules] = QUIZZES;
    for (const { id, events } of COMPETITIONS) {
      const event = events.find((e) => e.code === rules.events![id]!.code)!;
      expect([...event.categories].sort(), id).toEqual([...rules.topics].sort());
      // The figures it claims for the event are in the event's own format line.
      expect(event.format).toContain('25 questions');
    }
    const t13 = COMPETITIONS.find((c) => c.id === 'rendezvous')!.events.find((e) => e.code === 'T-13')!;
    expect(t13.format).toContain('30 min');
    expect(t13.format).toContain('112/150');
  });

  it('only the figures an event gives are said to be its own, with its code', () => {
    const claimed = everyQuiz.map(({ quiz, choice, name }) => [name, eventFor(quiz.id, choice)] as const).filter(([, e]) => e);
    expect(claimed.map(([name, e]) => [name, Object.keys(e!.from).sort()])).toEqual([
      ['rules, amr', ['pass', 'questions']],
      ['rules, rendezvous', ['minutes', 'pass', 'questions']],
    ]);
    for (const [, e] of claimed) for (const words of Object.values(e!.from)) expect(words).toContain(e!.code);
  });
});

describe(`${PAPERS} papers of each quiz under each competition`, () => {
  it.each(everyQuiz)('$name', ({ quiz, choice }) => {
    const allowed = new Set(quiz.topics.flatMap((t) => poolFor(categoryById(t)!.source!, choice)).map((q) => q.id));
    const tested = quiz.topics.filter((t) => poolFor(categoryById(t)!.source!, choice).length > 0);
    const sizes = spread(topicPools(quiz.topics, choice), quiz.questions);
    const asked = new Set<string>();
    for (let n = 0; n < PAPERS; n++) {
      const paper = drawPaper(quiz.topics, quiz.questions, choice);
      const ids = paper.map((p) => p.question.id);
      expect(ids).toHaveLength(quiz.questions);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.filter((id) => !allowed.has(id))).toEqual([]);
      expect([...new Set(paper.map((p) => p.topic))].sort()).toEqual([...tested].sort());
      for (const t of tested) expect(paper.filter((p) => p.topic === t)).toHaveLength(sizes.get(t)!);
      ids.forEach((id) => asked.add(id));
    }
    // Nothing is out of reach.
    expect(asked.size).toBe(allowed.size);
  });

  it('the Rendezvous leaves out weather and the level 3 rules questions', () => {
    expect([...topicPools(QUIZZES[2].topics, 'rendezvous').keys()]).not.toContain('weather');
    const rules = [...topicPools(QUIZZES[0].topics, 'rendezvous').values()].flat();
    expect(rules.filter((q) => q.level === 3)).toEqual([]);
    expect([...topicPools(QUIZZES[0].topics, 'amr').values()].flat().some((q) => q.level === 3)).toBe(true);
  });
});

describe('the spread', () => {
  it.each(everyQuiz)('$name is within one question of each topic’s share, after one each', ({ quiz, choice }) => {
    const pools = topicPools(quiz.topics, choice);
    const total = [...pools.values()].flat().length;
    const given = spread(pools, quiz.questions);
    expect([...given.values()].reduce((a, b) => a + b)).toBe(quiz.questions);
    for (const [topic, pool] of pools) {
      const share = (quiz.questions * pool.length) / total;
      expect(Math.abs(given.get(topic)! - share), topic).toBeLessThanOrEqual(1);
    }
  });

  it('a question on two of the topics belongs to its home one', () => {
    const both = topicPools(['shapes', 'types'], 'all');
    expect([both.get('shapes')!.length, both.get('types')!.length]).toEqual([9, 6]);
    expect(topicPools(['shapes'], 'all').get('shapes')).toHaveLength(15);
  });

  it('every paper the builder can offer has all its topics', () => {
    for (const choice of CHOICES) {
      const offered = [...topicPools(QUIZ_TOPICS, choice).keys()];
      for (let n = 1; n <= offered.length; n++) {
        const topics = offered.slice(0, n);
        for (const count of QUESTION_CHOICES.filter((c) => c >= n)) {
          const paper = drawPaper(topics, count, choice);
          expect(paper).toHaveLength(paperLength(topics, count, choice));
          expect(new Set(paper.map((p) => p.topic)).size).toBe(n);
        }
      }
    }
  });

  it('a topic with fewer questions than were asked for gives all it has', () => {
    expect(paperLength(['types'], 10, 'all')).toBe(6);
    expect(drawPaper(['types'], 10, 'all')).toHaveLength(6);
  });
});

describe('the next paper', () => {
  it.each(everyQuiz)('$name repeats a question only when its topic has run out', ({ quiz, choice }) => {
    const pools = topicPools(quiz.topics, choice);
    const sizes = spread(pools, quiz.questions);
    for (let n = 0; n < 50; n++) {
      const last = drawPaper(quiz.topics, quiz.questions, choice).map((p) => p.question.id);
      const next = drawPaper(quiz.topics, quiz.questions, choice, last);
      for (const [topic, pool] of pools) {
        const again = next.filter((p) => p.topic === topic && last.includes(p.question.id)).length;
        expect(again, topic).toBe(Math.max(0, 2 * sizes.get(topic)! - pool.length));
      }
    }
  });

  it('remembers the last paper of the same quiz only', () => {
    const first = newPaper(spec('signals'));
    storeLast(first);
    const ids = first.questions.map((q) => q.id);
    const again = newPaper(spec('signals')).questions.filter((q) => ids.includes(q.id));
    expect(again).toEqual([]);
    expect(readLast('signals')).toEqual(ids);
    expect(readLast('rules')).toEqual([]);
  });
});

describe('marking', () => {
  it.each([
    ['rules', 'amr', 18],
    ['rules', 'rendezvous', 19],
    ['rules', 'all', 18],
    ['signals', 'amr', 14],
    ['signals', 'rendezvous', 14],
    ['seamanship', 'rendezvous', 14],
  ] as const)('%s under %s passes on %i, not one below', (quizId, choice, need) => {
    const paper = newPaper(spec(quizId, choice));
    expect(toPass(quizId, choice, paper.questions.length)).toBe(need);
    for (const [right, passed] of [[need - 1, false], [need, true], [need + 1, true]] as const) {
      const result = markPaper(handedIn(filled(paper, right, 2), paper.startedAt + 1000));
      expect([result.score, result.passed]).toEqual([right, passed]);
    }
  });

  it('the pass mark is 70% rounded up for any length', () => {
    for (let total = 1; total <= 40; total++) {
      const need = toPass(OWN_QUIZ.id, 'rendezvous', total);
      expect(need * 10).toBeGreaterThanOrEqual(total * 7);
      expect((need - 1) * 10).toBeLessThan(total * 7);
    }
  });

  it('scores every topic, lists wrong and blank, and tells the ledger only of answers', () => {
    const paper = filled(newPaper(spec()), 10, 5);
    const result = markPaper(handedIn(paper, paper.startedAt + 1000));
    expect(result.missed).toEqual(Array.from({ length: 15 }, (_, i) => i + 10));
    expect(result.topics.reduce((n, t) => n + t.right, 0)).toBe(10);
    expect(result.topics.reduce((n, t) => n + t.total, 0)).toBe(25);
    expect(blanks(paper)).toHaveLength(10);
    expect(answersOf(paper).map((a) => a.itemId)).toEqual(paper.questions.slice(0, 15).map((q) => q.id));
  });

  it('a changed answer counts as its last value', () => {
    let paper = newPaper(spec());
    const { correctAnswer } = questionOf(paper.questions[0]);
    paper = withQuestion(paper, 0, { answer: correctAnswer });
    paper = withQuestion(paper, 0, { answer: paper.questions[0].options.find((o) => o !== correctAnswer)! });
    expect(markPaper(paper).score).toBe(0);
    paper = withQuestion(paper, 0, { answer: correctAnswer });
    expect(markPaper(paper).score).toBe(1);
  });
});

describe('the clock', () => {
  it('runs from the start time, and a late hand-in is dated at the deadline', () => {
    const paper = newPaper(spec(), 1_000_000);
    expect(msLeft(paper, 1_000_000)).toBe(30 * 60000);
    expect(msLeft(paper, 1_000_000 + 29 * 60000)).toBe(60000);
    expect(msLeft(paper, 1_000_000 + 90 * 60000)).toBe(0);
    expect(msLeft(paper, 0)).toBe(30 * 60000);
    const late = handedIn(paper, 1_000_000 + 90 * 60000);
    expect([markPaper(late).ms, ranOut(late)]).toEqual([30 * 60000, true]);
    expect(ranOut(handedIn(paper, 1_000_000 + 5))).toBe(false);
    const untimed = newPaper({ ...spec(), minutes: null }, 1_000_000);
    expect(msLeft(untimed, 9e12)).toBeNull();
    expect(ranOut(handedIn(untimed, 9e12))).toBe(false);
  });
});

describe('the stored paper', () => {
  const KEY = 'nauticalmaster:quiz:paper';

  it('reads back exactly, in progress and handed in', () => {
    const paper = { ...withQuestion(filled(newPaper(spec()), 3, 1), 4, { flagged: true }), at: 7 };
    storePaper(paper);
    expect(readPaper()).toEqual(paper);
    const done = handedIn(paper, paper.startedAt + 5000);
    storePaper(done);
    expect(readPaper()).toEqual(done);
    storePaper(null);
    expect(readPaper()).toBeNull();
  });

  const good = () => JSON.parse(JSON.stringify(newPaper(spec()))) as Record<string, any>;
  it.each<[string, (p: Record<string, any>) => unknown]>([
    ['not an object', () => 7],
    ['an array', () => []],
    ['without an id', ({ id: _id, ...p }) => p],
    ['an id that is not one', (p) => ({ ...p, id: '<b>' })],
    ['a quiz that is not there', (p) => ({ ...p, quizId: '__proto__' })],
    ['another competition', (p) => ({ ...p, competition: 'x' })],
    ['a topic off the bank', (p) => ({ ...p, topics: ['compass'] })],
    ['no questions', (p) => ({ ...p, questions: [] })],
    ['a repeated question', (p) => ({ ...p, questions: [p.questions[0], p.questions[0]] })],
    ['an unknown question', (p) => ({ ...p, questions: [{ ...p.questions[0], id: 'zz-99' }] })],
    ['an answer that is not an option', (p) => ({ ...p, questions: [{ ...p.questions[0], answer: '<b>' }] })],
    ['options that are not the question’s', (p) => ({ ...p, questions: [{ ...p.questions[0], options: ['a', 'b', 'c', 'd'] }] })],
    ['a start in the future', (p) => ({ ...p, startedAt: Date.now() + 1e9 })],
    ['a start that is not a number', (p) => ({ ...p, startedAt: 'now' })],
    ['a clock of no minutes', (p) => ({ ...p, minutes: 0 })],
    ['handed in before it began', (p) => ({ ...p, handedInAt: 1 })],
  ])('is dropped whole when it is %s', (_, spoil) => {
    window.sessionStorage.setItem(KEY, JSON.stringify(good()));
    expect(readPaper()).not.toBeNull();
    window.sessionStorage.setItem(KEY, JSON.stringify(spoil(good())));
    expect(readPaper()).toBeNull();
  });

  it('is dropped when it is not JSON, and a place off the end is the start', () => {
    window.sessionStorage.setItem(KEY, '{');
    expect(readPaper()).toBeNull();
    window.sessionStorage.setItem(KEY, JSON.stringify({ ...good(), at: 99 }));
    expect(readPaper()!.at).toBe(0);
  });

  it('a last-paper list that is not one reads as none', () => {
    for (const raw of ['{', '7', '{"a":1}', '[1,null]']) {
      window.localStorage.setItem('nauticalmaster:quiz:last:rules', raw);
      expect(newPaper(spec()).questions).toHaveLength(25);
    }
  });
});

describe('links to drills', () => {
  it('each topic with a picture drill links to it, and the rest to nothing', () => {
    expect(Object.fromEntries(QUIZ_TOPICS.map((t) => [t, drillForTopic(t)?.id]))).toEqual({
      hierarchy: undefined,
      lights: 'pic-lights',
      types: 'pic-shapes',
      shapes: 'pic-shapes',
      sound: 'pic-sounds',
      buoyage: 'pic-marks',
      flags: 'pic-flags',
      distress: 'pic-distress',
      deck: 'pic-boat',
      vhf: undefined,
      anchors: undefined,
      pfd: undefined,
      fire: undefined,
      weather: undefined,
      tides: undefined,
      chart: undefined,
    });
    expect(TILES).toHaveLength(11);
  });

  it('the bank is still 320 questions, and the builder’s choices are these', () => {
    expect(COLREGS_QUESTIONS).toHaveLength(320);
    expect(QUESTION_CHOICES).toEqual([10, 20, 40]);
    expect(MINUTE_CHOICES[0]).toBeNull();
  });
});
