import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { GameMode, GameState } from '../../types';
import { Describe } from '../../components/Describe';
import { GameMenu } from '../../components/GameMenu';
import { AnswerLiveRegion, answerAnnouncement } from '../../lib/answerA11y';
import { practiceName } from '../../lib/gameSettings';
import { useGameSettings, usePrefs } from '../../lib/prefs';
import { readProgress, recordAnswer } from '../../lib/progress';
import { DEFAULT_PLAN, SessionPlan, planQueue } from '../../lib/session';
import { bestScoreKey, readBestScore } from '../../lib/storage';
import { PASS_MARK } from '../../lib/syllabus';
import { useBestScore } from '../../lib/useBestScore';
import { useReducedMotion } from '../../lib/useReducedMotion';
import { AnswerFeedback, AnswerOptions } from '../colregs/components/ScenarioCard';
import { Plan } from './Plan';
import { Scene } from './Scene';
import {
  FLASHING_NOTE,
  LIGHTS_BLURB,
  LIGHTS_PROMPT,
  LIGHTS_TITLE,
  LightsQuestion,
  VESSELS,
  VesselId,
  askAbout,
  describeView,
  itemId,
  vesselById,
  viewFrom,
} from './table';

// Night lights: a vessel's lights across dark water, and the question is always
// what she is. Everything it asks and says is read from ./table.

const EXAM_MS = 15000;

// The ledger's category. It is on no syllabus card: the Navigation lights card
// counts the bank's own questions, and these are not among them.
const TALLY = 'night-lights';

function vesselQueue(plan: SessionPlan): VesselId[] {
  return planQueue(VESSELS, (v) => itemId(v.id), plan, readProgress()).map((v) => v.id);
}

