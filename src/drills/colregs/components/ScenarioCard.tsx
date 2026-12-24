import React from 'react';
import { Check, X } from 'lucide-react';
import { ColregsQuestion } from '../constants';
import { citationOf } from '../../../lib/citation';

interface ScenarioCardProps {
  question: ColregsQuestion;
  // The order this draw presents the options in - see presentationOrder in
  // ../index. Correctness is decided on option TEXT throughout, so this can be
  // any permutation of question.options without touching the answer logic.
  options: string[];
  selectedAnswer: string | null;
  // Practice reveals the verdict and the explanation in place; exam mode holds
  // both back.
  reveal: boolean;
  // The question is finished and no further pick counts. Separate from
  // `selectedAnswer` because a timed question can finish with nothing picked -
  // the clock ran out - and the options must lock then too.
  locked: boolean;
  // A quiz paper: the pick can be changed until the paper is handed in, so
  // nothing locks, and each option says whether it is the one picked.
  changeable?: boolean;
  colorblind: boolean;
  showCitations: boolean;
  onSelect: (answer: string) => void;
  // Nothing in this drill advances on its own. The run sits on the answered
  // question, explanation and citation in view, until this button is pressed.
  awaitingNext: boolean;
  nextLabel: string;
  onNext: () => void;
  // Focus targets for the drill's answer contract (src/lib/answerA11y.tsx):
  // the feedback heading after a practice answer, the Next button after an
  // exam answer, where there is no feedback to read.
  feedbackRef?: React.Ref<HTMLHeadingElement>;
  nextRef?: React.Ref<HTMLButtonElement>;
}

// Answers go two-up only when every option fits on one line. This is the
// character half of that rule; the width half is the container query on
// .ct-opts.ct-two in ChartFrame (two columns only from 520px, where a column
// holds this many characters of 15.5px Source Sans beside the badge).
export const TWO_COLUMN_MAX_CHARS = 24;

export function fitsTwoColumns(options: readonly string[]): boolean {
  return options.length > 1 && options.every((o) => o.length <= TWO_COLUMN_MAX_CHARS);
}

type Shared = Pick<ScenarioCardProps, 'options' | 'selectedAnswer' | 'reveal' | 'colorblind' | 'onSelect' | 'changeable'>;

// The answer buttons, for every screen that asks by them.
export const AnswerOptions: React.FC<Shared & { correctAnswer: string; isAnswered: boolean }> = ({
  options,
  correctAnswer,
  selectedAnswer,
  reveal,
  isAnswered,
  changeable = false,
  colorblind,
  onSelect,
}) => (
  <div className={fitsTwoColumns(options) ? 'ct-opts ct-two' : 'ct-opts'}>
    {options.map((option, i) => {
      const isPicked = selectedAnswer === option;
      const isAnswer = option === correctAnswer;

      // State is a class, so every colour lives in ChartFrame's sheet.
      let stateClass = '';
      // A drawn tick and cross rather than the ✓ / ✕ characters, which are
      // rendered by whatever font the platform substitutes and land
      // anywhere from a dingbat to an emoji. Colourblind mode still adds
      // the word.
      let mark: React.ReactNode = null;

      if (reveal && isAnswer) {
        stateClass = ' is-correct';
        mark = (
          <>
            <Check size={14} strokeWidth={2.4} aria-hidden="true" />
            {colorblind && <span>ok</span>}
          </>
        );
      } else if (reveal && isPicked) {
        stateClass = ' is-wrong';
        mark = (
          <>
            <X size={14} strokeWidth={2.4} aria-hidden="true" />
            {colorblind && <span>no</span>}
          </>
        );
      } else if (isPicked) {
        // The exam holds the verdict back, so the only state to show is
        // which one was picked - and a coloured border alone is colour
        // alone.
        stateClass = ' is-picked';
        mark = <span>your answer</span>;
      }

      // The tick and cross are shapes, but they are aria-hidden; this is
      // the same state in words for assistive tech.
      const state = reveal
        ? isAnswer
          ? isPicked ? 'your answer, correct' : 'correct answer'
          : isPicked ? 'your answer, incorrect' : ''
        : '';

      return (
        // aria-disabled rather than disabled once answered: a disabled
        // button drops focus to the page, which is where a keyboard user
        // used to be left. The click is ignored either way.
        <button
          key={option}
          className={`ct-option${stateClass}`}
          aria-disabled={isAnswered || undefined}
          aria-pressed={changeable ? isPicked : undefined}
          onClick={() => !isAnswered && onSelect(option)}
        >
          {/* The keycap letter is position, not content: aria-hidden, so
              the option is named by its answer and its state alone. */}
          <span className="ct-key" aria-hidden="true">
            {'ABCD'[i] ?? ''}
          </span>
          <span style={{ flex: 1 }}>
            {option}
            {state && <span className="sr-only">, {state}</span>}
          </span>
          {mark && <span className="ct-mark">{mark}</span>}
        </button>
      );
    })}
  </div>
);

