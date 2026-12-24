import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Flag } from 'lucide-react';
import { ScenarioCard } from '../drills/colregs/components/ScenarioCard';
import { Paper, blanks, msLeft, questionOf, withQuestion } from '../lib/paper';
import { usePrefs } from '../lib/prefs';
import { quizTitle } from '../lib/quizzes';
import { VisualPanel, hasVisual } from './VisualPanel';

interface QuizPaperProps {
  paper: Paper;
  onChange: (paper: Paper) => void;
  onHandIn: (outOfTime: boolean) => void;
  // Said once each, through the live region.
  onWarn: (message: string) => void;
  leaving: boolean;
  onLeave: () => void;
  onStay: () => void;
  onHome: () => void;
}

const WARNINGS = [
  { seconds: 60, message: 'One minute left.' },
  { seconds: 300, message: 'Five minutes left.' },
];

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

function secondsLeft(paper: Paper): number | null {
  const left = msLeft(paper, Date.now());
  return left === null ? null : Math.ceil(left / 1000);
}

// The paper itself. Nothing here says whether an answer is right: the drawings
// that give theirs away are left out (`revealed` false) and the options only
// show which one is picked.
export const QuizPaper: React.FC<QuizPaperProps> = ({
  paper,
  onChange,
  onHandIn,
  onWarn,
  leaving,
  onLeave,
  onStay,
  onHome,
}) => {
  const { prefs } = usePrefs();
  const [seconds, setSeconds] = useState(() => secondsLeft(paper));
  const [handingIn, setHandingIn] = useState(false);
  // Counts the moves, so choosing the question already on screen counts too.
  const [moves, setMoves] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  // Focus goes to the heading on every move, and to a question when it is asked.
  useEffect(() => heading.current?.focus(), [moves, handingIn, leaving]);

  // The clock. Layout effect, so a paper that ran out while the page was
  // closed is handed in before its question is ever drawn.
  const before = useRef(seconds);
  const { startedAt, minutes } = paper;
  useLayoutEffect(() => {
    if (minutes === null) return;
    const tick = () => {
      const now = secondsLeft({ startedAt, minutes } as Paper)!;
      const was = before.current!;
      before.current = now;
      setSeconds(now);
      if (now === 0) return onHandIn(true);
      const due = WARNINGS.find((w) => was > w.seconds && now <= w.seconds);
      if (due) onWarn(due.message);
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [startedAt, minutes, onHandIn, onWarn]);

  const { at, questions } = paper;
  const current = questions[at];
  const question = questionOf(current);
  const total = questions.length;
  const unanswered = blanks(paper).length;
  const flagged = questions.filter((q) => q.flagged).length;

  // Out of time between two ticks: too late to change anything.
  const change = (next: Paper) => (msLeft(paper, Date.now()) === 0 ? onHandIn(true) : onChange(next));
  const move = (to: number) => {
    setHandingIn(false);
    onStay();
    setMoves((n) => n + 1);
    change({ ...paper, at: to });
  };

  return (
    <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
      <h1 className="sr-only">{quizTitle(paper.quizId)}</h1>
      <div className="ct-papertop">
        <span>
          Question <strong className="ct-counter">{at + 1}</strong> of {total}
        </span>
        <span>
          {seconds === null ? (
            'No time limit'
          ) : (
            <>
              Time left{' '}
              <strong className={`ct-counter ct-clock${seconds <= 300 ? ' is-low' : ''}`}>{clock(seconds)}</strong>
            </>
          )}
        </span>
      </div>

      {leaving ? (
        <Ask
          headingRef={heading}
          title="Leave this paper?"
          text="Your answers will be lost, and nothing is recorded."
          yes="Leave the paper"
          onYes={onLeave}
          onNo={onStay}
        />
      ) : handingIn ? (
        <Ask
          headingRef={heading}
          title="Hand in this paper?"
          text={
            unanswered === 0
              ? 'Every question has an answer. You cannot change them after this.'
              : `${unanswered} of ${total} ${unanswered === 1 ? 'has' : 'have'} no answer, and a blank counts as wrong. You cannot change anything after this.`
          }
          yes="Hand it in"
          onYes={() => onHandIn(false)}
          onNo={() => setHandingIn(false)}
        />
      ) : (
        <>
          <h2 ref={heading} tabIndex={-1} className="ct-display ct-paperprompt">
            <span className="sr-only">Question {at + 1}. </span>
            {question.prompt}
          </h2>
          <div className={`ct-quizbody${hasVisual(question.id, false) ? ' ct-has-visual' : ''}`}>
            {hasVisual(question.id, false) && (
              <VisualPanel key={`visual-${question.id}`} questionId={question.id} revealed={false} />
            )}
            <ScenarioCard
              key={`card-${question.id}`}
              question={question}
              options={current.options}
              selectedAnswer={current.answer}
              reveal={false}
              locked={false}
              changeable
              colorblind={prefs.colorblind}
              showCitations={false}
              onSelect={(answer) => change(withQuestion(paper, at, { answer }))}
              awaitingNext={false}
              nextLabel=""
              onNext={() => undefined}
            />
          </div>
          <div className="ct-papermoves">
            <button className="ct-ghost" disabled={at === 0} onClick={() => move(at - 1)}>
              Previous
            </button>
            <button className="ct-ghost" disabled={at === total - 1} onClick={() => move(at + 1)}>
              Next
            </button>
            <button
              className="ct-toggle ct-flag"
              data-tone={current.flagged ? 'on' : 'off'}
              aria-pressed={current.flagged}
              onClick={() => change(withQuestion(paper, at, { flagged: !current.flagged }))}
            >
              <Flag size={15} strokeWidth={2} aria-hidden="true" />
              Flag
            </button>
            <button className="ct-solid" onClick={() => setHandingIn(true)}>
              {unanswered === 0 ? 'Hand in' : `Hand in, ${unanswered} unanswered`}
            </button>
          </div>
        </>
      )}

      <p className="ct-label" style={{ margin: '26px 0 0' }}>
        {total - unanswered} of {total} answered, {flagged} flagged
      </p>
      <ol className="ct-strip" aria-label="Questions">
        {questions.map((q, i) => (
          <li key={q.id}>
            <button
              className="ct-seat"
              aria-current={i === at ? 'true' : undefined}
              aria-label={`Question ${i + 1}, ${q.answer === null ? 'not answered' : 'answered'}${q.flagged ? ', flagged' : ''}`}
              onClick={() => move(i)}
            >
              {i + 1}
              {q.answer !== null && <Check className="ct-picktick" size={11} strokeWidth={4} aria-hidden="true" />}
              {q.flagged && <Flag className="ct-seatflag" size={11} strokeWidth={3} aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ol>
      {!leaving && (
        <button className="ct-link ct-tickall" onClick={onHome}>
          Leave the paper
        </button>
      )}
    </section>
  );
};

// A question asked inside the page, in place of the one on the paper.
const Ask: React.FC<{
  headingRef: React.Ref<HTMLHeadingElement>;
  title: string;
  text: string;
  yes: string;
  onYes: () => void;
  onNo: () => void;
}> = ({ headingRef, title, text, yes, onYes, onNo }) => (
  <div className="ct-gameblock">
    <h2 ref={headingRef} tabIndex={-1} className="ct-section-title">
      {title}
    </h2>
    <p className="ct-measure ct-body" style={{ margin: '10px 0 0', fontSize: 16, lineHeight: 1.6 }}>
      {text}
    </p>
    <div className="ct-gamestart" style={{ marginTop: 18 }}>
      <button className="ct-solid" onClick={onYes}>
        {yes}
      </button>
      <button className="ct-ghost" onClick={onNo}>
        Keep working
      </button>
    </div>
  </div>
);