export default function LightsDrill() {
  const { prefs } = usePrefs();
  const { settings } = useGameSettings('night-lights');
  const still = useReducedMotion();

  const [gameState, setGameState] = useState<GameState>('idle');
  const [mode, setMode] = useState<GameMode>('practice');
  const [question, setQuestion] = useState<LightsQuestion | null>(null);
  // Bumped per question, so focus and the clock restart on the same vessel too.
  const [asked, setAsked] = useState(0);
  // The vessels after this one.
  const [queue, setQueue] = useState<VesselId[]>([]);
  // How many questions the run has, or null for one that goes on.
  const [total, setTotal] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [missed, setMissed] = useState<{ vessel: VesselId; said: string | null }[]>([]);
  const [questionMs, setQuestionMs] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);

  const keyFor = (m: GameMode) =>
    m === 'exam'
      ? bestScoreKey('night-lights', 'exam')
      : bestScoreKey('night-lights', practiceName([settings.questions, settings.clock, settings.weak], {}));
  const best = useBestScore(keyFor(mode), score, gameState === 'finished');

  const promptRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const descriptionId = useId();

  const endless = total === null;
  const locked = picked !== null || timedOut;
  // The exam keeps its verdict for the end.
  const reveal = locked && mode === 'practice';

  // Practice is the settings; the exam is every vessel once and reads none.
  const practicePlan = (): SessionPlan => ({
    count: settings.questions === 'endless' ? VESSELS.length : Number(settings.questions),
    perQuestionMs: settings.clock === 'none' ? null : Number(settings.clock) * 1000,
    weakSpotsOnly: settings.weak === 'on',
  });

  const put = (vessels: VesselId[], ms: number | null) => {
    // Front-first: index 0 is asked first (../../lib/session).
    setQuestion(askAbout(vessels[0]));
    setQueue(vessels.slice(1));
    setAsked((n) => n + 1);
    setPicked(null);
    setTimedOut(false);
    if (ms !== null) setTimeLeft(ms);
  };

  const startRun = (nextMode: GameMode) => {
    const plan = nextMode === 'exam' ? DEFAULT_PLAN : practicePlan();
    const ms = nextMode === 'exam' ? EXAM_MS : plan.perQuestionMs;
    const vessels = vesselQueue(plan);
    setMode(nextMode);
    setTotal(nextMode === 'practice' && settings.questions === 'endless' ? null : vessels.length);
    setQuestionMs(ms);
    setScore(0);
    setAnswered(0);
    setMissed([]);
    setGameState('playing');
    put(vessels, ms);
  };

  const settle = useCallback(
    (said: string | null) => {
      if (!question) return;
      const correct = said === vesselById(question.vessel).name;
      setPicked(said);
      setTimedOut(said === null);
      setAnswered((n) => n + 1);
      if (correct) setScore((n) => n + 1);
      else setMissed((all) => [...all, { vessel: question.vessel, said }]);
      // Running out of time is not an answer, so it is not recorded.
      if (said !== null) recordAnswer(TALLY, correct, itemId(question.vessel));
      if (said !== null && !correct && prefs.haptics && typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate(60);
        } catch {
          // Refused outright on some platforms.
        }
      }
    },
    [question, prefs.haptics]
  );

  const next = () => {
    if (queue.length > 0) {
      put(queue, questionMs);
      return;
    }
    if (!endless) {
      setGameState('finished');
      return;
    }
    // Endless: all of them again, never the same vessel twice running.
    const again = vesselQueue(practicePlan());
    put(again[0] === question?.vessel ? [...again.slice(1), again[0]] : again, questionMs);
  };

  // ── The clock ── stops once the question is answered.
  const running = gameState === 'playing' && questionMs !== null && !locked;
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
    if (running && timeLeft <= 0) settle(null);
  }, [running, timeLeft, settle]);

  // ── Focus (src/lib/answerA11y.tsx) ──
  useLayoutEffect(() => {
    if (gameState === 'playing' && locked) (feedbackRef.current ?? nextRef.current)?.focus();
  }, [gameState, locked]);
  useEffect(() => {
    if (gameState === 'playing') promptRef.current?.focus();
  }, [gameState, asked]);
  useEffect(() => {
    if (gameState === 'finished') resultRef.current?.focus();
  }, [gameState]);

  // ── The menu ──
  if (gameState === 'idle') {
    const shown = (m: GameMode, outOf: string) => {
      const n = readBestScore(keyFor(m));
      return n === 0 ? null : outOf === 'endless' ? `${n}` : `${n} of ${outOf}`;
    };
    return (
      <GameMenu
        game="night-lights"
        section="Rules of the road"
        title={LIGHTS_TITLE}
        blurb={LIGHTS_BLURB}
        practiceBest={shown('practice', settings.questions)}
        examRules={`All ${VESSELS.length} vessels once, 15 seconds each.`}
        examBest={shown('exam', `${VESSELS.length}`)}
        onPractice={() => startRun('practice')}
        onExam={() => startRun('exam')}
      />
    );
  }

  // ── The result ──
  if (gameState === 'finished') {
    const outOf = total ?? answered;
    const pass = outOf > 0 && score / outOf >= PASS_MARK;
    return (
      <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
        <p className="ct-label" style={{ margin: 0 }}>
          {mode === 'exam' ? 'Exam result' : 'Practice result'} · {LIGHTS_TITLE}
        </p>
        <h1 ref={resultRef} tabIndex={-1} className={`ct-verdict ${pass ? 'is-pass' : 'is-short'}`}>
          {pass ? 'Pass' : 'Not yet'}
        </h1>
        <dl className="ct-quizfigures">
          {[
            ['Score', `${score}/${outOf}`],
            ['Pass mark', `${Math.round(PASS_MARK * 100)}%`],
            ['Best', `${best}`],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="ct-label">{label}</dt>
              <dd className="ct-quizfigure">{value}</dd>
            </div>
          ))}
        </dl>
        {/* The exam said nothing as it went, so it says it here. */}
        {mode === 'exam' && missed.length > 0 && (
          <>
            <h2 className="ct-section-title" style={{ margin: '26px 0 0' }}>
              To go over: {missed.length}
            </h2>
            <ul className="ct-lightsmissed">
              {missed.map(({ vessel, said }) => (
                <li key={vessel}>
                  <strong>{vesselById(vessel).name}</strong>
                  <span className="ct-label">{said ? `You said: ${said}` : 'You ran out of time'}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="ct-gamestart" style={{ marginTop: 24 }}>
          <button className="ct-solid" onClick={() => startRun(mode)}>
            Drill it again
          </button>
          <button className="ct-ghost" onClick={() => setGameState('idle')}>
            Back to the menu
          </button>
        </div>
      </section>
    );
  }
  if (!question) return null;

  // ── A question ──
  const vessel = vesselById(question.vessel);
  const seconds = Math.ceil(timeLeft / 1000);
  const at = total === null ? 0 : total - queue.length;
  const flashing = viewFrom(vessel, question.bearing).seen.some((s) => s.light.flashing);
  const message = locked
    ? answerAnnouncement({
        correct: picked === vessel.name,
        timedOut,
        answer: vessel.name,
        withheld: mode === 'exam',
      })
    : '';

  return (
    <section className="ct-panel" style={{ marginTop: 24 }}>
      <h1 className="sr-only">{LIGHTS_TITLE}</h1>
      <AnswerLiveRegion message={message} />
      <div className="ct-semtop ct-label">
        {/* Finish keeps an endless run's score; Abandon leaves any other
            without one. */}
        <button
          className="ct-link ct-link-danger"
          onClick={() => setGameState(endless ? 'finished' : 'idle')}
        >
          <ArrowLeft size={12} strokeWidth={2} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 5 }} />
          {endless ? 'Finish' : 'Abandon'}
        </button>
        <span>{mode === 'exam' ? 'Exam · timed' : questionMs === null ? 'Practice · untimed' : `Practice · ${questionMs / 1000}s each`}</span>
        <span className="ct-counter" style={{ color: questionMs !== null && seconds <= 5 ? 'var(--ct-port)' : 'var(--ct-muted)' }}>
          {questionMs === null ? `${answered} answered` : `${seconds}s`}
        </span>
      </div>
      {total !== null && (
        <div className="ct-lightspips" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={i < at - 1 ? 'is-done' : i === at - 1 ? 'is-here' : undefined} />
          ))}
        </div>
      )}
      <p className="ct-counter ct-label" style={{ margin: '18px 0 0' }}>
        {total === null ? `Score ${score}` : `Q ${at} / ${total}`}
      </p>
      <h2 ref={promptRef} tabIndex={-1} className="ct-title" style={{ marginTop: 8 }}>
        {LIGHTS_PROMPT}
        {flashing && still && ` ${FLASHING_NOTE}`}
      </h2>

      <div className="ct-lights">
        <div className="ct-instrument" key={asked}>
          <Scene
            vessel={vessel}
            bearing={question.bearing}
            revealed={reveal}
            a11y={{ name: reveal ? 'Lights at night, with the vessel drawn in' : 'Lights at night', describedBy: descriptionId }}
          />
          <Describe id={descriptionId} text={describeView(vessel, question.bearing)} />
        </div>
        <div className="ct-opts-wrap">
          <AnswerOptions
            options={question.options}
            correctAnswer={vessel.name}
            selectedAnswer={picked}
            reveal={reveal}
            isAnswered={locked}
            colorblind={prefs.colorblind}
            onSelect={settle}
          />
        </div>
        {locked && (
          <div className="ct-lightsafter">
            {reveal && (
              <AnswerFeedback
                isCorrect={picked === vessel.name}
                ranOut={timedOut}
                explanation={vessel.explanation}
                cite={prefs.showCitations ? vessel.explanation.split(':')[0] : ''}
                feedbackRef={feedbackRef}
              >
                <Plan vessel={vessel} bearing={question.bearing} />
              </AnswerFeedback>
            )}
            <button ref={nextRef} className="ct-solid ct-fade" onClick={next}>
              {!endless && queue.length === 0 ? 'See results' : 'Next question'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
