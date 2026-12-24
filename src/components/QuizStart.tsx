import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { CompetitionChoice, competitionById } from '../lib/competitions';
import { PaperSpec } from '../lib/paper';
import {
  MINUTE_CHOICES,
  OWN_QUIZ,
  QUESTION_CHOICES,
  QUIZ_TOPICS,
  Quiz,
  eventFor,
  paperLength,
  toPass,
  topicPools,
} from '../lib/quizzes';
import { categoryById } from '../lib/syllabus';
import { Picker } from './Picker';

const nameOf = (topic: string) => categoryById(topic)!.name;
const OURS = 'Our figure, not an event’s.';

// Which of these topics the chosen competition leaves out altogether.
function LeftOut({ topics, competition }: { topics: readonly string[]; competition: CompetitionChoice }) {
  const pools = topicPools(topics, competition);
  const out = topics.filter((t) => !pools.has(t));
  if (out.length === 0) return null;
  return (
    <p className="ct-pickhint">
      Left out, because {competitionById(competition)?.name} does not test it: {out.map(nameOf).join(', ')}.
    </p>
  );
}

const Rules: React.FC = () => (
  <p className="ct-measure ct-body" style={{ margin: '22px 0 0', fontSize: 16, lineHeight: 1.6 }}>
    It works like a paper test. Move about, flag a question to come back to, and change any answer until
    you hand it in. You see what was right only after that. A blank counts as wrong.
  </p>
);

export const QuizStart: React.FC<{ quiz: Quiz; competition: CompetitionChoice; onStart: () => void }> = ({
  quiz,
  competition,
  onStart,
}) => {
  const from = eventFor(quiz.id, competition)?.from;
  const total = paperLength(quiz.topics, quiz.questions, competition);
  const pools = topicPools(quiz.topics, competition);
  const figures = [
    { label: 'Questions', value: `${total}`, note: from?.questions },
    { label: 'Time', value: `${quiz.minutes} minutes`, note: from?.minutes },
    { label: 'To pass', value: `${toPass(quiz.id, competition, total)} of ${total}`, note: from?.pass },
  ];

  return (
    <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
      <h1 className="ct-title">{quiz.title}</h1>
      <p className="ct-measure ct-body" style={{ margin: '12px 0 0', fontSize: 17, lineHeight: 1.6 }}>
        {quiz.blurb}
      </p>
      <p className="ct-label" style={{ margin: '14px 0 0' }}>
        Preparing for {competitionById(competition)?.name ?? 'All topics'}
      </p>
      <dl className="ct-quizfigures">
        {figures.map(({ label, value, note }) => (
          <div key={label}>
            <dt className="ct-label">{label}</dt>
            <dd className="ct-quizfigure">{value}</dd>
            <dd className="ct-quiznote">{note ?? OURS}</dd>
          </div>
        ))}
      </dl>
      <h2 className="ct-section-title" style={{ margin: '24px 0 0' }}>
        Topics
      </h2>
      <p className="ct-measure ct-body" style={{ margin: '6px 0 0', fontSize: 16, lineHeight: 1.6 }}>
        {[...pools.keys()].map(nameOf).join(', ')}.
      </p>
      <LeftOut topics={quiz.topics} competition={competition} />
      <Rules />
      <button className="ct-solid" style={{ marginTop: 22 }} onClick={onStart}>
        Start the paper
      </button>
    </section>
  );
};

export const QuizBuilder: React.FC<{
  title: string;
  competition: CompetitionChoice;
  onStart: (spec: Omit<PaperSpec, 'quizId'>) => void;
}> = ({ title, competition, onStart }) => {
  const [ticked, setTicked] = useState<readonly string[]>([]);
  const [asked, setAsked] = useState(20);
  const [minutes, setMinutes] = useState<number | null>(20);

  const pools = topicPools(QUIZ_TOPICS, competition);
  const offered = QUIZ_TOPICS.filter((t) => pools.has(t));
  // In the syllabus's order, whatever order they were ticked in.
  const topics = offered.filter((t) => ticked.includes(t));
  // Every topic gets a question, so a paper is never shorter than its topics.
  const counts = QUESTION_CHOICES.filter((n) => n >= topics.length);
  const count = counts.find((n) => n === asked) ?? counts[0];
  const total = paperLength(topics, count, competition);
  const all = topics.length === offered.length;

  return (
    <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
      <h1 className="ct-title">{title}</h1>
      <p className="ct-measure ct-body" style={{ margin: '12px 0 0', fontSize: 17, lineHeight: 1.6 }}>
        {OWN_QUIZ.blurb}
      </p>
      <p className="ct-label" style={{ margin: '14px 0 0' }}>
        Preparing for {competitionById(competition)?.name ?? 'All topics'}
      </p>
      <div className="ct-settingrows">
        <div>
          <fieldset className="ct-picker">
            <legend className="ct-label">Topics</legend>
            <div>
              {offered.map((topic) => {
                const on = topics.includes(topic);
                return (
                  <label key={topic} className="ct-pick">
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={on}
                      onChange={() => setTicked(on ? topics.filter((t) => t !== topic) : [...topics, topic])}
                    />
                    {nameOf(topic)}
                    {on && <Check className="ct-picktick" size={11} strokeWidth={4} aria-hidden="true" />}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <button
            type="button"
            className="ct-link ct-tickall"
            onClick={() => setTicked(all ? [] : offered)}
          >
            {all ? 'Untick every topic' : 'Tick every topic'}
          </button>
          <LeftOut topics={QUIZ_TOPICS} competition={competition} />
        </div>
        <Picker
          legend="Questions"
          name="quiz-count"
          choices={counts.map((n) => ({ id: String(n), label: String(n) }))}
          value={String(count)}
          hint={
            topics.length > 0 && total < count
              ? `These topics have only ${total} questions, so the paper has ${total}.`
              : undefined
          }
          onPick={(id) => setAsked(Number(id))}
        />
        <Picker
          legend="Time"
          name="quiz-minutes"
          choices={MINUTE_CHOICES.map((m) => ({ id: String(m), label: m === null ? 'No limit' : `${m} min` }))}
          value={String(minutes)}
          onPick={(id) => setMinutes(id === 'null' ? null : Number(id))}
        />
      </div>
      <Rules />
      {/* aria-disabled, so it can be reached and say why it does nothing yet. */}
      <div className="ct-gamestart" style={{ marginTop: 22 }}>
        <button
          className="ct-solid"
          aria-disabled={topics.length === 0 || undefined}
          aria-describedby="quiz-build-note"
          onClick={() => {
            if (topics.length > 0) onStart({ competition, topics, count, minutes });
          }}
        >
          Start the paper
        </button>
        <span id="quiz-build-note" className="ct-label">
          {topics.length === 0
            ? 'Tick at least one topic first.'
            : `${toPass(OWN_QUIZ.id, competition, total)} of ${total} to pass. ${OURS}`}
        </span>
      </div>
    </section>
  );
};
