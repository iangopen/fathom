import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { DrillProps, GameMode, GameState } from '../../types';
import { AnswerLiveRegion, answerAnnouncement } from '../../lib/answerA11y';
import { readProgress, recordAnswer } from '../../lib/progress';
import { DEFAULT_PLAN, SessionPlan, isDefaultPlan, planQueue, timerLabel } from '../../lib/session';
import { bestScoreKey, readBestScore, writeBestScore } from '../../lib/storage';
import { pickIndexExcluding } from '../compass';
import { Strikes } from './Strikes';
import {
  BELLS_BLURB,
  BELLS_EXAM_MS,
  BELLS_ITEMS,
  BellsItem,
  BellsRound,
  ROUNDS,
  WATCHES,
  answerText,
  bellsLabel,
  capital,
  describeStrikes,
  explain,
  parse12,
  parse24,
  to12,
  to24,
  watchHours,
} from './table';

// Ship's bells and 24-hour time, in the compass game's shell: a menu, three
// modes, one question at a time, and a Next button that is the only way on.
// The answer is produced - typed or struck - and never picked from a list of
// possible answers.

const TITLE = 'Bells and time';
const TIMED_MS = 60000;

// A run from the category screen is on the whole card, so it mixes the rounds.
type Round = BellsRound | 'mixed';

const MODES: { id: GameMode; name: string }[] = [
  { id: 'practice', name: 'practice' },
  { id: 'timed', name: 'timed attack' },
  { id: 'exam', name: 'exam' },
];

const roundName = (round: Round) => ROUNDS.find((r) => r.id === round)?.name ?? 'All three rounds';

const metaRow: React.CSSProperties = {
  fontFamily: 'var(--ct-font-sans)',
  fontWeight: 500,
  fontSize: 13,
  lineHeight: 1.4,
  color: 'var(--ct-muted)',
};

interface Draft {
  text: string;
  half: 'a.m.' | 'p.m.' | null;
  strikes: number;
  watchId: string | null;
}
const EMPTY_DRAFT: Draft = { text: '', half: null, strikes: 0, watchId: null };

// What the draft says, or what is still missing from it. A slip is not a wrong
// answer: it is reported and the question stays open.
function readDraft(
  item: BellsItem,
  draft: Draft
): { correct: boolean; said: string } | { problem: string } {
  if (item.wants === 'bells') {
    const watch = WATCHES.find((w) => w.id === draft.watchId);
    if (draft.strikes === 0) return { problem: 'Strike the bell at least once.' };
    if (!watch) return { problem: 'Pick a watch.' };
    return {
      correct: draft.strikes === item.at.bells && watch.id === item.at.watch.id,
      said: `${bellsLabel(draft.strikes)}, ${watch.name.toLowerCase()}`,
    };
  }
  if (item.wants === '24-hour') {
    const minutes = parse24(draft.text);
    if (minutes === null) return { problem: 'Type a 24-hour time as four digits.' };
    return { correct: minutes === item.at.minutes, said: draft.text.trim() };
  }
  if (draft.half === null) return { problem: 'Pick a.m. or p.m.' };
  const minutes = parse12(draft.text, draft.half);
  if (minutes === null) return { problem: 'Type a 12-hour time: the hour, then the minutes.' };
  return { correct: minutes === item.at.minutes, said: to12(minutes) };
}

