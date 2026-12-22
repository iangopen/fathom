import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AnswerLiveRegion } from '../../lib/answerA11y';
import { recordAnswer } from '../../lib/progress';
import { Dials } from './Dials';
import { Signaller } from './Signaller';
import { ATTENTION_FRAMES, letterFrames, usePlayer } from './usePlayer';
import {
  INTERVAL,
  LETTERS,
  Made,
  Mark,
  MessageScore,
  Pose,
  Way,
  describePose,
  itemId,
  judge,
  messageSteps,
  randomMessage,
  scoreReceive,
  scoreSend,
} from './table';

// The exam: one whole T-19 message, sent or received. Nothing is marked until
// the end, and the clock only counts up.

export const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

interface SideProps {
  words: string[];
  pace: number;
  elapsed: () => number;
  say: (text: string) => void;
  onDone: (score: MessageScore) => void;
}

function Send({ words, elapsed, say, onDone }: SideProps) {
  const [steps] = useState(() => messageSteps(words));
  const [marks, setMarks] = useState<Mark[]>([]);
  const [pose, setPose] = useState<Pose>(INTERVAL);
  const [waved, setWaved] = useState(false);
  const [reply, setReply] = useState<string | null>(null);

  // The next letter of the message. Nothing here says when a procedure signal
  // is due: knowing that is part of what is scored.
  const nextLetter = steps.findIndex((s, i) => i >= marks.length && s.kind === 'letter');
  let i = -1;

  const confirm = (e: React.FormEvent) => {
    e.preventDefault();
    const all = [...marks, ...judge(steps, marks.length, { pose, waved })];
    // The receiver answers a signal they got: K to attention, C to a word.
    const last = all.length - 1;
    const kind = all[last].ok ? steps[last].kind : null;
    const answer = kind === 'attention' ? 'K' : kind === 'interval' ? 'C' : null;
    setMarks(all);
    setReply(answer);
    setWaved(false);
    if (all.length === steps.length) {
      onDone(scoreSend(words, all, elapsed()));
      return;
    }
    say(
      `Signal ${all.length} sent.${answer ? ` The receiver answers: ${describePose(LETTERS[answer])}.` : ''}`
    );
  };

  return (
    <>
      <p className="ct-semwords">
        {words.map((w, word) => (
          <span key={word}>
            {[...w].map((letter) => {
              do i += 1;
              while (steps[i].kind !== 'letter');
              const here = i === nextLetter;
              return (
                <span key={i} className={here ? 'is-next' : i < marks.length ? 'is-sent' : undefined}>
                  {letter}
                </span>
              );
            })}
          </span>
        ))}
      </p>
      <form onSubmit={confirm} className="ct-semplay">
        <div className="ct-semfigures">
          <Signaller pose={pose} waved={waved} />
          {reply && (
            <figure>
              <Signaller pose={LETTERS[reply]} />
              <figcaption className="ct-label">The receiver answers</figcaption>
            </figure>
          )}
        </div>
        <Dials pose={pose} onChange={setPose} />
        <label className="ct-pick">
          <input
            type="checkbox"
            className="sr-only"
            checked={waved}
            onChange={(e) => setWaved(e.target.checked)}
          />
          Wave both flags
        </label>
        <button type="submit" className="ct-solid">
          Make this signal
        </button>
      </form>
    </>
  );
}

const REPLIES = ['C', 'K', 'R'];

function Receive({ words, pace, elapsed, say, onDone }: SideProps) {
  // 0 attention, then a word each, then AR.
  const [stage, setStage] = useState(0);
  const [text, setText] = useState('');
  const [got, setGot] = useState<string[]>([]);
  const [replies, setReplies] = useState<string[]>([]);
  const fieldRef = useRef<HTMLInputElement>(null);

  const frames: Made[] =
    stage === 0 ? ATTENTION_FRAMES : letterFrames(words[stage - 1] ?? 'AR');
  const { shown, signalling } = usePlayer(frames, pace, stage, stage === 0);
  useEffect(() => {
    say(signalling ? describePose(shown.pose, shown.waved) : '');
    // `shown` is a new object per signal, so two alike are both said.
  }, [shown, signalling, say]);

  const answer = (reply: string) => {
    const nextGot = stage >= 1 && stage <= words.length ? [...got, text] : got;
    const nextReplies = [...replies, reply];
    if (stage === words.length + 1) {
      onDone(scoreReceive(words, nextGot, nextReplies, elapsed()));
      return;
    }
    setGot(nextGot);
    setReplies(nextReplies);
    setText('');
    setStage(stage + 1);
    // Straight to the next word: there is nothing to read in between.
    fieldRef.current?.focus();
  };

  return (
    <div className="ct-semplay">
      <Signaller pose={shown.pose} waved={shown.waved} />
      <div>
        <label className="ct-label" htmlFor="semaphore-word">
          What you read
        </label>
        <input
          ref={fieldRef}
          id="semaphore-word"
          className="ct-field"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={3}
          value={text}
          onChange={(e) => setText(e.target.value.toUpperCase())}
        />
      </div>
      <div role="group" aria-label="Your answer to the sender">
        <div className="ct-label" aria-hidden="true">
          Your answer to the sender
        </div>
        <div className="ct-bellrow" style={{ marginTop: 8 }}>
          {REPLIES.map((r) => (
            <button key={r} type="button" className="ct-ghost" onClick={() => answer(r)}>
              Send {r}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export const Message: React.FC<{
  way: Way;
  pace: number;
  title: string;
  onDone: (score: MessageScore) => void;
  onQuit: () => void;
}> = ({ way, pace, title, onDone, onQuit }) => {
  const [words] = useState(() => randomMessage());
  const [note, setNote] = useState('');
  const [start] = useState(() => performance.now());
  const [now, setNow] = useState(start);
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const promptRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => promptRef.current?.focus(), []);

  const done = (score: MessageScore) => {
    score.words.forEach((word, w) =>
      [...word].forEach((letter, i) =>
        recordAnswer('semaphore', score.got[w]?.[i] === letter, itemId(way, letter))
      )
    );
    onDone(score);
  };

  const Side = way === 'send' ? Send : Receive;
  return (
    <section className="ct-panel">
      <h1 className="sr-only">{title}</h1>
      <AnswerLiveRegion message={note} />
      <div className="ct-semtop">
        <button className="ct-link ct-link-danger" onClick={onQuit}>
          <ArrowLeft size={12} strokeWidth={2} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 5 }} />
          Abandon
        </button>
        <span className="ct-counter">{clock(now - start)}</span>
      </div>
      <div className="ct-rule" style={{ margin: '16px 0 20px' }} />
      <h2 ref={promptRef} tabIndex={-1} className="ct-section-title">
        {way === 'send' ? 'Send this message, start to finish' : 'Take this message, start to finish'}
      </h2>
      <p className="ct-body" style={{ margin: '8px 0 0', fontSize: 15 }}>
        {way === 'send'
          ? 'Make every signal the event asks for, not only the letters.'
          : 'Answer the sender each time they stop for you.'}
      </p>
      <Side
        words={words}
        pace={pace}
        elapsed={() => performance.now() - start}
        say={setNote}
        onDone={done}
      />
    </section>
  );
};
