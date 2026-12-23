import React from 'react';
import { FRONT_PAGE, Tile } from '../lib/games';

interface WelcomeScreenProps {
  onOpenTile: (tile: Tile) => void;
}

// The first screen: what Fathom is, and the drills. Mastery has its own page
// and masthead button. The tiles and their headings come from lib/games.ts.
export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onOpenTile }) => (
  <>
    <section className="ct-panel" style={{ marginTop: 28 }}>
      <h1 className="ct-title">Welcome to Fathom</h1>
      <p className="ct-measure ct-body" style={{ margin: '12px 0 0', fontSize: 17, lineHeight: 1.6 }}>
        Fathom is seamanship practice for Sea Scouts: pick a drill below, or open Mastery to
        work through the syllabus.
      </p>
    </section>

    <section className="ct-panel" style={{ marginTop: 14 }}>
      <h2 className="ct-section-title" style={{ fontSize: 22 }}>
        Drills
      </h2>
      <div className="ct-tilegrid-host">
        {FRONT_PAGE.map(({ name, tiles }) => (
          <React.Fragment key={name}>
            <h3 className="ct-gamegroup">{name}</h3>
            <div className="ct-gamegrid">
              {tiles.map((tile) => (
                <button
                  key={tile.id}
                  className="ct-card ct-card-inset ct-game"
                  onClick={() => onOpenTile(tile)}
                >
                  <span className="ct-game-picture" aria-hidden="true">
                    <tile.picture />
                  </span>
                  <span className="ct-game-text">
                    <span className="ct-section-title">{tile.title}</span>{' '}
                    <span className="ct-game-blurb">{tile.description}</span>
                  </span>
                </button>
              ))}
            </div>
          </React.Fragment>
        ))}
      </div>
    </section>
  </>
);