// One choice from a few, as native radios: one Tab stop, arrows to move.
function Picker<T extends string>({
  legend,
  name,
  choices,
  value,
  locked,
  onPick,
}: {
  legend: string;
  name: string;
  choices: { id: T; label: string }[];
  value: T | null;
  locked?: boolean;
  onPick: (id: T) => void;
}) {
  return (
    <fieldset className="ct-picker">
      <legend className="ct-label">{legend}</legend>
      <div>
        {choices.map(({ id, label }) => (
          <label key={id} className="ct-pick">
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={value === id}
              aria-disabled={locked || undefined}
              onChange={() => {
                if (!locked) onPick(id);
              }}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// The table itself, for the menu. Never on screen while a question is open.
const Reference: React.FC = () => (
  <table className="ct-reftable">
    <caption className="ct-label">The watches</caption>
    <thead>
      <tr>
        <th scope="col">Watch</th>
        <th scope="col">Hours</th>
        <th scope="col">Bells</th>
      </tr>
    </thead>
    <tbody>
      {WATCHES.map((w) => (
        <tr key={w.id}>
          <th scope="row">{w.name}</th>
          <td>{watchHours(w).join('-')}</td>
          <td>{w.bells.length === 8 ? '1 to 8' : w.bells.join(', ')}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

export default function BellsDrill({ start, onExit }: DrillProps) {
  const [gameState, setGameState] = useState<GameState>('idle');
  const [mode, setMode] = useState<GameMode>('practice');
  const [round, setRound] = useState<Round>(start ? 'mixed' : 'toTime');
  const [plan, setPlan] = useState<SessionPlan>(start?.plan ?? DEFAULT_PLAN);

  const [item, setItem] = useState<BellsItem | null>(null);
  // Bumped per question, so focus moves even if the same one comes round again.
  const [asked, setAsked] = useState(0);
  // The questions after this one, or null for a run that draws without end.
  const [queue, setQueue] = useState<BellsItem[] | null>(null);
  const [total, setTotal] = useState(0);
  const poolRef = useRef<BellsItem[]>(BELLS_ITEMS);

  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  // What the live region says while the question is open: the strikes so far,
  // or what is missing. Never anything about the answer.
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState(false);
  const [outcome, setOutcome] = useState<{ correct: boolean; said: string | null } | null>(null);
  const [score, setScore] = useState(0);

  // One clock: the whole run's (timed attack), each question's, or none.
  const [questionMs, setQuestionMs] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(TIMED_MS);
  const hasClock = mode === 'timed' || questionMs !== null;

  const bestKey = bestScoreKey('bells', round, mode);
  const [best, setBest] = useState(() => readBestScore(bestKey));
  useEffect(() => setBest(readBestScore(bestKey)), [bestKey]);

  const promptRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLHeadingElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);

  const ask = useCallback((next: BellsItem, perQuestion: number | null) => {
    setItem(next);
    setAsked((n) => n + 1);
    setDraft(EMPTY_DRAFT);
    setNote('');
    setProblem(false);
    setOutcome(null);
    if (perQuestion !== null) setTimeLeft(perQuestion);
  }, []);

  const startRun = (nextMode: GameMode, nextRound: Round = round, runPlan: SessionPlan = plan) => {
    const items = BELLS_ITEMS.filter((i) => nextRound === 'mixed' || i.round === nextRound);
    // Timed attack draws until the clock stops, so a count means nothing to it.
    const shaped = nextMode === 'timed' ? { ...runPlan, count: null } : runPlan;
    const planned = planQueue(items, (i) => i.id, shaped, readProgress());
    const isDeck = nextMode === 'exam' || (nextMode === 'practice' && !isDefaultPlan(runPlan));
    const perQuestion =
      nextMode === 'exam' ? BELLS_EXAM_MS : nextMode === 'practice' ? runPlan.perQuestionMs : null;

    poolRef.current = planned;
    setMode(nextMode);
    setRound(nextRound);
    setPlan(runPlan);
    setScore(0);
    setQuestionMs(perQuestion);
    setTimeLeft(TIMED_MS);
    // Front-first: index 0 is asked first (../../lib/session).
    setQueue(isDeck ? planned.slice(1) : null);
    setTotal(planned.length);
    ask(planned[0], perQuestion);
    setGameState('playing');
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

  const finish = useCallback(() => setGameState('finished'), []);

  useEffect(() => {
    if (gameState !== 'finished' || score <= best) return;
    setBest(score);
    writeBestScore(bestKey, score);
  }, [gameState, score, best, bestKey]);

  const quit = () => {
    if (onExit) onExit();
    else setGameState('idle');
  };

  // ── The clock ──
  // A question's own clock stops once it is answered; timed attack's one clock
  // keeps running across Next, as on the compass.
  const running =
    gameState === 'playing' && hasClock && (mode === 'timed' || outcome === null);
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
    if (mode === 'timed') finish();
    else setOutcome({ correct: false, said: null });
  }, [running, timeLeft, mode, finish]);

  // ── Answering ──
  const edit = (change: Partial<Draft>, say = '') => {
    if (outcome) return;
    setDraft((d) => ({ ...d, ...change }));
    setNote(say);
    setProblem(false);
  };

  const strike = (by: 1 | -1) => {
    const strikes = Math.min(8, Math.max(0, draft.strikes + by));
    edit({ strikes }, describeStrikes(strikes));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || outcome) return;
    const read = readDraft(item, draft);
    if ('problem' in read) {
      setNote(read.problem);
      setProblem(true);
      return;
    }
    setOutcome(read);
    if (read.correct) setScore((s) => s + 1);
    recordAnswer('bells', read.correct, item.id);
  };

  const next = () => {
    if (!item) return;
    if (queue === null) {
      const pool = poolRef.current;
      const at = pool.indexOf(item);
      ask(pool[pickIndexExcluding(pool.length, at < 0 ? null : at)], questionMs);
      return;
    }
    if (queue.length === 0) {
      finish();
      return;
    }
    setQueue(queue.slice(1));
    ask(queue[0], questionMs);
  };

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

  // ── The menu ──
  if (gameState === 'idle') {
    const count = BELLS_ITEMS.filter((i) => i.round === round).length;
    // All of the round's bests, each named by its mode. `best` is only the last
    // mode played, which the menu cannot assume was practice.
    const bests = MODES.map(({ id, name }) => ({
      name,
      score: readBestScore(bestScoreKey('bells', round, id)),
    }))
      .filter((b) => b.score > 0)
      .map((b) => `${b.name} ${b.score}`);
    return (
      <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
        <div style={metaRow}>Seamanship</div>
        <h1 className="ct-title" style={{ marginTop: 8 }}>
          {TITLE}
        </h1>
        <p className="ct-body" style={{ maxWidth: '56ch', margin: '16px 0 0', fontSize: 16, lineHeight: 1.55 }}>
          {BELLS_BLURB}
        </p>

        <div className="ct-rule" style={{ margin: '26px 0 22px' }} />

        <Picker
          legend="Round"
          name="bells-round"
          choices={ROUNDS.map((r) => ({ id: r.id, label: r.name }))}
          value={round === 'mixed' ? null : round}
          onPick={setRound}
        />
        <p className="ct-body" style={{ margin: '14px 0 0', fontSize: 15 }}>
          {ROUNDS.find((r) => r.id === round)?.blurb}
        </p>
        {bests.length > 0 && (
          <div className="ct-bests" style={{ marginTop: 8, ...metaRow }}>
            Best: {bests.join(' · ')}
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
            Exam · {count} · {timerLabel(BELLS_EXAM_MS)} each
          </button>
        </div>

        <div className="ct-rule" style={{ margin: '26px 0 18px' }} />
        <Reference />
        <p style={{ maxWidth: '56ch', margin: '14px 0 0', fontSize: 15, lineHeight: 1.55, color: 'var(--ct-muted)' }}>
          One bell for each half hour of the watch, struck in pairs, with eight at the end. The dog
          watches are two hours each: the first ends on four, and the second starts again at one and
          ends on eight.
        </p>
      </section>
    );
  }

  // ── The result ──
  if (gameState === 'finished' || !item) {
    return (
      <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
        <div style={metaRow}>
          {mode === 'exam' ? 'Exam result' : 'Session ended'} · {roundName(round)}
        </div>
        <h1
          ref={resultRef}
          tabIndex={-1}
          className="ct-counter ct-figure"
          style={{ margin: '10px 0 0', fontSize: 66, lineHeight: 0.9 }}
        >
          {score}
        </h1>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 30, marginTop: 18, ...metaRow }}>
          <span>{queue !== null ? `Correct out of ${total}` : 'Correct answers'}</span>
          {best > 0 && (
            <span>
              Best <strong className="ct-counter ct-figure" style={{ fontSize: 15 }}>{best}</strong>
            </span>
          )}
        </div>
        <div className="ct-rule" style={{ margin: '26px 0 22px' }} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <button className="ct-solid" onClick={() => startRun(mode)}>
            Run it again
          </button>
          <button className="ct-ghost" onClick={quit}>
            {onExit ? 'Back to the topic' : 'Back to the rounds'}
          </button>
        </div>
      </section>
    );
  }

  // ── A question ──
  const { at, wants } = item;
  const seconds = Math.ceil(timeLeft / 1000);
  const timedOut = outcome !== null && outcome.said === null;
  const locked = outcome !== null;
  const errorId = problem ? 'bells-problem' : undefined;
  const message = outcome
    ? answerAnnouncement({ correct: outcome.correct, timedOut, answer: answerText(item) })
    : note;

  return (
    <section className="ct-panel" style={{ marginTop: 24, maxWidth: 760 }}>
      <h1 className="sr-only">{TITLE}</h1>
      <AnswerLiveRegion message={message} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, ...metaRow }}>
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

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 26, marginTop: 14, ...metaRow }}>
        <span>{roundName(item.round)}</span>
        <span>
          Score <strong className="ct-counter ct-figure" style={{ fontSize: 15 }}>{score}</strong>
        </span>
        {queue !== null ? (
          <span>
            Q{' '}
            <strong className="ct-counter ct-figure" style={{ fontSize: 15 }}>
              {total - queue.length}/{total}
            </strong>
          </span>
        ) : (
          <span>
            Best <strong className="ct-counter ct-figure" style={{ fontSize: 15 }}>{best}</strong>
          </span>
        )}
      </div>

      <div className="ct-rule" style={{ margin: '16px 0 20px' }} />

      <h2 ref={promptRef} tabIndex={-1} className="ct-bellsprompt">
        <span>
          {item.round === 'toTime'
            ? 'What time is it?'
            : wants === 'bells'
              ? 'How many bells, and in which watch?'
              : `Write this as a ${wants} time`}
        </span>{' '}
        <strong>
          {item.round === 'toTime'
            ? at.watch.name
            : wants === '24-hour'
              ? to12(at.minutes)
              : to24(at.minutes)}
        </strong>{' '}
        {item.round === 'toTime' && <Strikes bells={at.bells} />}
      </h2>

      <form onSubmit={submit} style={{ marginTop: 20 }}>
        {wants === 'bells' ? (
          <>
            <div className="ct-bellrow">
              <button
                type="button"
                className="ct-ghost"
                aria-disabled={locked || draft.strikes === 8 || undefined}
                onClick={() => strike(1)}
              >
                Strike the bell
              </button>
              <button
                type="button"
                className="ct-ghost"
                aria-disabled={locked || draft.strikes === 0 || undefined}
                onClick={() => strike(-1)}
              >
                Undo a strike
              </button>
            </div>
            <div className="ct-struck">
              {draft.strikes > 0 ? (
                <>
                  <Strikes bells={draft.strikes} />
                  <span className="ct-counter" aria-hidden="true">{draft.strikes}</span>
                </>
              ) : (
                <span className="ct-label">Nothing struck yet</span>
              )}
            </div>
            <Picker
              legend="Watch"
              name="bells-watch"
              choices={WATCHES.map((w) => ({ id: w.id, label: w.name }))}
              value={draft.watchId}
              locked={locked}
              onPick={(watchId) => edit({ watchId })}
            />
          </>
        ) : (
          <>
            <label className="ct-label" htmlFor="bells-time" style={{ display: 'block' }}>
              {wants === '24-hour' ? '24-hour time, four digits' : '12-hour time, hour and minutes'}
            </label>
            <input
              id="bells-time"
              className="ct-field"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={5}
              value={draft.text}
              readOnly={locked}
              aria-invalid={problem || undefined}
              aria-describedby={errorId}
              onChange={(e) => edit({ text: e.target.value })}
            />
            {wants === '12-hour' && (
              <div style={{ marginTop: 14 }}>
                <Picker
                  legend="Morning or afternoon"
                  name="bells-half"
                  choices={[
                    { id: 'a.m.', label: 'a.m.' },
                    { id: 'p.m.', label: 'p.m.' },
                  ]}
                  value={draft.half}
                  locked={locked}
                  onPick={(half) => edit({ half })}
                />
              </div>
            )}
          </>
        )}

        {problem && (
          <p id="bells-problem" className="ct-problem">
            {note}
          </p>
        )}

        {!outcome && (
          <button type="submit" className="ct-solid" style={{ marginTop: 20 }}>
            Check answer
          </button>
        )}
      </form>

      {outcome && (
        <div
          className={`ct-fade ct-feedbackbox ${outcome.correct ? 'is-correct' : 'is-wrong'}`}
          style={{ marginTop: 20 }}
        >
          {/* The live region says the verdict and the answer; to assistive tech
              this is the heading of the explanation. */}
          <h3 ref={feedbackRef} tabIndex={-1} className="ct-feedback">
            <span aria-hidden="true">
              {outcome.correct ? 'Correct' : timedOut ? 'Time expired' : 'Incorrect'}
            </span>
            <span className="sr-only">Explanation</span>
          </h3>
          {!outcome.correct && (
            <p style={{ margin: 0, fontSize: 15 }}>
              {outcome.said && `You answered ${outcome.said}. `}The answer is{' '}
              <strong>{answerText(item)}</strong>.
            </p>
          )}
          <p className="ct-explanation" style={{ margin: 0 }}>
            {capital(explain(item))}
          </p>
          <button className="ct-solid" onClick={next}>
            {queue?.length === 0 ? 'See results' : 'Next question'}
          </button>
        </div>
      )}
    </section>
  );
}
