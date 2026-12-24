import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { DrillProps, GameMode, GameState } from '../../types';
import { GameMenu } from '../../components/GameMenu';
import { AnswerLiveRegion, answerAnnouncement } from '../../lib/answerA11y';
import { practiceName, timeMs } from '../../lib/gameSettings';
import { useGameSettings, usePrefs } from '../../lib/prefs';
import { recordAnswer } from '../../lib/progress';
import { DEFAULT_PLAN, SessionPlan, isDefaultPlan } from '../../lib/session';
import { shuffle } from '../../lib/shuffle';
import { bestScoreKey, readBestScore, writeBestScore } from '../../lib/storage';
import { useBestScore } from '../../lib/useBestScore';
import { AnswerOptions } from '../colregs/components/ScenarioCard';
import { clock } from '../semaphore/Message';
import { SIGNALS, cite } from './book';
import { FAULT_MS, Result, Score, TARGET_MS, WRONG_MS, scoreExam } from './exam';
import { CodeField, FlagEvent } from './FlagEvent';
import { FlagId, codeFrom, hoistFor, hoistNames, itemId, readHoist } from './flags';
import { Halyard } from './Halyard';
import { Build, Told } from './Locker';
import { HOISTS_BLURB, HoistQuestion, SKILLS, Skill, drawHoists } from './table';
import { Beside } from './Beside';

// Flag hoists: the shared menu, practice at reading, hoisting and decoding, and
// an exam (./FlagEvent) that is the whole event. Next is the only way on.

const TITLE = 'Flag hoists';

const metaRow: React.CSSProperties = {
  fontFamily: 'var(--ct-font-sans)',
  fontWeight: 500,
  fontSize: 13,
  lineHeight: 1.4,
  color: 'var(--ct-muted)',
};

const Figure: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <span>
    {label} <strong className="ct-counter ct-figure" style={{ fontSize: 15 }}>{value}</strong>
  </span>
);

const PROMPTS: Record<Skill, string> = {
  read: 'What code is this hoist?',
  hoist: 'Hoist this code',
  decode: 'What does this hoist mean?',
};

interface Outcome {
  correct: boolean;
  timedOut: boolean;
  // What the player did, in words, when it was not right.
  said: string;
}

