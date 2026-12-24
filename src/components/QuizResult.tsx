import React, { useEffect, useRef } from 'react';
import { citationOf } from '../lib/citation';
import { competitionById } from '../lib/competitions';
import { Tile, drillForTopic } from '../lib/games';
import { Paper, markPaper, questionOf, ranOut } from '../lib/paper';
import { usePrefs } from '../lib/prefs';
import { quizTitle } from '../lib/quizzes';
import { categoryById } from '../lib/syllabus';
import { VisualPanel, hasVisual } from './VisualPanel';

interface QuizResultProps {
  paper: Paper;
  onAnother: () => void;
  onHome: () => void;
  onOpenTile: (tile: Tile) => void;
}

function duration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  return minutes === 0 ? `${seconds} s` : `${minutes} min ${seconds % 60} s`;
}

export const QuizResult: React.FC<QuizResultProps> = ({ paper, onAnother, onHome, onOpenTile }) => {
  const { prefs } = usePrefs();
  const result = markPaper(paper);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const figures = [
    ['Score', `${result.score} of ${result.total}`],
    ['To pass', `${result.toPass} of ${result.total}`],
    ['Time taken', duration(result.ms)],
  ];

  return (
    <>
      <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
        <p className="ct-label" style={{ margin: 0 }}>
          {quizTitle(paper.quizId)} · {competitionById(paper.competition)?.name ?? 'All topics'}
        </p>
        <h1 ref={heading} tabIndex={-1} className={`ct-verdict ${result.passed ? 'is-pass' : 'is-short'}`}>
          {result.passed ? 'Pass' : 'Not yet'}
        </h1>
        {ranOut(paper) && (
          <p className="ct-body" style={{ margin: '14px 0 0', fontSize: 16 }}>
            Time ran out, so the paper was handed in as it stood.
          </p>
        )}
        <dl className="ct-quizfigures">
          {figures.map(([label, value]) => (
            <div key={label}>
              <dt className="ct-label">{label}</dt>
              <dd className="ct-quizfigure">{value}</dd>
            </div>
          ))}
        </dl>

        <h2 className="ct-section-title" style={{ margin: '26px 0 0' }}>
          By topic
        </h2>
        <ul className="ct-topicscores">
          {result.topics.map(({ topic, right, total }) => {
            const drill = right < total ? drillForTopic(topic) : undefined;
            return (
              <li key={topic}>
                <span>{categoryById(topic)!.name}</span>
                <span className="ct-counter">
                  {right} of {total}
                </span>
                {drill && (
                  <button className="ct-inline-link" onClick={() => onOpenTile(drill)}>
                    Drill {drill.title.toLowerCase()}
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        <div className="ct-gamestart" style={{ marginTop: 24 }}>
          <button className="ct-solid" onClick={onAnother}>
            Another paper
          </button>
          <button className="ct-ghost" onClick={onHome}>
            Back to the front page
          </button>
        </div>
      </section>

      <section className="ct-panel" style={{ marginTop: 14 }}>
        <h2 className="ct-section-title" style={{ fontSize: 22 }}>
          {result.missed.length === 0 ? 'Nothing missed' : `To go over: ${result.missed.length}`}
        </h2>
        {result.missed.map((i) => {
          const { answer } = paper.questions[i];
          const question = questionOf(paper.questions[i]);
          const cite = prefs.showCitations ? citationOf(question) : '';
          return (
            <article key={question.id} className="ct-missed">
              <h3 className="ct-section-title">
                {i + 1}. {question.prompt}
              </h3>
              <div className={`ct-quizbody${hasVisual(question.id, true) ? ' ct-has-visual' : ''}`}>
                {hasVisual(question.id, true) && <VisualPanel questionId={question.id} revealed />}
                <div>
                  <dl className="ct-answers">
                    <dt className="ct-label">Your answer</dt>
                    <dd className="is-wrong">{answer ?? 'Left blank'}</dd>
                    <dt className="ct-label">Right answer</dt>
                    <dd className="is-correct">{question.correctAnswer}</dd>
                  </dl>
                  <p className="ct-explanation">{question.explanation}</p>
                  {cite && <span className="ct-cite">{cite}</span>}
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </>
  );
};
