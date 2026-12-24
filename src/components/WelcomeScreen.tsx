import React from 'react';
import { MASTERY_SHOWN } from '../lib/features';
import { FRONT_PAGE, Tile } from '../lib/games';
import { usePrefs } from '../lib/prefs';
import { OWN_QUIZ, QUESTION_CHOICES, QUIZZES, paperLength, toPass } from '../lib/quizzes';
import { tileGridClass } from './ChartFrame';
import { CompetitionSwitch } from './CompetitionSwitch';

interface WelcomeScreenProps {
  onOpenTile: (tile: Tile) => void;
  onOpenQuiz: (quizId: string) => void;
}

// The first screen: what Fathom is, the drills, and the quizzes. The drill
// tiles and their headings come from lib/games.ts, the quizzes from
// lib/quizzes.ts. Only the quizzes depend on the competition, so its switch is
// in their panel.
export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onOpenTile, onOpenQuiz }) => {
  const { competition } = usePrefs().prefs;
  const quizzes = [
    ...QUIZZES.map((quiz) => {
      const total = paperLength(quiz.topics, quiz.questions, competition);
      return {
        ...quiz,
        figures: `${total} questions · ${quiz.minutes} minutes · ${toPass(quiz.id, competition, total)} to pass`,
      };
    }),
    {
      ...OWN_QUIZ,
      figures: `${QUESTION_CHOICES[0]} to ${QUESTION_CHOICES[QUESTION_CHOICES.length - 1]} questions, timed or not`,
    },
  ];

  return (
    <>
      <section className="ct-panel" style={{ marginTop: 28 }}>
        <h1 className="ct-title">Welcome to Fathom</h1>
        <p className="ct-measure ct-body" style={{ margin: '12px 0 0', fontSize: 17, lineHeight: 1.6 }}>
          Fathom is seamanship practice for Sea Scouts. A drill works on one thing at a time. A quiz mixes
          topics and works like the written test.
          {MASTERY_SHOWN && ' Mastery has the whole syllabus, topic by topic.'}
        </p>
        {/* Real links to the headings below: the browser scrolls there and,
            since a heading can hold focus, moves focus too. */}
        <p className="ct-jumps">
          <a className="ct-inline-link" href="#drills">
            Drills
          </a>
          <a className="ct-inline-link" href="#quizzes">
            Quizzes
          </a>
        </p>
      </section>

      <section className="ct-panel" style={{ marginTop: 14 }}>
        <h2 id="drills" tabIndex={-1} className="ct-section-title" style={{ fontSize: 22 }}>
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

      <section className="ct-panel" style={{ marginTop: 14 }}>
        <h2 id="quizzes" tabIndex={-1} className="ct-section-title" style={{ fontSize: 22 }}>
          Quizzes
        </h2>
        <div style={{ margin: '14px 0 18px' }}>
          <CompetitionSwitch />
          <p className="ct-pickhint">This decides what a quiz asks. The drills stay the same.</p>
        </div>
        <div className="ct-tilegrid-host">
          <div className={tileGridClass(quizzes.length)}>
            {quizzes.map(({ id, title, blurb, figures }) => (
              <button key={id} className="ct-card ct-card-inset ct-quiz" onClick={() => onOpenQuiz(id)}>
                <span className="ct-section-title">{title}</span>{' '}
                <span className="ct-game-blurb">{blurb}</span>{' '}
                <span className="ct-label">{figures}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
