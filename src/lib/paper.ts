import { COLREGS_QUESTIONS, ColregsQuestion } from '../drills/colregs/constants';
import { CompetitionChoice, isCompetitionChoice } from './competitions';
import { AnswerRecord } from './progress';
import { QUIZ_TOPICS, drawPaper, homeTopic, quizTitle, toPass } from './quizzes';
import { shuffle } from './shuffle';
import { readJSON, readSession, writeJSON, writeSession } from './storage';

// One paper, from the moment it is started. It is a single plain object kept in
// sessionStorage, so a reload loses nothing. The clock is not stored: what is
// left is worked out from `startedAt`, so it runs on through a reload.
//
// Three states: none (null), in progress (`handedInAt` null), and handed in.
// Answers can change until it is handed in, and nothing is marked or written to
// the ledger before that.
export interface PaperQuestion {
  id: string;
  topic: string;
  // The order this paper shows them in, settled once.
  options: string[];
  answer: string | null;
  flagged: boolean;
}

export interface Paper {
  // The paper's own, so two copies of it (a duplicated tab copies
  // sessionStorage) are known to be one paper. See claimPaper.
  id: string;
  quizId: string;
  competition: CompetitionChoice;
  topics: string[];
  // What was asked for. The paper is shorter if the topics have fewer.
  count: number;
  minutes: number | null;
  startedAt: number;
  handedInAt: number | null;
  // The question on screen, from 0.
  at: number;
  questions: PaperQuestion[];
}

export type PaperSpec = Pick<Paper, 'quizId' | 'competition' | 'topics' | 'count' | 'minutes'>;

const BY_ID = new Map(COLREGS_QUESTIONS.map((q) => [q.id, q]));
export const questionOf = (q: PaperQuestion): ColregsQuestion => BY_ID.get(q.id)!;
export const isRight = (q: PaperQuestion): boolean => q.answer === questionOf(q).correctAnswer;