// The verdict, whatever a screen puts under it, then the explanation and its
// Rule.
export const AnswerFeedback: React.FC<{
  isCorrect: boolean;
  // Locked with nothing picked means the clock ran out. Calling that
  // "Incorrect" reads as a wrong answer the reader never gave.
  ranOut: boolean;
  explanation: string;
  cite: string;
  feedbackRef?: React.Ref<HTMLHeadingElement>;
  children?: React.ReactNode;
}> = ({ isCorrect, ranOut, explanation, cite, feedbackRef, children }) => (
  <div
    className={`ct-fade ct-feedbackbox ${isCorrect ? 'is-correct' : 'is-wrong'}`}
    style={{ marginTop: 6 }}
  >
    {/* Focus lands here after an answer. The verdict is aria-hidden
        because the live region already says it - with the answer - and
        hearing it twice is noise; to assistive tech this is the heading
        of the explanation under it. */}
    <h3 ref={feedbackRef} tabIndex={-1} className="ct-feedback">
      <span aria-hidden="true">{isCorrect ? 'Correct' : ranOut ? 'Time expired' : 'Incorrect'}</span>
      <span className="sr-only">Explanation</span>
    </h3>
    {children}
    <p className="ct-explanation">{explanation}</p>
    {/* The rule behind the answer, as a chip under the explanation.
        It keeps its own case: COLREGS subparagraph letters are
        lowercase - "Rule 25(b)". */}
    {cite ? <span className="ct-cite">{cite}</span> : null}
  </div>
);

export const ScenarioCard: React.FC<ScenarioCardProps> = ({
  question,
  options,
  selectedAnswer,
  reveal,
  locked,
  changeable = false,
  colorblind,
  showCitations,
  onSelect,
  awaitingNext,
  nextLabel,
  onNext,
  feedbackRef,
  nextRef,
}) => (
  <div className="ct-opts-wrap">
    <AnswerOptions
      options={options}
      correctAnswer={question.correctAnswer}
      selectedAnswer={selectedAnswer}
      reveal={reveal}
      isAnswered={locked || (selectedAnswer !== null && !changeable)}
      changeable={changeable}
      colorblind={colorblind}
      onSelect={onSelect}
    />

    {reveal && (
      <AnswerFeedback
        isCorrect={selectedAnswer === question.correctAnswer}
        ranOut={locked && selectedAnswer === null}
        explanation={question.explanation}
        cite={showCitations ? citationOf(question) : ''}
        feedbackRef={feedbackRef}
      />
    )}

    {awaitingNext && (
      <button
        ref={nextRef}
        className="ct-solid ct-fade"
        onClick={onNext}
        style={{ marginTop: 6, alignSelf: 'flex-start' }}
      >
        {nextLabel}
      </button>
    )}
  </div>
);
