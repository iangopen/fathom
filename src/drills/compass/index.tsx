import React, { useState, useEffect, useCallback, useLayoutEffect, useRef } from 'react';
import { CompassRose } from './CompassRose';
import { ControlPanel } from './ControlPanel';
import { COMPASS_POINTS, RELATIVE_POINTS } from './constants';
import { CompassPoint, DrillProps, GameState, GameMode, GameType } from '../../types';
import { practiceName, timeMs } from '../../lib/gameSettings';
import { useGameSettings } from '../../lib/prefs';
import { bestScoreKey, readBestScore } from '../../lib/storage';
import { useBestScore } from '../../lib/useBestScore';
import { readProgress, recordAnswer } from '../../lib/progress';
import { itemIdForPoint } from '../../lib/syllabus';
import { DEFAULT_PLAN, SessionPlan, planQueue } from '../../lib/session';
import { AnswerLiveRegion, answerAnnouncement } from '../../lib/answerA11y';
import { GameMenu } from '../../components/GameMenu';
import { GAME_BLURBS } from './blurbs';
import { pointLabel } from './CompassRose';

// Standalone Application - No External Services

const EXAM_QUESTION_DURATION_MS = 15000; // 15 seconds per question for Exam

// Draw an index in [0, length) that is not the one just used. Falls back to the
// full range if excluding would leave nothing, so a single-point set still runs.
export function pickIndexExcluding(length: number, exclude: number | null): number {
  if (length <= 1 || exclude === null) return Math.floor(Math.random() * length);
  const roll = Math.floor(Math.random() * (length - 1));
  return roll >= exclude ? roll + 1 : roll;
}

const TITLES: Record<GameType, string> = {
  compass: 'Compass bearings',
  relative: 'Relative bearings',
};

