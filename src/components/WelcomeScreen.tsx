import React from 'react';
import { GAMES, Game } from '../lib/games';

interface WelcomeScreenProps {
  onOpenGame: (game: Game) => void;
}

// The first screen: what Fathom is, and the games. Mastery has its own page and
// masthead button. The tiles are the array in lib/games.ts.
export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onOpenGame }) => (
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
        <div className="ct-gamegrid">
          {GAMES.map((game) => (
            <button
              key={game.id}
              className="ct-card ct-card-inset ct-game"
              onClick={() => onOpenGame(game)}
            >
              <span className="ct-game-picture">
                <game.picture />
              </span>
              <span className="ct-section-title">{game.title}</span>{' '}
              <span className="ct-game-blurb">{game.description}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  </>
);
