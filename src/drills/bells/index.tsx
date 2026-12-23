import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { DrillProps, GameMode, GameState } from '../../types';
import { GameMenu } from '../../components/GameMenu';
import { Picker } from '../../components/Picker';
import { AnswerLiveRegion, answerAnnouncement } from '../../lib/answerA11y';
import { practiceName, timeMs } from '../../lib/gameSettings';
import { useGameSettings } from '../../lib/prefs';
import { readProgress, recordAnswer } from '../../lib/progress';
import { DEFAULT_PLAN, SessionPlan, isDefaultPlan, planQueue } from '../../lib/session';
import { bestScoreKey, readBestScore } from '../../lib/storage';
import { useBestScore } from '../../lib/useBestScore';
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

// Ship's bells and 24-hour time: the shared menu, practice and an exam, one
// question at a time, and a Next button that is the only way on.
// The answer is produced - typed or struck - and never picked from a list of
// possible answers.

const TITLE = 'Bells and time';

// A run from the category screen is on the whole card, so it mixes the rounds.
type Round = BellsRound | 'mixed';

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
  const { settings } = useGameSettings('bells');
  const round: Round = start ? 'mixed' : settings.round;
  // How long practice runs, or null for no limit.
  const practiceMs = timeMs(settings.time);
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

  // One clock: the whole run's (practice with a time), each question's, or none.
  const timedRun = mode === 'practice' && practiceMs !== null;
  const [questionMs, setQuestionMs] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const hasClock = timedRun || questionMs !== null;

  // One best per round and time. No limit and 60s were "practice" and "timed
  // attack", and keep those keys.
  const practiceKey = bestScoreKey(
    'bells',
    round,
    practiceName([settings.time], { none: 'practice', '60': 'timed' })
  );
  const examKey = bestScoreKey('bells', round, 'exam');
  const best = useBestScore(mode === 'exam' ? examKey : practiceKey, score, gameState === 'finished');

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

  const startRun = (nextMode: GameMode, runPlan: SessionPlan = plan) => {
    const items = BELLS_ITEMS.filter((i) => round === 'mixed' || i.round === round);
    // A timed run draws until its clock stops, so a count, and a clock for each
    // question, mean nothing to it.
    const timed = nextMode === 'practice' && practiceMs !== null;
    const planned = planQueue(items, (i) => i.id, timed ? { ...runPlan, count: null } : runPlan, readProgress());
    const isDeck = nextMode === 'exam' || (!timed && !isDefaultPlan(runPlan));
    const perQuestion = nextMode === 'exam' ? BELLS_EXAM_MS : timed ? null : runPlan.perQuestionMs;

    poolRef.current = planned;
    setMode(nextMode);
    setPlan(runPlan);
    setScore(0);
    setQuestionMs(perQuestion);
    setTimeLeft(practiceMs ?? 0);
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
    startRun(start.mode, start.plan);
    // startRun is re-created every render; the ref is what makes this run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  const finish = useCallback(() => setGameState('finished'), []);

  const quit = () => {
    if (onExit) onExit();
    else setGameState('idle');
  };

  // ── The clock ──
  // A question's own clock stops once it is answered; a timed run's one clock
  // keeps running across Next, as on the compass.
  const running = gameState === 'playing' && hasClock && (timedRun || outcome === null);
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
    if (timedRun) finish();
    else setOutcome({ correct: false, said: null });
  }, [running, timeLeft, timedRun, finish]);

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
    const practiceBest = readBestScore(practiceKey);
    const examBest = readBestScore(examKey);
    return (
      <GameMenu
        game="bells"
        section="Seamanship"
        title={TITLE}
        blurb={BELLS_BLURB}
        practiceBest={practiceBest > 0 ? String(practiceBest) : null}
        examRules={`${count} questions, ${BELLS_EXAM_MS / 1000} seconds each, one per half hour.`}
        examBest={examBest > 0 ? `${examBest} of ${count}` : null}
        onPractice={() => startRun('practice')}
        onExam={() => startRun('exam')}
      >
        <div className="ct-rule" style={{ margin: '26px 0 18px' }} />
        <Reference />
        <p style={{ maxWidth: '56ch', margin: '14px 0 0', fontSize: 15, lineHeight: 1.55, color: 'var(--ct-muted)' }}>
          One bell for each half hour of the watch, struck in pairs, with eight at the end. The dog
          watches are two hours each: the first ends on four, and the second starts again at one and
          ends on eight.
        </p>
      </GameMenu>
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
            {onExit ? 'Back to the topic' : 'Back to the menu'}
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
  // Practice with no limit has no end of its own, so leaving it is finishing it.
  const endless = mode === 'practice' && !timedRun;
  const errorId = problem ? 'bells-problem' : undefined;
  const message = outcome
    ? answerAnnouncement({ correct: outcome.correct, timedOut, answer: answerText(item) })
    : note;

  return (
    <section className="ct-panel" style={{ marginTop: 24, maxWidth: 760 }}>
      <h1 className="sr-only">{TITLE}</h1>
      <AnswerLiveRegion message={message} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, ...metaRow }}>
        <button className="ct-link ct-link-danger" onClick={endless ? finish : quit}>
          <ArrowLeft size={12} strokeWidth={2} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 5 }} />
          {endless ? 'Finish' : 'Abandon'}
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
