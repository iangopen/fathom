import React from 'react';
import { ChevronRight } from 'lucide-react';
import { GAMES, Game } from '../lib/games';
import { competitionById } from '../lib/competitions';
import { usePrefs } from '../lib/prefs';
import { Progress } from '../lib/progress';
import { masteryTotals } from '../lib/syllabus';
import { tileGridClass } from './ChartFrame';

interface WelcomeScreenProps {
  progress: Progress;
  onOpenGame: (game: Game) => void;
  onGoMastery: () => void;
}

// The first screen: what Fathom is, the games, and the way to Mastery, where
// the syllabus and its progress live. The tiles are the array in lib/games.ts.
export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  progress,
  onOpenGame,
  onGoMastery,
}) => {
  const choice = usePrefs().prefs.competition;
  const competition = competitionById(choice);

  return (
    <>
      <section className="ct-panel" style={{ marginTop: 28 }}>
        <h1 className="ct-title">Welcome to Fathom</h1>
        <p className="ct-measure ct-body" style={{ margin: '12px 0 0', fontSize: 17, lineHeight: 1.6 }}>
          Fathom is seamanship practice for Sea Scouts. Pick a game below, or open Mastery to
          work through the syllabus.
        </p>
      </section>

      <section className="ct-panel" style={{ marginTop: 14 }}>
        <h2 className="ct-section-title" style={{ fontSize: 22 }}>
          Games
        </h2>
        <div className="ct-tilegrid-host" style={{ marginTop: 16 }}>
          <div className={tileGridClass(GAMES.length)}>
            {GAMES.map((game) => (
              <button
                key={game.id}
                className="ct-card ct-card-inset"
                onClick={() => onOpenGame(game)}
              >
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <span className="ct-section-title">{game.title}</span>
                  <ChevronRight
                    size={18}
                    strokeWidth={2}
                    aria-hidden="true"
                    style={{ flex: 'none', color: 'var(--ct-brass)' }}
                  />
                </span>
                {/* A card pins its last child (normally the bar) to the bottom;
                    a description belongs under its title. */}
                <span style={{ marginTop: 0, fontSize: 15, lineHeight: 1.45, color: 'var(--ct-ink)' }}>
                  {game.description}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section
        className="ct-panel"
        style={{
          marginTop: 14,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <div>
          <h2 className="ct-section-title">Mastery</h2>
          <div className="ct-label" style={{ marginTop: 6 }}>
            {competition ? `Overall for ${competition.name}` : 'Overall'}{' '}
            <strong className="ct-counter ct-figure">{masteryTotals(progress, choice).pct}%</strong>
          </div>
        </div>
        <button className="ct-ghost" onClick={onGoMastery}>
          Open Mastery
        </button>
      </section>
    </>
  );
};
