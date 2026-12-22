import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { DrillProps, GameMode, GameState } from '../../types';
import { AnswerLiveRegion, answerAnnouncement } from '../../lib/answerA11y';
import { usePrefs } from '../../lib/prefs';
import { readProgress, recordAnswer } from '../../lib/progress';
import { DEFAULT_PLAN, SessionPlan, isDefaultPlan, planQueue } from '../../lib/session';
import { bestScoreKey, readBestScore, writeBestScore } from '../../lib/storage';
import { pickIndexExcluding } from '../compass';
import { Chart } from './Chart';
import { Dials } from './Dials';
import { Message, clock } from './Message';
import { Signaller } from './Signaller';
import { letterFrames, usePlayer } from './usePlayer';
import {
  INTERVAL,
  LETTERS,
  MESSAGE_LETTERS,
  MESSAGE_PROCEDURE,
  MessageScore,
  PACES,
  Pose,
  SEMAPHORE_BLURB,
  SEMAPHORE_ITEMS,
  SemaphoreItem,
  WAYS,
  Way,
  describePose,
  itemId,
  letterOf,
  lettersPerMinute,
  randomWord,
} from './table';

// Semaphore, in the bells game's shell: a menu, three modes, and a Next button
// that is the only way on. Practice and timed attack ask letters or short
// words; the exam (./Message) is one whole T-19 message.

const TITLE = 'Semaphore';
const TIMED_MS = 60000;

type Content = 'letters' | 'words';
const CONTENTS: { id: Content; name: string }[] = [
  { id: 'letters', name: 'Single letters' },
  { id: 'words', name: 'Short words' },
];

interface Question {
  way: Way;
  letters: string;
}
const ask = (item: SemaphoreItem): Question => ({ way: item.way, letters: item.letter });

// A run from the category screen is on the whole card, so it goes both ways.
type RunWay = Way | 'mixed';
const wayName = (way: RunWay) => WAYS.find((w) => w.id === way)?.name ?? 'Receive and send';

const MODE_NAMES: Record<GameMode, string> = {
  practice: 'practice',
  timed: 'timed attack',
  exam: 'exam',
};

const metaRow: React.CSSProperties = {
  fontFamily: 'var(--ct-font-sans)',
  fontWeight: 500,
  fontSize: 13,
  lineHeight: 1.4,
  color: 'var(--ct-muted)',
};

