import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AnswerLiveRegion } from '../../lib/answerA11y';
import { usePrefs } from '../../lib/prefs';
import { recordAnswer } from '../../lib/progress';
import { AnswerOptions } from '../colregs/components/ScenarioCard';
import { clock } from '../semaphore/Message';
import { LIMIT_MS, Leg, Result, drawExam, judgeSent, judgeTaken, meaningsFor, unfinished } from './exam';
import { ANSWERING, FlagId, describeHoist, hoistFor, itemId, lockerOrder } from './flags';
import { Halyard } from './Halyard';
import { Build } from './Locker';
import { Beside } from './Beside';

// The exam: the whole event, two messages each way on one clock. Nothing is
// marked until the end, and nothing on screen says when a step of the procedure
// is due: knowing that is part of what is scored.

// How long the other ship takes to answer a hoist, at least and at most.
const ANSWER_MS = [3000, 6000];

// The flags of a message that were read or picked right, for the ledger.
function record(code: string, right: (flag: FlagId, i: number) => boolean) {
  (hoistFor(code) ?? []).forEach((flag, i) => recordAnswer('hoists', right(flag, i), itemId(flag)));
}

interface LegProps {
  leg: Leg;
  lettered: boolean;
  say: (text: string) => void;
  onDone: (result: Result) => void;
}

const Send: React.FC<LegProps> = ({ leg, lettered, say, onDone }) => {
  const [order] = useState(() => lockerOrder(lettered));
  const [flags, setFlags] = useState<FlagId[]>([]);
  const [flying, setFlying] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [problem, setProblem] = useState('');
  const flyingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!flying) return;
    flyingRef.current?.focus();
    const [least, most] = ANSWER_MS;
    const id = window.setTimeout(() => {
      setAnswered(true);
      say(`On the other ship. ${describeHoist([ANSWERING])}`);
    }, least + Math.random() * (most - least));
    return () => window.clearTimeout(id);
  }, [flying, say]);

  if (flying) {
    return (
      <div className="ct-semplay">
        <h3 ref={flyingRef} tabIndex={-1} className="ct-section-title" style={{ margin: 0 }}>
          Your hoist is flying
        </h3>
        <div className="ct-halyards">
          <Halyard label="Your halyard" flags={flags} />
          <Halyard label="The other ship" flags={answered ? [ANSWERING] : []} />
        </div>
        <button
          className="ct-solid"
          onClick={() => {
            record(leg.signal.code, (flag, i) => flags[i] === flag);
            onDone(judgeSent(leg.signal, flags, answered));
          }}
        >
          Lower the hoist
        </button>
      </div>
    );
  }
  return (
    <div className="ct-semplay">
      <Build
        label="Your halyard"
        flags={flags}
        order={order}
        lettered={lettered}
        onChange={(next, said) => {
          setFlags(next);
          setProblem('');
          say(said);
        }}
      />
      {problem && <p className="ct-problem" style={{ margin: 0 }}>{problem}</p>}
      <button
        className="ct-solid"
        onClick={() => {
          if (flags.length > 0) {
            say('');
            setFlying(true);
            return;
          }
          setProblem('Pick at least one flag.');
          say('Pick at least one flag.');
        }}
      >
        Hoist it
      </button>
    </div>
  );
};

