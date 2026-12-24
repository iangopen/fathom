import React, { useCallback, useState } from 'react';
import { AnswerLiveRegion } from '../lib/answerA11y';
import { usePrefs } from '../lib/prefs';
import { PaperSpec } from '../lib/paper';
import { OWN_QUIZ, quizById } from '../lib/quizzes';
import { Tile } from '../lib/games';
import { PaperDesk } from '../lib/usePaper';
import { QuizBuilder, QuizStart } from './QuizStart';
import { QuizPaper } from './QuizPaper';
import { QuizResult } from './QuizResult';

interface QuizScreenProps {
  quizId: string;
  desk: PaperDesk;
  // The player asked to go somewhere else with a paper in progress.
  leaving: boolean;
  onLeave: () => void;
  onStay: () => void;
  onHome: () => void;
  onOpenTile: (tile: Tile) => void;
}

// A quiz: its start page, then the paper, then the result. The live region is
// here, above all three, because the last thing it says (time ran out) is said
// as the paper gives way to the result.
export const QuizScreen: React.FC<QuizScreenProps> = ({
  quizId,
  desk,
  leaving,
  onLeave,
  onStay,
  onHome,
  onOpenTile,
}) => {
  const { prefs } = usePrefs();
  const [message, setMessage] = useState('');
  const paper = desk.paper?.quizId === quizId ? desk.paper : null;
  const quiz = quizById(quizId);

  const start = (spec: Omit<PaperSpec, 'quizId'>) => {
    setMessage('');
    desk.start({ quizId, ...spec });
  };

  const { handIn } = desk;
  const handInPaper = useCallback(
    (outOfTime: boolean) => {
      onStay();
      setMessage(outOfTime ? 'Time ran out. Your paper has been handed in.' : '');
      handIn();
    },
    [handIn, onStay]
  );

  return (
    <>
      <AnswerLiveRegion message={message} />
      {paper === null ? (
        quiz ? (
          <QuizStart
            quiz={quiz}
            competition={prefs.competition}
            onStart={() =>
              start({
                competition: prefs.competition,
                topics: [...quiz.topics],
                count: quiz.questions,
                minutes: quiz.minutes,
              })
            }
          />
        ) : (
          <QuizBuilder title={OWN_QUIZ.title} competition={prefs.competition} onStart={start} />
        )
      ) : paper.handedInAt === null ? (
        <QuizPaper
          key={paper.startedAt}
          paper={paper}
          onChange={desk.change}
          onHandIn={handInPaper}
          onWarn={setMessage}
          leaving={leaving}
          onLeave={onLeave}
          onStay={onStay}
          onHome={onHome}
        />
      ) : (
        <QuizResult paper={paper} onAnother={() => start(paper)} onHome={onHome} onOpenTile={onOpenTile} />
      )}
    </>
  );
};