export default function HoistsDrill({ start, onExit }: DrillProps) {
  const { prefs } = usePrefs();
  const { settings } = useGameSettings('hoists');
  const chart = settings.chart === 'chart';
  const practiceMs = timeMs(settings.time);
  // A run from the topic screen is on the whole topic: all three skills, and
  // hoists of either size.
  const skill = start ? 'mixed' : settings.skill;
  const size = start ? 'both' : settings.flags;

  const [gameState, setGameState] = useState<GameState>('idle');
  const [mode, setMode] = useState<GameMode>('practice');
  const [plan, setPlan] = useState<SessionPlan>(start?.plan ?? DEFAULT_PLAN);

  const [question, setQuestion] = useState<HoistQuestion | null>(null);
  // Bumped per question, so focus and the clock restart.
  const [asked, setAsked] = useState(0);
  const [queue, setQueue] = useState<HoistQuestion[]>([]);
  // How many questions the run has, or null for one that draws without end.
  const [total, setTotal] = useState<number | null>(null);

  const [text, setText] = useState('');
  const [picked, setPicked] = useState<FlagId[]>([]);
  const [meaning, setMeaning] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState('');
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const [score, setScore] = useState(0);
  const [flags, setFlags] = useState({ right: 0, asked: 0 });
  const [questionMs, setQuestionMs] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const timedRun = mode === 'practice' && practiceMs !== null;
  const hasClock = timedRun || questionMs !== null;

  const [exam, setExam] = useState<{ results: Result[]; score: Score } | null>(null);
  // Bumped per exam, so that another one starts from nothing.
  const [sitting, setSitting] = useState(0);

  // With the chart and from memory are different feats, as in semaphore. The
  // exam's best is a time with its penalties, in seconds, so lower is better.
  const practiceKey = bestScoreKey(
    'hoists',
    skill,
    practiceName([settings.time, size, start && plan.weakSpotsOnly ? 'on' : settings.weak], {}),
    settings.chart
  );
  const examKey = bestScoreKey('hoists', 'exam', settings.chart);
  const best = useBestScore(practiceKey, score, gameState === 'finished' && mode === 'practice');

  const promptRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLHeadingElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);

  const draw = (runPlan: SessionPlan) =>
    drawHoists(skill === 'mixed' ? shuffle(SKILLS.map((s) => s.id)) : [skill], size, runPlan, chart);

  const put = (next: HoistQuestion[], perQuestion: number | null) => {
    // Front-first: index 0 is asked first (../../lib/session).
    setQuestion(next[0]);
    setQueue(next.slice(1));
    setAsked((n) => n + 1);
    setText('');
    setPicked([]);
    setMeaning(null);
    setNote('');
    setProblem('');
    setOutcome(null);
    if (perQuestion !== null) setTimeLeft(perQuestion);
  };

  // An endless run goes through every flag, then draws again.
  const endlessPlan = (runPlan: SessionPlan): SessionPlan => ({
    ...runPlan,
    count: SIGNALS.length,
    weakSpotsOnly: start ? runPlan.weakSpotsOnly : settings.weak === 'on',
  });

  const startRun = (nextMode: GameMode, runPlan: SessionPlan = plan) => {
    setMode(nextMode);
    setPlan(runPlan);
    setScore(0);
    setFlags({ right: 0, asked: 0 });
    setExam(null);
    setGameState('playing');
    if (nextMode === 'exam') {
      setQuestion(null);
      setQuestionMs(null);
      setSitting((n) => n + 1);
      return;
    }
    // A timed run draws until its clock stops, so a count, and a clock for each
    // question, mean nothing to it.
    const timed = practiceMs !== null;
    const perQuestion = timed ? null : runPlan.perQuestionMs;
    const finite = !timed && !isDefaultPlan(runPlan);
    const questions = draw(finite ? runPlan : endlessPlan(runPlan));
    setQuestionMs(perQuestion);
    setTimeLeft(practiceMs ?? 0);
    setTotal(finite ? questions.length : null);
    put(questions, perQuestion);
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

  // ── Answering ──
  // `right` says which flags of the hoist were read or picked right.
  const settle = (correct: boolean, right: (flag: FlagId, i: number) => boolean, said: string) => {
    if (!question) return;
    const hoist = hoistFor(question.signal.code) ?? [];
    setOutcome({ correct, timedOut: false, said: correct ? '' : said });
    setNote('');
    setProblem('');
    if (correct) setScore((n) => n + 1);
    setFlags((n) => ({ right: n.right + hoist.filter(right).length, asked: n.asked + hoist.length }));
    hoist.forEach((flag, i) => recordAnswer('hoists', right(flag, i), itemId(flag)));
    if (!correct && prefs.haptics && typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(60);
      } catch {
        // Refused outright on some platforms.
      }
    }
  };

  // A slip is reported and the question stays open.
  const slip = (words: string) => {
    setProblem(words);
    setNote(words);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question || outcome) return;
    const { code } = question.signal;
    if (question.skill === 'read') {
      if (text === '') slip('Enter the code you read.');
      else settle(text === code, (_, i) => text[i] === code[i], `You read ${text}.`);
    } else if (picked.length === 0) slip('Pick at least one flag.');
    else {
      const reads = codeFrom(picked);
      settle(
        reads === code,
        (flag, i) => picked[i] === flag,
        `You hoisted ${hoistNames(picked)}, which ${reads ? `reads ${reads}` : 'is not a code'}.`
      );
    }
  };

  // The meaning that was chosen has a code of its own. The flags where the two
  // codes differ are the ones that were misread.
  const choose = (chosen: string) => {
    if (!question || outcome) return;
    const { code } = question.signal;
    const theirs = SIGNALS.find((s) => s.meaning === chosen)?.code ?? '';
    setMeaning(chosen);
    settle(chosen === question.signal.meaning, (_, i) => theirs[i] === code[i], `The meaning you chose is ${theirs}.`);
  };

  const next = () => {
    if (queue.length > 0) {
      put(queue, questionMs);
      return;
    }
    if (total !== null) {
      finish();
      return;
    }
    const again = draw(endlessPlan(plan));
    // Never the same code twice running.
    put(again[0].signal === question?.signal ? [...again.slice(1), again[0]] : again, questionMs);
  };

  // ── The clock ──
  // A question's own clock stops once it is answered; a timed run's one clock
  // keeps running across Next, as on the compass.
  const running = gameState === 'playing' && mode !== 'exam' && hasClock && (timedRun || outcome === null);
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
    // Running out of time is not an answer, so it is not recorded.
    if (timedRun) finish();
    else {
      setOutcome({ correct: false, timedOut: true, said: '' });
      setNote('');
      setProblem('');
    }
  }, [running, timeLeft, timedRun, finish]);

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
  const rendezvous = prefs.competition === 'rendezvous';
  if (gameState === 'idle') {
    const practiceBest = readBestScore(practiceKey);
    const examBest = readBestScore(examKey);
    return (
      <Beside chart={chart} bookOpen={false}>
        <GameMenu
          game="hoists"
          section="Signals and communication"
          title={TITLE}
          blurb={HOISTS_BLURB}
          practiceBest={practiceBest > 0 ? String(practiceBest) : null}
          examRules={
            `Two messages to send and two to take, on one clock. ` +
            (rendezvous ? 'You send both of yours first, as at the Rendezvous. ' : 'The two teams take turns, as at the AMR. ') +
            'Lower your hoist only when the other ship has the answering pennant up, and answer theirs with the answering ' +
            'pennant or R. A wrong message adds 2 minutes and a procedure error adds 1. ' +
            '10 minutes or less is satisfactory, and it stops at 20.'
          }
          examBest={examBest > 0 ? clock(examBest * 1000) : null}
          onPractice={() => startRun('practice')}
          onExam={() => startRun('exam')}
        >
          <div style={{ marginTop: 24 }}>
            <h2 className="ct-section-title">Repeated letters and numerals</h2>
            <p className="ct-body ct-measure" style={{ margin: '8px 0 0' }}>
              A set has one of each flag, so a substitute stands in for a second one. The 1st substitute repeats the first
              flag of the letters or numerals just before it, the 2nd the second and the 3rd the third. MMK is M, 1st
              substitute, K. MAA is M, A, 2nd substitute.
            </p>
          </div>
        </GameMenu>
      </Beside>
    );
  }

  // ── The results ──
  const again = (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 24 }}>
      <button className="ct-solid" onClick={() => startRun(mode)}>
        Run it again
      </button>
      <button className="ct-ghost" onClick={quit}>
        {onExit ? 'Back to the topic' : 'Back to the menu'}
      </button>
    </div>
  );
  if (gameState === 'finished' && exam) {
    const s = exam.score;
    return (
      <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
        <p className="ct-label" style={{ margin: 0 }}>
          Exam result · {TITLE} · {chart ? 'with the chart' : 'from memory'}
        </p>
        <h1 ref={resultRef} tabIndex={-1} className={`ct-verdict ${s.satisfactory ? 'is-pass' : 'is-short'}`}>
          {s.satisfactory ? 'Satisfactory' : 'Not yet'}
        </h1>
        {s.stopped && <p className="ct-body" style={{ margin: '10px 0 0' }}>The event stopped at 20 minutes.</p>}
        <dl className="ct-quizfigures">
          {[
            ['Time taken', clock(s.ms)],
            ['Wrong messages', `${s.wrong} (+${clock(s.wrong * WRONG_MS)})`],
            ['Procedure errors', `${s.faults} (+${clock(s.faults * FAULT_MS)})`],
            ['Time with penalties', clock(s.total)],
            ['Satisfactory', `${clock(TARGET_MS)} or less`],
            ['Best', readBestScore(examKey) > 0 ? clock(readBestScore(examKey) * 1000) : 'none yet'],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="ct-label">{label}</dt>
              <dd className="ct-quizfigure">{value}</dd>
            </div>
          ))}
        </dl>
        <h2 className="ct-section-title" style={{ margin: '26px 0 0' }}>
          The four messages
        </h2>
        <ol className="ct-hoistresults">
          {exam.results.map((r) => (
            <li key={r.signal.code}>
              <strong>
                {r.way === 'send' ? 'Sent' : 'Taken'}: {r.signal.code}
              </strong>
              <span>{r.signal.meaning}</span>
              {r.wrong && <span>Wrong message. {r.wrong}</span>}
              {r.fault && <span>Procedure error. {r.fault}</span>}
              {!r.wrong && !r.fault && <span>Right.</span>}
            </li>
          ))}
        </ol>
        {again}
      </section>
    );
  }
  if (gameState === 'finished') {
    return (
      <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
        <div style={metaRow}>
          Session ended · {SKILLS.find((s) => s.id === skill)?.label ?? 'Read, hoist and decode'} ·{' '}
          {chart ? 'with the chart' : 'from memory'}
        </div>
        <h1
          ref={resultRef}
          tabIndex={-1}
          className="ct-counter ct-figure"
          style={{ margin: '10px 0 0', fontSize: 66, lineHeight: 0.9 }}
        >
          {score}
        </h1>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 30px', marginTop: 18, ...metaRow }}>
          <span>Correct answers</span>
          <Figure label="Flags" value={`${flags.right}/${flags.asked}`} />
          <Figure label="Best" value={best} />
        </div>
        {again}
      </section>
    );
  }

  // ── The exam ──
  if (mode === 'exam') {
    return (
      <FlagEvent
        key={sitting}
        title={TITLE}
        chart={chart}
        rendezvous={rendezvous}
        onQuit={quit}
        onDone={(results, ms, stopped) => {
          const result = scoreExam(results, ms, stopped);
          const seconds = Math.max(1, Math.floor(result.total / 1000));
          const before = readBestScore(examKey);
          if (!stopped && (before === 0 || seconds < before)) writeBestScore(examKey, seconds);
          setExam({ results, score: result });
          finish();
        }}
      />
    );
  }
  if (!question) return null;

  // ── A question ──
  const { signal } = question;
  const seconds = Math.ceil(timeLeft / 1000);
  const locked = outcome !== null;
  const answer = question.skill === 'decode' ? signal.meaning.replace(/[.]$/, '') : signal.code;
  const message = outcome ? answerAnnouncement({ ...outcome, answer }) : note;

  return (
    <Beside
      // The locker has the letters on it, so making a hoist needs no chart.
      chart={chart && question.skill !== 'hoist'}
      bookOpen={question.skill === 'decode'}
      key={question.skill}
    >
      <section className="ct-panel">
        <h1 className="sr-only">{TITLE}</h1>
        <AnswerLiveRegion message={message} />
        <div className="ct-semtop">
          {/* With no limit it has no end of its own, so leaving it is finishing it. */}
          <button className="ct-link ct-link-danger" onClick={timedRun ? quit : finish}>
            <ArrowLeft size={12} strokeWidth={2} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 5 }} />
            {timedRun ? 'Abandon' : 'Finish'}
          </button>
          {hasClock && (
            <span className="ct-counter" style={{ color: seconds <= 5 ? 'var(--ct-port)' : 'var(--ct-muted)' }}>
              {seconds}s
            </span>
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 26px', marginTop: 14, ...metaRow }}>
          <span>{SKILLS.find((s) => s.id === question.skill)?.label}</span>
          <Figure label="Score" value={score} />
          {total !== null && <Figure label="Q" value={`${total - queue.length}/${total}`} />}
        </div>
        <div className="ct-rule" style={{ margin: '16px 0 20px' }} />

        <h2 ref={promptRef} tabIndex={-1} className="ct-bellsprompt">
          <span>{PROMPTS[question.skill]}</span> {question.skill === 'hoist' && <strong>{signal.code}</strong>}
        </h2>

        <form onSubmit={submit} className="ct-semplay" key={asked}>
          {question.skill === 'hoist' ? (
            !locked && (
              <Build
                label="Your halyard"
                flags={picked}
                order={question.order}
                lettered={chart}
                onChange={(flown, said) => {
                  setPicked(flown);
                  setProblem('');
                  setNote(said);
                }}
              />
            )
          ) : (
            <Halyard label="Hoist" flags={hoistFor(signal.code) ?? []} />
          )}
          {question.skill === 'read' && (
            <CodeField
              value={text}
              readOnly={locked}
              invalid={problem !== ''}
              onChange={(typed) => {
                setText(typed);
                setProblem('');
                setNote('');
              }}
            />
          )}
          {problem && (
            <p id="hoist-problem" className="ct-problem" style={{ margin: 0 }}>
              {problem}
            </p>
          )}
          {question.skill !== 'decode' && !locked && (
            <button type="submit" className="ct-solid">
              {question.skill === 'read' ? 'Check answer' : 'Hoist it'}
            </button>
          )}
        </form>
        {question.skill === 'decode' && (
          <div className="ct-opts-wrap" style={{ marginTop: 16 }}>
            <AnswerOptions
              options={question.meanings}
              correctAnswer={signal.meaning}
              selectedAnswer={meaning}
              reveal={locked}
              isAnswered={locked}
              colorblind={prefs.colorblind}
              onSelect={choose}
            />
          </div>
        )}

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
            {outcome.said && <p style={{ margin: 0, fontSize: 15 }}>{outcome.said}</p>}
            <Told hoist={readHoist(signal.code)} />
            <p className="ct-explanation">
              {signal.code}: {signal.meaning}
            </p>
            {prefs.showCitations && <span className="ct-cite">{cite(signal)}</span>}
            <button className="ct-solid" onClick={next} style={{ marginTop: 4 }}>
              {total !== null && queue.length === 0 ? 'See results' : 'Next question'}
            </button>
          </div>
        )}
      </section>
    </Beside>
  );
}
