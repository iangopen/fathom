import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Paper,
  PaperSpec,
  answersOf,
  claimPaper,
  handedIn,
  newPaper,
  readPaper,
  storeLast,
  storePaper,
} from './paper';
import { recordAnswers } from './progress';

// The one paper there can be, held by the shell because leaving it has to be
// asked about wherever the way out is. Every change is stored as it is made.
export interface PaperDesk {
  paper: Paper | null;
  start: (spec: PaperSpec) => void;
  change: (paper: Paper) => void;
  handIn: () => void;
  drop: () => void;
}

// Writes a handed-in paper to the ledger, once, whichever tab hands it in. Two
// copies of a paper run out of time in the same moment, so where the browser
// has locks one of them waits for the other.
function record(paper: Paper): void {
  const write = () => {
    if (!claimPaper(paper.id)) return;
    recordAnswers(answersOf(paper));
    storeLast(paper);
  };
  if (navigator.locks) navigator.locks.request('nauticalmaster:quiz', write).catch(write);
  else write();
}

export function usePaper(): PaperDesk {
  const [paper, setPaper] = useState(() => readPaper());
  // What is on the desk right now, so a second hand-in (the clock and the
  // button in the same moment, or an effect run twice) finds it already in.
  const held = useRef(paper);
  const hold = useCallback((next: Paper | null) => {
    held.current = next;
    storePaper(next);
    setPaper(next);
  }, []);

  const start = useCallback((spec: PaperSpec) => hold(newPaper(spec)), [hold]);
  const change = useCallback(
    (next: Paper) => {
      if (held.current?.handedInAt === null) hold(next);
    },
    [hold]
  );
  const handIn = useCallback(() => {
    if (held.current?.handedInAt !== null) return;
    hold(handedIn(held.current, Date.now()));
  }, [hold]);
  // Also on a load that finds a paper handed in, in case the tab closed first.
  useEffect(() => {
    if (paper && paper.handedInAt !== null) record(paper);
  }, [paper]);
  const drop = useCallback(() => {
    if (held.current) hold(null);
  }, [hold]);

  return { paper, start, change, handIn, drop };
}