export default function CompassDrill({ focus, start, onExit }: DrillProps) {
  const [gameState, setGameState] = useState<GameState>('idle');
  const [gameMode, setGameMode] = useState<GameMode>('practice');
  // The hub's Navigation cards are 'compass' and 'relative', which are exactly
  // this drill's two game types, so a card opens straight onto its own rose.
  const gameType: GameType = focus === 'relative' ? 'relative' : 'compass';

  // What practice is set to. A run from the category screen is on the whole
  // card, so it asks every point whatever the menu was last set to.
  const remembered = useGameSettings(gameType).settings;
  const settings = start ? { ...remembered, points: '32' } : remembered;
  const runMs = gameMode === 'practice' ? timeMs(settings.time) : null;
  // The exam always turns the rose; in practice it is a setting.
  const turned = gameMode === 'exam' || settings.rose === 'turned';
  // No limit has no clock at all.
  const hasClock = gameMode === 'exam' || runMs !== null;

  // How the run was set up on the category screen, if it was. Practice draws
  // until its time is up (or without end) rather than walking a deck, so the
  // count shapes the exam only; the weak-spot filter narrows the points both
  // modes draw from, and the timer sets the exam's per-question clock.
  const [plan, setPlan] = useState<SessionPlan>(start?.plan ?? DEFAULT_PLAN);
  const [examQuestionMs, setExamQuestionMs] = useState(EXAM_QUESTION_DURATION_MS);
  const [rotation, setRotation] = useState(0);

  // Game Data
  const [targetPoint, setTargetPoint] = useState<CompassPoint | null>(null);
  const [clickedIndex, setClickedIndex] = useState<number | null>(null);

  // Exam Specific State
  const [examDeck, setExamDeck] = useState<number[]>([]);
  const [questionsTotal, setQuestionsTotal] = useState(0);

  // One best per combination of settings: how long, how many points and whether
  // the rose is turned all change what a score is worth. The two combinations
  // that were "practice" and "timed attack" keep those keys.
  const practiceKey = bestScoreKey(
    'compass',
    gameType,
    practiceName([settings.time, settings.points, settings.rose], {
      '60:32:fixed': 'practice',
      '60:32:turned': 'timed',
    })
  );
  const examKey = bestScoreKey('compass', gameType, 'exam');

  const [score, setScore] = useState(0);
  const best = useBestScore(
    gameMode === 'exam' ? examKey : practiceKey,
    score,
    gameState === 'finished'
  );
  const [timeLeft, setTimeLeft] = useState(0);

  // Refs
  const timerRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  // A round is answered (or timed out, clickedIndex -1) and waits for Next.
  // The rose used to move on by itself 0.5-1.5s later, which left no time to
  // hear the result and nowhere for focus to go; it waits now, as colregs does.
  const awaitingNext = clickedIndex !== null;
  const awaitingRef = useRef(false);
  awaitingRef.current = awaitingNext;

  // Bumped on every new round, so "focus the prompt" fires even when a round
  // happens to land on the same point object.
  const [round, setRound] = useState(0);
  const promptRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLHeadingElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);

  // The point asked last round, held in a ref so generateRound can exclude it
  // without taking a dependency that would re-create it every round.
  const lastTargetIndexRef = useRef<number | null>(null);

  // --- Helpers ---

  // Get active points set based on game type
  const getActivePoints = useCallback(() => {
      return gameType === 'compass' ? COMPASS_POINTS : RELATIVE_POINTS;
  }, [gameType]);

  // The points the run in progress may draw from. Held in a ref because
  // startGame settles it before its own state updates have landed, and
  // generateRound has to read the same set startGame chose.
  const runPointsRef = useRef<CompassPoint[]>(COMPASS_POINTS);

  // The points a run draws from. The exam has all 32; practice has as many as
  // were chosen, evenly spaced from the first (4 is the cardinals, or ahead,
  // astern and the beams). With "focus on weak spots" it is the points the
  // ledger says are missed more often than not, widened from the rest of the
  // rose when too few qualify.
  const pointsFor = (mode: GameMode, runPlan: SessionPlan) => {
    const all: CompassPoint[] = getActivePoints();
    if (!runPlan.weakSpotsOnly) {
      return mode === 'exam' ? all : all.filter((pt) => pt.index % (32 / Number(settings.points)) === 0);
    }
    const queued = planQueue(
      all,
      (pt) => itemIdForPoint(gameType, pt.abbr),
      { ...runPlan, count: null },
      readProgress()
    );
    return queued.length > 0 ? queued : all;
  };

  // Indices into `points`, cut to the plan's count, played front-first (index
  // 0 is asked first - the convention in ../../lib/session). Unplanned this is
  // the same full 32-index shuffle the exam always used. A weak-spots run is
  // NOT reshuffled: `points` is already planQueue's order, weakest first and
  // then the top-up, and that order is the point of the run.
  const buildDeck = useCallback((points: CompassPoint[], runPlan: SessionPlan) => {
    const deck = [...points.keys()];
    if (runPlan.weakSpotsOnly) return runPlan.count === null ? deck : deck.slice(0, runPlan.count);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return runPlan.count === null ? deck : deck.slice(0, runPlan.count);
  }, []);

  // --- Game Logic ---

  const endGame = useCallback(() => {
    setGameState('finished');
    setRotation(0);
    if (timerRef.current) cancelAnimationFrame(timerRef.current);
  }, []);

  const resetToMenu = () => {
    // Launched from a category screen, that screen is the way back - it is
    // where the exercise was set up.
    if (timerRef.current) cancelAnimationFrame(timerRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (onExit) {
      onExit();
      return;
    }
    setGameState('idle');
    setClickedIndex(null);
    setTargetPoint(null);
    setRotation(0);
    if (timerRef.current) cancelAnimationFrame(timerRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  };

  const generateRound = useCallback(() => {
    setClickedIndex(null);
    setRound(r => r + 1);
    const activePoints = runPointsRef.current;

    // 1. Determine Target
    let nextTargetIndex = 0;

    if (gameMode === 'exam') {
        if (examDeck.length === 0) {
            endGame();
            return;
        }
        const [front, ...nextDeck] = examDeck;
        nextTargetIndex = front;
        setExamDeck(nextDeck);

        // Reset timer for the new question
        setTimeLeft(examQuestionMs);
    } else {
        // Practice: random with replacement, minus the point just asked,
        // which could otherwise be drawn twice in a row.
        nextTargetIndex = pickIndexExcluding(activePoints.length, lastTargetIndexRef.current);
    }

    lastTargetIndexRef.current = nextTargetIndex;
    setTargetPoint(activePoints[nextTargetIndex]);

    // 2. Determine Rotation
    setRotation(turned ? Math.floor(Math.random() * 360) : 0);

  }, [gameMode, examDeck, endGame, examQuestionMs, turned]);

  const startGame = (mode: GameMode, runPlan: SessionPlan = plan) => {
    setGameMode(mode);
    setPlan(runPlan);
    setScore(0);
    setRound(r => r + 1);
    handledTimeoutRef.current = false;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    const activePoints = pointsFor(mode, runPlan);
    runPointsRef.current = activePoints;

    // The plan's timer is the exam's per-question clock. Practice has one clock
    // for the whole run, or none, so it takes nothing from the plan.
    const perQuestion = runPlan.perQuestionMs ?? EXAM_QUESTION_DURATION_MS;
    setExamQuestionMs(perQuestion);

    if (mode === 'exam') {
        const deck = buildDeck(activePoints, runPlan);
        setExamDeck(deck);
        setQuestionsTotal(deck.length);
        setTimeLeft(perQuestion);

        // Manual first round init
        const [firstIdx, ...firstDeck] = deck;
        setExamDeck(firstDeck);
        setTargetPoint(activePoints[firstIdx]);
        setClickedIndex(null);
        // Apply rotation for exam mode (Compass OR Relative)
        setRotation(Math.floor(Math.random() * 360));
        setGameState('playing');
    } else {
        setTimeLeft(timeMs(settings.time) ?? 0);
        setGameState('playing');
        setClickedIndex(null);
        // A fresh run has no previous point to exclude.
        const targetIdx = pickIndexExcluding(activePoints.length, null);
        lastTargetIndexRef.current = targetIdx;
        setTargetPoint(activePoints[targetIdx]);
        setRotation(settings.rose === 'turned' ? Math.floor(Math.random() * 360) : 0);
    }
  };

  // Launched from a category screen: go straight into the run it configured.
  // A layout effect rather than a plain one, so the drill's own menu never
  // paints for a frame first.
  const plannedStartRef = useRef(false);
  useLayoutEffect(() => {
    if (!start || plannedStartRef.current) return;
    plannedStartRef.current = true;
    startGame(start.mode, start.plan);
  // startGame is re-created every render; the ref is what makes this run once.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  // --- Timer ---
  useEffect(() => {
    if (gameState === 'playing' && hasClock) {
      let lastTime = performance.now();

      const loop = (time: number) => {
        const delta = time - lastTime;
        lastTime = time;

        setTimeLeft(prev => {
            // The exam's clock is per question: once the question is
            // answered it has nothing left to time, and must not run out
            // over an answer that was already given. A practice run keeps
            // its one clock going.
            if (gameMode === 'exam' && awaitingRef.current) return prev;
            const newTime = prev - delta;

            if (newTime <= 0) {
                if (gameMode === 'exam') {
                    // Timeout handled by separate effect
                    return 0;
                } else {
                    endGame();
                    return 0;
                }
            }
            return newTime;
        });

        if (gameState === 'playing') {
            timerRef.current = requestAnimationFrame(loop);
        }
      };

      timerRef.current = requestAnimationFrame(loop);
    }
    return () => {
        if (timerRef.current) cancelAnimationFrame(timerRef.current);
    };
  }, [gameState, endGame, gameMode, hasClock]);

  // Handle Exam Timeout Effect
  const handledTimeoutRef = useRef(false);

  useEffect(() => {
    if (gameState === 'playing' && gameMode === 'exam' && timeLeft <= 0 && clickedIndex === null && !handledTimeoutRef.current) {
        handledTimeoutRef.current = true;
        // Reveals the point, and the round waits for Next like an answer does.
        setClickedIndex(-1);
    }
  }, [timeLeft, gameState, gameMode, clickedIndex]);

  // --- The one way forward ---
  const handleNext = () => {
    handledTimeoutRef.current = false;
    generateRound();
  };


  // --- Interaction ---
  const handlePointClick = (index: number) => {
    if (gameState !== 'playing' || clickedIndex !== null) return;
    if (gameMode === 'exam' && timeLeft <= 0) return;

    setClickedIndex(index);

    const isCorrect = index === targetPoint?.index;

    if (isCorrect) {
        setScore(prev => prev + 1);
    }

    // Recorded against the syllabus card this rose belongs to, which is what
    // fills its mastery bar on the hub. Storage is best-effort, so a failure
    // here cannot interrupt the run.
    recordAnswer(
      gameType,
      isCorrect,
      targetPoint ? itemIdForPoint(gameType, targetPoint.abbr) : null
    );
    // Nothing is scheduled: the round waits on the Next button.
  };

  // --- Announcing the result, and where focus goes (src/lib/answerA11y.tsx) ---
  // The rose always draws the whole set, even when a run draws its targets
  // from fewer.
  const activeTotal = getActivePoints().length;
  const announcement =
    gameState === 'playing' && awaitingNext && targetPoint
      ? answerAnnouncement({
          correct: clickedIndex === targetPoint.index,
          timedOut: clickedIndex === -1,
          answer: pointLabel(targetPoint.index, activeTotal).toLowerCase(),
        })
      : '';

  useEffect(() => {
    if (gameState === 'playing' && awaitingNext) feedbackRef.current?.focus();
  }, [gameState, awaitingNext]);

  useEffect(() => {
    if (gameState === 'playing') promptRef.current?.focus();
  }, [gameState, round]);

  useEffect(() => {
    if (gameState === 'finished') resultRef.current?.focus();
  }, [gameState]);

  // Cleanup
  useEffect(() => {
      return () => {
          if (timeoutRef.current) clearTimeout(timeoutRef.current);
      };
  }, []);

  // ── RENDER ──
  //
  // The rose keeps its own dark ground in both themes - it is drawn in white,
  // grey and signal colours and would disappear on the white Day cards - so it sits
  // in the shared .ct-instrument panel, the same treatment the colregs
  // diagrams get.

  if (gameState === 'idle') {
    const practiceBest = readBestScore(practiceKey);
    const examBest = readBestScore(examKey);
    return (
      <GameMenu
        game={gameType}
        section="Navigation"
        title={TITLES[gameType]}
        blurb={GAME_BLURBS[gameType]}
        practiceBest={practiceBest > 0 ? String(practiceBest) : null}
        examRules={`All 32 points, ${EXAM_QUESTION_DURATION_MS / 1000} seconds each, on a turned rose.`}
        examBest={examBest > 0 ? `${examBest} of 32` : null}
        onPractice={() => startGame('practice')}
        onExam={() => startGame('exam')}
      />
    );
  }

  const panel = {
    title: TITLES[gameType],
    targetPoint,
    score,
    best,
    secondsLeft: hasClock ? Math.ceil(timeLeft / 1000) : null,
    gameMode,
    onStart: startGame,
    onQuit: resetToMenu,
    onFinish: endGame,
  };

  if (gameState === 'finished') {
    return <ControlPanel {...panel} gameState="finished" examTotal={questionsTotal} resultRef={resultRef} />;
  }

  return (
    <section style={{ padding: '24px 0 0' }}>
      {/* Mounted, empty, with the rose; only its text changes. */}
      <AnswerLiveRegion message={announcement} />
      {/* The panel comes FIRST in the document and the rose is drawn first
          by CSS order (.ct-rosebody > .ct-instrument). Prompt, then the 32
          points, is the order a keyboard and a screen reader need: the
          question before the choices, and Tab from the prompt landing on the
          rose instead of running off the end of the page. */}
      <div className="ct-rosebody">
        <ControlPanel
          {...panel}
          gameState="playing"
          examProgress={
            gameMode === 'exam'
              ? { current: questionsTotal - examDeck.length, total: questionsTotal }
              : undefined
          }
          answer={
            awaitingNext && targetPoint
              ? { correct: clickedIndex === targetPoint.index, timedOut: clickedIndex === -1 }
              : null
          }
          nextLabel={gameMode === 'exam' && examDeck.length === 0 ? 'See results' : 'Next point'}
          onNext={handleNext}
          promptRef={promptRef}
          feedbackRef={feedbackRef}
        />

        <div className="ct-instrument">
          <div className="ct-instrument-label">
            {gameType === 'compass' ? 'Rose' : 'Own ship'}
          </div>
          <CompassRose
            targetPoint={targetPoint}
            gameState={gameState}
            onPointClick={handlePointClick}
            clickedIndex={clickedIndex}
            rotation={rotation}
            turned={turned}
            gameType={gameType}
          />
        </div>
      </div>
    </section>
  );
}