function Choice<T extends string | number>({
  legend,
  name,
  choices,
  value,
  onPick,
}: {
  legend: string;
  name: string;
  choices: { id: T; name: string }[];
  value: T | null;
  onPick: (id: T) => void;
}) {
  return (
    <fieldset className="ct-picker">
      <legend className="ct-label">{legend}</legend>
      <div>
        {choices.map((c) => (
          <label key={c.id} className="ct-pick">
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={value === c.id}
              onChange={() => onPick(c.id)}
            />
            {c.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const Figure: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <span>
    {label} <strong className="ct-counter ct-figure" style={{ fontSize: 15 }}>{value}</strong>
  </span>
);

export default function SemaphoreDrill({ start, onExit }: DrillProps) {
  const { prefs, savePrefs } = usePrefs();
  const chart = prefs.showSemaphoreChart;
  const pace = prefs.semaphorePace;

  const [gameState, setGameState] = useState<GameState>('idle');
  const [mode, setMode] = useState<GameMode>('practice');
  const [way, setWay] = useState<RunWay>(start ? 'mixed' : 'receive');
  const [content, setContent] = useState<Content>('letters');
  const [plan, setPlan] = useState<SessionPlan>(start?.plan ?? DEFAULT_PLAN);

  const [question, setQuestion] = useState<Question | null>(null);
  // Bumped per question, so focus and the figure restart on the same one too.
  const [asked, setAsked] = useState(0);
  // The questions after this one, or null for a run that draws without end.
  const [queue, setQueue] = useState<Question[] | null>(null);
  const [total, setTotal] = useState(0);
  const poolRef = useRef<Question[]>([]);

  const [text, setText] = useState('');
  const [pose, setPose] = useState<Pose>(INTERVAL);
  // Send: the letters made so far, '-' for a position that is no letter.
  const [made, setMade] = useState('');
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState('');
  const [outcome, setOutcome] = useState<{ correct: boolean; got: string; timedOut: boolean } | null>(null);

  const [score, setScore] = useState(0);
  const [letters, setLetters] = useState({ right: 0, asked: 0 });
  // Time spent answering: reading the feedback is not counted.
  const [spentMs, setSpentMs] = useState(0);
  const askedAt = useRef(0);

  const [questionMs, setQuestionMs] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(TIMED_MS);
  const hasClock = mode === 'timed' || questionMs !== null;

  // The exam: which sides are still to come, and the ones done.
  const [legs, setLegs] = useState<Way[]>([]);
  const [scores, setScores] = useState<MessageScore[]>([]);

  // The chart is part of the key: with it and from memory are different feats.
  const keyFor = (m: GameMode, ...more: string[]) =>
    bestScoreKey('semaphore', way, m === 'exam' ? 'message' : content, m, chart ? 'chart' : 'nochart', ...more);

  const promptRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLHeadingElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);

  const receiving = question?.way === 'receive';
  const { shown, signalling, replay } = usePlayer(
    gameState === 'playing' && receiving ? letterFrames(question.letters) : [],
    pace,
    asked
  );

  const put = useCallback((next: Question, perQuestion: number | null) => {
    setQuestion(next);
    setAsked((n) => n + 1);
    setText('');
    setPose(INTERVAL);
    setMade('');
    setNote('');
    setProblem('');
    setOutcome(null);
    askedAt.current = performance.now();
    if (perQuestion !== null) setTimeLeft(perQuestion);
  }, []);

  const startRun = (nextMode: GameMode, nextWay: RunWay = way, runPlan: SessionPlan = plan) => {
    setMode(nextMode);
    setWay(nextWay);
    setPlan(runPlan);
    setScore(0);
    setLetters({ right: 0, asked: 0 });
    setSpentMs(0);
    setScores([]);
    setGameState('playing');
    if (nextMode === 'exam') {
      // Both ways is what each Scout does at the event: takes one, sends one.
      setQuestion(null);
      setQuestionMs(null);
      setLegs(nextWay === 'mixed' ? ['receive', 'send'] : [nextWay]);
      return;
    }
    const perQuestion = nextMode === 'practice' ? runPlan.perQuestionMs : null;
    setQuestionMs(perQuestion);
    setTimeLeft(TIMED_MS);
    if (content === 'words' && nextWay !== 'mixed') {
      poolRef.current = [];
      setQueue(null);
      put({ way: nextWay, letters: newWord() }, perQuestion);
      return;
    }
    const items = SEMAPHORE_ITEMS.filter((i) => nextWay === 'mixed' || i.way === nextWay);
    // Timed attack draws until the clock stops, so a count means nothing to it.
    const shaped = nextMode === 'timed' ? { ...runPlan, count: null } : runPlan;
    const planned = planQueue(items, (i) => i.id, shaped, readProgress()).map(ask);
    poolRef.current = planned;
    // Front-first: index 0 is asked first (../../lib/session).
    setQueue(nextMode === 'practice' && !isDefaultPlan(runPlan) ? planned.slice(1) : null);
    setTotal(planned.length);
    put(planned[0], perQuestion);
  };

  // Launched from a category screen: straight into the run it configured.
  const startedRef = useRef(false);
  useLayoutEffect(() => {
    if (!start || startedRef.current) return;
    startedRef.current = true;
    startRun(start.mode, 'mixed', start.plan);
    // startRun is re-created every render; the ref is what makes this run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  const examLetters = scores.reduce((n, s) => n + s.letters, 0);
  const examProcedure = scores.reduce((n, s) => n + s.procedure, 0);
  const examMs = scores.reduce((n, s) => n + s.ms, 0);
  const lpm = mode === 'exam' ? lettersPerMinute(examLetters, examMs) : lettersPerMinute(letters.right, spentMs);

  const finish = useCallback(() => setGameState('finished'), []);

  const finalScore = mode === 'exam' ? examLetters + examProcedure : score;
  useEffect(() => {
    if (gameState !== 'finished') return;
    if (finalScore > readBestScore(keyFor(mode))) writeBestScore(keyFor(mode), finalScore);
    if (mode === 'exam' && lpm > readBestScore(keyFor('exam', 'lpm'))) {
      writeBestScore(keyFor('exam', 'lpm'), lpm);
    }
    // Once, as the run ends: nothing it reads changes after that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState]);

  const quit = () => {
    if (onExit) onExit();
    else setGameState('idle');
  };

  // ── Answering ──
  const settle = (got: string, timedOut = false) => {
    if (!question) return;
    const right = [...question.letters].map((l, i) => got[i] === l);
    const correct = got === question.letters;
    setSpentMs((ms) => ms + performance.now() - askedAt.current);
    setOutcome({ correct, got, timedOut });
    setNote('');
    setProblem('');
    // Running out of time is not an answer, so it is not recorded, as on the
    // compass.
    if (timedOut) return;
    setLetters((n) => ({ right: n.right + right.filter(Boolean).length, asked: n.asked + right.length }));
    if (correct) setScore((s) => s + 1);
    right.forEach((ok, i) => recordAnswer('semaphore', ok, itemId(question.way, question.letters[i])));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question || outcome) return;
    if (receiving) {
      // A slip of the fingers is reported, and the question stays open.
      if (!/^[A-Z]+$/.test(text)) {
        const slip = text === '' ? 'Type what you read.' : 'Letters only.';
        setProblem(slip);
        setNote(slip);
        return;
      }
      settle(text);
      return;
    }
    const all = made + (letterOf(pose) ?? '-');
    setMade(all);
    if (all.length === question.letters.length) settle(all);
    else setNote(`Letter ${all.length} made. Next is letter ${all.length + 1} of ${question.letters.length}.`);
  };

  const next = () => {
    if (!question) return;
    if (queue === null) {
      const pool = poolRef.current;
      if (pool.length === 0) {
        put({ way: question.way, letters: newWord() }, questionMs);
        return;
      }
      const at = pool.indexOf(question);
      put(pool[pickIndexExcluding(pool.length, at < 0 ? null : at)], questionMs);
      return;
    }
    if (queue.length === 0) {
      finish();
      return;
    }
    setQueue(queue.slice(1));
    put(queue[0], questionMs);
  };

  // ── The clock ──
  // A question's own clock stops once it is answered; timed attack's one clock
  // keeps running across Next, as on the compass.
  const running =
    gameState === 'playing' && mode !== 'exam' && hasClock && (mode === 'timed' || outcome === null);
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;
      setTimeLeft((t) => Math.max(0, t - delta));
    }, 100);
    return () => window.clearInterval(id);
  }, [running, asked]);

  useEffect(() => {
    if (!running || timeLeft > 0) return;
    if (mode === 'timed') {
      if (outcome === null) setSpentMs((ms) => ms + performance.now() - askedAt.current);
      finish();
    } else settle('', true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, timeLeft]);

  // ── Focus and the live region (src/lib/answerA11y.tsx) ──
  useLayoutEffect(() => {
    if (gameState === 'playing' && outcome) feedbackRef.current?.focus();
  }, [gameState, outcome]);
  useEffect(() => {
    if (gameState === 'playing') promptRef.current?.focus();
  }, [gameState, asked]);
  useEffect(() => {
    if (gameState === 'finished') resultRef.current?.focus();
  }, [gameState]);

  const beside = (body: React.ReactNode) => (
    <div className={`ct-semgrid${chart ? ' has-chart' : ''}`}>
      {body}
      {chart && (
        <div className="ct-panel">
          <Chart />
        </div>
      )}
    </div>
  );

  // ── The menu ──
  if (gameState === 'idle') {
    const bests = (['practice', 'timed', 'exam'] as GameMode[])
      .map((m) => ({ m, best: readBestScore(keyFor(m)) }))
      .filter((b) => b.best > 0)
      .map(({ m, best }) =>
        m === 'exam'
          ? `exam ${best} of ${MESSAGE_LETTERS + MESSAGE_PROCEDURE}, ${readBestScore(keyFor('exam', 'lpm'))} a minute`
          : `${MODE_NAMES[m]} ${best}`
      );
    return beside(
      <section className="ct-fade ct-panel">
        <div style={metaRow}>Signals and communication</div>
        <h1 className="ct-title" style={{ marginTop: 8 }}>
          {TITLE}
        </h1>
        <p className="ct-body" style={{ maxWidth: '56ch', margin: '16px 0 0', fontSize: 16, lineHeight: 1.55 }}>
          {SEMAPHORE_BLURB}
        </p>
        <div className="ct-rule" style={{ margin: '26px 0 22px' }} />
        <div style={{ display: 'grid', gap: 18 }}>
          <div>
            <Choice legend="Direction" name="semaphore-way" choices={WAYS} value={way === 'mixed' ? null : way} onPick={setWay} />
            <p className="ct-body" style={{ margin: '10px 0 0', fontSize: 15 }}>
              {WAYS.find((w) => w.id === way)?.blurb}
            </p>
          </div>
          <Choice legend="Practice and timed attack ask" name="semaphore-content" choices={CONTENTS} value={content} onPick={setContent} />
          {way === 'receive' && (
            <Choice
              legend="Pace, letters a minute"
              name="semaphore-pace"
              choices={PACES.map((p) => ({ id: p, name: String(p) }))}
              value={pace}
              onPick={(semaphorePace) => savePrefs({ ...prefs, semaphorePace })}
            />
          )}
          <label className="ct-pick" style={{ justifySelf: 'start' }}>
            <input
              type="checkbox"
              className="sr-only"
              checked={chart}
              onChange={(e) => savePrefs({ ...prefs, showSemaphoreChart: e.target.checked })}
            />
            Show the semaphore chart
          </label>
        </div>
        {bests.length > 0 && (
          <div className="ct-bests" style={{ marginTop: 14, ...metaRow }}>
            Best {chart ? 'with the chart' : 'from memory'}: {bests.join(' · ')}
          </div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 22 }}>
          <button className="ct-solid" onClick={() => startRun('practice')}>
            Practice · untimed
          </button>
          <button className="ct-ghost" onClick={() => startRun('timed')}>
            Timed attack · 60s
          </button>
          <button className="ct-ghost" onClick={() => startRun('exam')}>
            Exam · one message
          </button>
        </div>
      </section>
    );
  }

  // ── The result ──
  if (gameState === 'finished') {
    const outOf = (MESSAGE_LETTERS + MESSAGE_PROCEDURE) * scores.length;
    return (
      <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
        <div style={metaRow}>
          {mode === 'exam' ? 'Exam result' : 'Session ended'} · {wayName(way)} ·{' '}
          {chart ? 'with the chart' : 'from memory'}
        </div>
        <h1
          ref={resultRef}
          tabIndex={-1}
          className="ct-counter ct-figure"
          style={{ margin: '10px 0 0', fontSize: 66, lineHeight: 0.9 }}
        >
          {finalScore}
        </h1>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 30px', marginTop: 18, ...metaRow }}>
          <span>{mode === 'exam' ? `Points out of ${outOf}` : 'Correct answers'}</span>
          {mode !== 'exam' && <Figure label="Letters" value={`${letters.right}/${letters.asked}`} />}
          <Figure label="Letters a minute" value={lpm} />
          {mode === 'exam' && <Figure label="Time" value={clock(examMs)} />}
          <Figure label="Best" value={Math.max(finalScore, readBestScore(keyFor(mode)))} />
        </div>
        {scores.map((s) => (
          <div key={s.way} className="ct-semresult">
            <table className="ct-reftable">
              <caption className="ct-label">
                {wayName(s.way)}: letters {s.letters} of {MESSAGE_LETTERS}, procedure {s.procedure} of{' '}
                {MESSAGE_PROCEDURE}, {clock(s.ms)}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Message</th>
                  <th scope="col">You {s.way === 'send' ? 'sent' : 'read'}</th>
                  <th scope="col">Result</th>
                </tr>
              </thead>
              <tbody>
                {s.words.map((w, i) => (
                  <tr key={i}>
                    <td>{w}</td>
                    <td>{s.got[i] || '-'}</td>
                    <td>{s.got[i] === w ? 'Right' : 'Wrong'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
        <div className="ct-rule" style={{ margin: '26px 0 22px' }} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <button className="ct-solid" onClick={() => startRun(mode)}>
            Run it again
          </button>
          <button className="ct-ghost" onClick={quit}>
            {onExit ? 'Back to the topic' : 'Back to the menu'}
          </button>
        </div>
      </section>
    );
  }

  // ── The exam ──
  if (mode === 'exam' && legs.length > 0) {
    return beside(
      <Message
        // A new message for each side, and for each run.
        key={`${legs.length}`}
        way={legs[0]}
        pace={pace}
        title={TITLE}
        onQuit={quit}
        onDone={(s) => {
          setScores((all) => [...all, s]);
          if (legs.length > 1) setLegs(legs.slice(1));
          else finish();
        }}
      />
    );
  }
  if (!question) return null;

  // ── A question ──
  const seconds = Math.ceil(timeLeft / 1000);
  const locked = outcome !== null;
  const word = question.letters.length > 1;
  const message = outcome
    ? answerAnnouncement({ correct: outcome.correct, timedOut: outcome.timedOut, answer: [...question.letters].join(' ') })
    : note || (receiving && signalling ? describePose(shown.pose) : '');

  return beside(
    <section className="ct-panel">
      <h1 className="sr-only">{TITLE}</h1>
      <AnswerLiveRegion message={message} />
      <div className="ct-semtop">
        {/* Untimed practice has no end of its own, so leaving it is finishing it. */}
        <button className="ct-link ct-link-danger" onClick={mode === 'practice' ? finish : quit}>
          <ArrowLeft size={12} strokeWidth={2} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 5 }} />
          {mode === 'practice' ? 'Finish' : 'Abandon'}
        </button>
        {hasClock && (
          <span className="ct-counter" style={{ color: seconds <= 5 ? 'var(--ct-port)' : 'var(--ct-muted)' }}>
            {seconds}s
          </span>
        )}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 26px', marginTop: 14, ...metaRow }}>
        <span>{wayName(question.way)}</span>
        <Figure label="Score" value={score} />
        <Figure label="Letters a minute" value={lpm} />
        {queue !== null && <Figure label="Q" value={`${total - queue.length}/${total}`} />}
      </div>
      <div className="ct-rule" style={{ margin: '16px 0 20px' }} />

      <h2 ref={promptRef} tabIndex={-1} className="ct-bellsprompt">
        <span>
          {receiving
            ? word ? 'What word is this?' : 'What letter is this?'
            : word ? 'Send this word' : 'Send this letter'}
        </span>{' '}
        {!receiving && <strong>{question.letters}</strong>}
      </h2>

      <form onSubmit={submit} className="ct-semplay">
        {receiving ? (
          <>
            {!locked && (
              <div>
                <Signaller pose={shown.pose} />
                <button
                  type="button"
                  className="ct-ghost"
                  onClick={() => {
                    replay();
                    fieldRef.current?.focus();
                  }}
                >
                  Replay
                </button>
              </div>
            )}
            <div>
              <label className="ct-label" htmlFor="semaphore-text">
                What you read
              </label>
              <input
                ref={fieldRef}
                id="semaphore-text"
                className="ct-field"
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={word ? 3 : 1}
                value={text}
                readOnly={locked}
                aria-invalid={problem !== '' || undefined}
                aria-describedby={problem ? 'semaphore-problem' : undefined}
                onChange={(e) => {
                  if (locked) return;
                  setText(e.target.value.toUpperCase());
                  setProblem('');
                  setNote('');
                }}
              />
            </div>
          </>
        ) : (
          !locked && (
            <>
              <Signaller pose={pose} />
              <Dials pose={pose} onChange={setPose} />
              {word && (
                <div className="ct-label">
                  Letter {made.length + 1} of {question.letters.length}
                </div>
              )}
            </>
          )
        )}
        {problem && (
          <p id="semaphore-problem" className="ct-problem" style={{ margin: 0 }}>
            {problem}
          </p>
        )}
        {!locked && (
          <button type="submit" className="ct-solid">
            {receiving ? 'Check answer' : word ? 'Make this letter' : 'Check answer'}
          </button>
        )}
      </form>

      {outcome && (
        <div className={`ct-fade ct-feedbackbox ${outcome.correct ? 'is-correct' : 'is-wrong'}`} style={{ marginTop: 20 }}>
          {/* The live region says the verdict and the answer; to assistive tech
              this is the heading of the explanation. */}
          <h3 ref={feedbackRef} tabIndex={-1} className="ct-feedback">
            <span aria-hidden="true">
              {outcome.correct ? 'Correct' : outcome.timedOut ? 'Time expired' : 'Incorrect'}
            </span>
            <span className="sr-only">Explanation</span>
          </h3>
          {!outcome.correct && !outcome.timedOut && (
            <p style={{ margin: 0, fontSize: 15 }}>
              {question.way === 'send' ? sentWords(outcome.got) : `You read ${outcome.got}.`}
            </p>
          )}
          <ul className="ct-semanswer">
            {[...question.letters].map((l, i) => (
              <li key={i}>
                <Signaller pose={LETTERS[l]} decorative />
                <span>
                  <strong>{l}</strong>: {describePose(LETTERS[l])}
                </span>
              </li>
            ))}
          </ul>
          <button className="ct-solid" onClick={next}>
            {queue?.length === 0 ? 'See results' : 'Next question'}
          </button>
        </div>
      )}
    </section>
  );
}

const newWord = () => randomWord(Math.random() < 0.5 ? 2 : 3);

// '-' stands for a position that is no letter.
function sentWords(got: string): string {
  return got === '-' ? 'That position is not a letter.' : `You sent ${got}.`;
}
