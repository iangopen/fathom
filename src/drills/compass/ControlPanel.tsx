import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { GAME_BLURBS } from './blurbs';
import { GameState, GameStats, CompassPoint, GameMode, GameType } from '../../types';

// The compass drill's screens, in the chart-table idiom. The rose itself is
// unchanged and is drawn by ../CompassRose; this is the paper around it - the
// menu, the target readout that goes beside the rose, and the result.
//
// Every button here calls the same onStart(mode, type) the drill has always
// exposed, so the runs it can start are exactly the runs it could start
// before. The old menu nested Timed and Exam under a "Challenge" step; they
// are offered directly now, which is one fewer tap for the same three runs.

interface ControlPanelProps {
  gameState: GameState;
  targetPoint: CompassPoint | null;
  stats: GameStats;
  timeLeft: number;
  gameMode: GameMode;
  gameType: GameType;
  onStart: (mode: GameMode, type: GameType) => void;
  onQuit: () => void;
  examProgress?: { current: number; total: number };
  // How many bearings the exam just asked. A planned run can be shorter than
  // the full rose, so the result cannot say "out of 32" and be right.
  examTotal?: number;
  // The round on the rose is answered (or its clock ran out) and waits for
  // Next. Null while the reader is still looking.
  answer?: { correct: boolean; timedOut: boolean } | null;
  nextLabel?: string;
  onNext?: () => void;
  // Focus targets for the answer contract in src/lib/answerA11y.tsx.
  promptRef?: React.Ref<HTMLHeadingElement>;
  feedbackRef?: React.Ref<HTMLHeadingElement>;
  resultRef?: React.Ref<HTMLHeadingElement>;
}

// The label voice (design/tokens.json "label"): status lines and kickers.
const metaRow: React.CSSProperties = {
  fontFamily: 'var(--ct-font-sans)',
  fontWeight: 500,
  fontSize: 13,
  lineHeight: 1.4,
  color: 'var(--ct-muted)',
};

const TYPE_COPY: Record<GameType, { title: string; blurb: string; practice: string }> = {
  compass: {
    title: 'Compass bearings',
    blurb: GAME_BLURBS.compass,
    practice: 'North stays up.',
  },
  relative: {
    title: 'Relative bearings',
    blurb: GAME_BLURBS.relative,
    practice: 'Port red, starboard green.',
  },
};