const Receive: React.FC<LegProps> = ({ leg, lettered, say, onDone }) => {
  const { prefs } = usePrefs();
  const [order] = useState(() => lockerOrder(lettered));
  const [meanings] = useState(() => meaningsFor(leg.signal));
  const [text, setText] = useState('');
  const [meaning, setMeaning] = useState<string | null>(null);
  const [reply, setReply] = useState<FlagId[]>([]);
  const [problem, setProblem] = useState('');
  const { code } = leg.signal;

  // What is missing from the message is said, because that is a slip. A missing
  // reply is not: it is a procedure error, and the result says so.
  const done = () => {
    const missing = text === '' ? 'Enter the code you read.' : meaning === null ? 'Choose the meaning.' : '';
    setProblem(missing);
    say(missing);
    if (meaning === null || missing) return;
    record(code, (_, i) => text[i] === code[i]);
    onDone(judgeTaken(leg.signal, text, meaning, reply));
  };

  return (
    <div className="ct-semplay">
      <Halyard label="The other ship" flags={hoistFor(code) ?? []} />
      <CodeField value={text} onChange={(t) => { setText(t); setProblem(''); }} />
      <div style={{ width: '100%' }}>
        <h3 className="ct-label" style={{ margin: '0 0 8px' }}>What it means</h3>
        <AnswerOptions
          options={meanings}
          correctAnswer={leg.signal.meaning}
          selectedAnswer={meaning}
          reveal={false}
          isAnswered={false}
          changeable
          colorblind={prefs.colorblind}
          onSelect={(m) => { setMeaning(m); setProblem(''); }}
        />
      </div>
      <Build
        label="Your halyard"
        flags={reply}
        order={order}
        lettered={lettered}
        onChange={(next, said) => { setReply(next); say(said); }}
      />
      {problem && <p className="ct-problem" style={{ margin: 0 }}>{problem}</p>}
      <button className="ct-solid" onClick={done}>
        Done with this message
      </button>
    </div>
  );
};

// Where a code that was read is typed. Letters and numerals only.
export const CodeField = React.forwardRef<
  HTMLInputElement,
  { value: string; readOnly?: boolean; invalid?: boolean; onChange: (value: string) => void }
>(({ value, readOnly, invalid, onChange }, ref) => (
  <div>
    <label className="ct-label" htmlFor="hoist-code">
      The code you read
    </label>
    <input
      ref={ref}
      id="hoist-code"
      className="ct-field"
      type="text"
      autoComplete="off"
      autoCapitalize="characters"
      spellCheck={false}
      maxLength={3}
      value={value}
      readOnly={readOnly}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid ? 'hoist-problem' : undefined}
      onChange={(e) => !readOnly && onChange(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
    />
  </div>
));

export const FlagEvent: React.FC<{
  title: string;
  chart: boolean;
  // Both sends first, as the Rendezvous has it. Otherwise the teams take turns.
  rendezvous: boolean;
  onQuit: () => void;
  onDone: (results: Result[], ms: number, stopped: boolean) => void;
}> = ({ title, chart, rendezvous, onQuit, onDone }) => {
  const [legs] = useState(() => drawExam(rendezvous));
  const [results, setResults] = useState<Result[]>([]);
  const [note, setNote] = useState('');
  const [start] = useState(() => performance.now());
  const [now, setNow] = useState(start);
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const promptRef = useRef<HTMLHeadingElement>(null);
  const at = results.length;
  useEffect(() => promptRef.current?.focus(), [at]);

  // The event stops at its limit, whatever is half done.
  const over = now - start >= LIMIT_MS;
  useEffect(() => {
    if (over) onDone([...results, ...legs.slice(results.length).map(unfinished)], LIMIT_MS, true);
    // Once: finishing takes this component away.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  const leg = legs[at];
  if (!leg) return null;
  const Side = leg.way === 'send' ? Send : Receive;
  return (
    <Beside chart={chart && leg.way === 'receive'} bookOpen>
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
        <p className="ct-label" style={{ margin: 0 }}>
          Message {at + 1} of {legs.length}
        </p>
        <h2 ref={promptRef} tabIndex={-1} className="ct-title" style={{ marginTop: 6 }}>
          {leg.way === 'send' ? `Send: “${leg.signal.meaning}”` : 'Take this message'}
        </h2>
        <Side
          key={at}
          leg={leg}
          lettered={chart}
          say={setNote}
          onDone={(result) => {
            setNote('');
            const all = [...results, result];
            // The time the last message was finished, not the last tick.
            if (all.length === legs.length) onDone(all, Math.min(performance.now() - start, LIMIT_MS), false);
            else setResults(all);
          }}
        />
      </section>
    </Beside>
  );
};