export function newPaper(spec: PaperSpec, now = Date.now()): Paper {
  return {
    id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 12)}`,
    quizId: spec.quizId,
    competition: spec.competition,
    topics: spec.topics,
    count: spec.count,
    minutes: spec.minutes,
    startedAt: now,
    handedInAt: null,
    at: 0,
    questions: drawPaper(spec.topics, spec.count, spec.competition, readLast(spec.quizId)).map(
      ({ topic, question }) => ({
        id: question.id,
        topic,
        options: shuffle(question.options),
        answer: null,
        flagged: false,
      })
    ),
  };
}

export function withQuestion(paper: Paper, index: number, change: Partial<PaperQuestion>): Paper {
  return { ...paper, questions: paper.questions.map((q, i) => (i === index ? { ...q, ...change } : q)) };
}

// When the clock runs out, or null when there is none.
export function deadlineOf({ startedAt, minutes }: Paper): number | null {
  return minutes === null ? null : startedAt + minutes * 60000;
}

export function msLeft(paper: Paper, now: number): number | null {
  const deadline = deadlineOf(paper);
  // Never more than the whole time, should the device's clock be put back.
  return deadline === null ? null : Math.min(Math.max(0, deadline - now), deadline - paper.startedAt);
}

// Handed in now, or at the deadline if that has passed.
export function handedIn(paper: Paper, now: number): Paper {
  const at = Math.min(now, deadlineOf(paper) ?? now);
  return { ...paper, handedInAt: Math.max(at, paper.startedAt) };
}

export function ranOut(paper: Paper): boolean {
  return paper.handedInAt !== null && paper.handedInAt === deadlineOf(paper);
}

export function blanks(paper: Paper): number[] {
  return paper.questions.flatMap((q, i) => (q.answer === null ? [i + 1] : []));
}

export interface PaperResult {
  score: number;
  total: number;
  toPass: number;
  passed: boolean;
  ms: number;
  topics: { topic: string; right: number; total: number }[];
  // Missed or blank, by place on the paper.
  missed: number[];
}

export function markPaper(paper: Paper): PaperResult {
  const { questions } = paper;
  const score = questions.filter(isRight).length;
  const need = toPass(paper.quizId, paper.competition, questions.length);
  return {
    score,
    total: questions.length,
    toPass: need,
    passed: score >= need,
    ms: (paper.handedInAt ?? paper.startedAt) - paper.startedAt,
    topics: paper.topics.flatMap((topic) => {
      const own = questions.filter((q) => q.topic === topic);
      return own.length > 0 ? [{ topic, right: own.filter(isRight).length, total: own.length }] : [];
    }),
    missed: questions.flatMap((q, i) => (isRight(q) ? [] : [i])),
  };
}

// What the ledger is told: every answer given, on the question's home card as
// anywhere else. A blank is not an answer.
export function answersOf(paper: Paper): AnswerRecord[] {
  return paper.questions
    .filter((q) => q.answer !== null)
    .map((q) => ({ categoryId: homeTopic(questionOf(q)), correct: isRight(q), itemId: q.id }));
}

// ── Storage ──────────────────────────────────────────────────────────────

const PAPER_KEY = 'quiz:paper';
const lastKey = (quizId: string) => `quiz:last:${quizId}`;

export function storePaper(paper: Paper | null): void {
  writeSession(PAPER_KEY, paper);
}

// The papers already in the ledger, newest last. In localStorage, because every
// tab has to see it. True the first time a paper is claimed and false after
// that, whichever copy of it asks.
const RECORDED_KEY = 'quiz:recorded';
const RECORDED_KEPT = 200;

export function claimPaper(id: string): boolean {
  const value = readJSON<unknown>(RECORDED_KEY, []);
  const recorded = Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  if (recorded.includes(id)) return false;
  writeJSON(RECORDED_KEY, [...recorded, id].slice(-RECORDED_KEPT));
  return true;
}

// The ids on the last paper handed in for a quiz, which the next one avoids.
export function readLast(quizId: string): string[] {
  const value = readJSON<unknown>(lastKey(quizId), []);
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
}

export function storeLast(paper: Paper): void {
  writeJSON(lastKey(paper.quizId), paper.questions.map((q) => q.id));
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= max;

function readQuestion(value: unknown, topics: readonly string[]): PaperQuestion | null {
  if (!isObject(value)) return null;
  const { id, topic, options, answer, flagged } = value;
  const question = typeof id === 'string' ? BY_ID.get(id) : undefined;
  if (!question || typeof topic !== 'string' || !topics.includes(topic)) return null;
  if (!Array.isArray(options) || options.length !== question.options.length) return null;
  if (!question.options.every((o) => options.includes(o))) return null;
  if (!(answer === null || (typeof answer === 'string' && options.includes(answer)))) return null;
  return { id: question.id, topic, options: [...options], answer: answer as string | null, flagged: flagged === true };
}

// Hostile input, like everything stored. A paper is one thing: if any part of
// it does not hold up, there is no paper, rather than a paper with a hole in it.
export function readPaper(now = Date.now()): Paper | null {
  const raw = readSession(PAPER_KEY);
  if (!isObject(raw) || !Array.isArray(raw.questions) || !Array.isArray(raw.topics)) return null;
  const { id, quizId, competition, count, minutes, startedAt, handedInAt, at } = raw;
  const topics: unknown[] = raw.topics;
  if (typeof id !== 'string' || !/^[\w-]{1,64}$/.test(id)) return null;
  if (typeof quizId !== 'string' || !quizTitle(quizId) || !isCompetitionChoice(competition)) return null;
  if (!topics.every((t): t is string => typeof t === 'string' && QUIZ_TOPICS.includes(t))) return null;
  if (!isCount(count, COLREGS_QUESTIONS.length)) return null;
  if (!(minutes === null || isCount(minutes, 24 * 60))) return null;
  // A minute's grace, for a device clock that was corrected backwards.
  if (typeof startedAt !== 'number' || !Number.isFinite(startedAt) || startedAt > now + 60000) return null;
  if (!(handedInAt === null || (typeof handedInAt === 'number' && handedInAt >= startedAt))) return null;

  const questions = raw.questions.map((q) => readQuestion(q, topics));
  if (questions.length === 0 || !questions.every((q) => q !== null)) return null;
  if (new Set(questions.map((q) => q.id)).size !== questions.length) return null;
  return {
    id,
    quizId,
    competition,
    topics: [...topics],
    count,
    minutes: minutes as number | null,
    startedAt,
    handedInAt: handedInAt as number | null,
    at: typeof at === 'number' && Number.isInteger(at) && at >= 0 && at < questions.length ? at : 0,
    questions,
  };
}