export const ControlPanel: React.FC<ControlPanelProps> = ({
  gameState,
  targetPoint,
  stats,
  timeLeft,
  gameMode,
  gameType,
  onStart,
  onQuit,
  examProgress,
  examTotal,
  answer,
  nextLabel = 'Next point',
  onNext,
  promptRef,
  feedbackRef,
  resultRef,
}) => {
  const seconds = Math.ceil(timeLeft / 1000);
  const warning = seconds <= 5;
  const copy = TYPE_COPY[gameType];

  if (gameState === 'idle') {
    return (
      <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
        <div style={metaRow}>Navigation</div>
        <h1 className="ct-title" style={{ marginTop: 8 }}>{copy.title}</h1>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, marginTop: 8, ...metaRow }}>
          <span>32 points</span>
          {stats.bestScore > 0 && <span>Best {stats.bestScore}</span>}
        </div>

        <p
          style={{
            maxWidth: '56ch',
            margin: '16px 0 0',
            fontSize: 16,
            lineHeight: 1.55,
            color: 'var(--ct-ink)',
          }}
        >
          {copy.blurb}
        </p>

        <div className="ct-rule" style={{ margin: '26px 0 22px' }} />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <button className="ct-solid" onClick={() => onStart('practice', gameType)}>
            Practice · 60s
          </button>
          <button className="ct-ghost" onClick={() => onStart('timed', gameType)}>
            Timed attack · 60s
          </button>
          <button className="ct-ghost" onClick={() => onStart('exam', gameType)}>
            Exam · 32 · 15s each
          </button>
        </div>

        <p
          style={{
            maxWidth: '56ch',
            marginTop: 22,
            fontSize: 15,
            lineHeight: 1.55,
            color: 'var(--ct-muted)',
          }}
        >
          {copy.practice} Timed attack and the exam spin the rose to a random heading, so the
          point has to be found rather than remembered by position.
        </p>
      </section>
    );
  }

  if (gameState === 'playing') {
    return (
      <div className="ct-panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* The screen's h1 (audit F-04). Focus still goes to the h2 prompt. */}
        <h1 className="sr-only">{copy.title}</h1>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            ...metaRow,
          }}
        >
          <button className="ct-link ct-link-danger" onClick={onQuit}>
            <ArrowLeft size={12} strokeWidth={2} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 5 }} />Abandon
          </button>
          <span className="ct-counter" style={{ color: warning ? 'var(--ct-port)' : 'var(--ct-muted)' }}>
            {seconds}s
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 26, ...metaRow }}>
          <span>
            Score{' '}
            <strong className="ct-counter ct-figure" style={{ fontSize: 15 }}>{stats.score}</strong>
          </span>
          {examProgress ? (
            <span>
              Q{' '}
              <strong className="ct-counter ct-figure" style={{ fontSize: 15 }}>
                {examProgress.current}/{examProgress.total}
              </strong>
            </span>
          ) : (
            <span>
              Best{' '}
              <strong className="ct-counter ct-figure" style={{ fontSize: 15 }}>{stats.bestScore}</strong>
            </span>
          )}
        </div>

        <div className="ct-rule" />

        {targetPoint && (
          // The prompt, and where focus goes when a round starts. Spans set
          // to block rather than divs, which a heading may not contain; the
          // preflight resets the heading's own size and weight to inherit.
          <h2 ref={promptRef} tabIndex={-1} style={{ margin: 0 }}>
            <span style={{ ...metaRow, display: 'block' }}>{gameMode === 'exam' ? 'Target' : 'Find'}</span>
            <span
              style={{
                display: 'block',
                fontFamily: 'var(--ct-font-title)',
                fontWeight: 600,
                fontSize: 54,
                lineHeight: 1,
                letterSpacing: '0.02em',
                textTransform: 'uppercase',
                color: 'var(--ct-heading)',
                marginTop: 8,
              }}
            >
              {targetPoint.abbr}
            </span>
            <span
              style={{
                display: 'block',
                marginTop: 8,
                fontSize: 16,
                lineHeight: 1.5,
                color: 'var(--ct-ink)',
                maxWidth: '30ch',
              }}
            >
              {targetPoint.full}
            </span>
          </h2>
        )}

        {answer && (
          <div className={`ct-fade ct-feedbackbox ${answer.correct ? 'is-correct' : 'is-wrong'}`}>
            {/* Focus lands here after an answer. As in the colregs drill, the
                verdict is aria-hidden because the live region says it, with
                the point that was wanted; to assistive tech this is just the
                feedback heading, and Next is the next Tab. */}
            <h3
              ref={feedbackRef}
              tabIndex={-1}
              className="ct-feedback"
            >
              <span aria-hidden="true">
                {answer.correct ? 'Correct' : answer.timedOut ? 'Time expired' : 'Incorrect'}
              </span>
              <span className="sr-only">Feedback</span>
            </h3>
            <button className="ct-solid" onClick={onNext}>
              {nextLabel}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
      <div style={metaRow}>
        {gameMode === 'exam' ? 'Exam result' : 'Session ended'} · {copy.title}
      </div>

      <h1
        ref={resultRef}
        tabIndex={-1}
        className="ct-counter ct-figure"
        style={{
          margin: '10px 0 0',
          fontSize: 66,
          lineHeight: 0.9,
        }}
      >
        {stats.score}
      </h1>

      <div
        style={{ display: 'flex', flexWrap: 'wrap', gap: 30, marginTop: 18, ...metaRow }}
      >
        <span>
          {gameMode === 'exam' ? `Correct out of ${examTotal ?? 32}` : 'Points found'}
        </span>
        {stats.bestScore > 0 && (
          <span>
            Best <strong className="ct-counter ct-figure" style={{ fontSize: 15 }}>{stats.bestScore}</strong>
          </span>
        )}
      </div>

      <div className="ct-rule" style={{ margin: '26px 0 22px' }} />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        <button className="ct-solid" onClick={() => onStart(gameMode, gameType)}>
          Run it again
        </button>
        <button className="ct-ghost" onClick={onQuit}>
          Back to the rose
        </button>
      </div>
    </section>
  );
};
