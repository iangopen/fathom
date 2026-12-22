import { useCallback, useEffect, useState } from 'react';
import { ATTENTION, INTERVAL, LETTERS, Made } from './table';

const REST: Made = { pose: INTERVAL, waved: false };
// Time to look up before the first letter.
const LEAD_MS = 600;

export const letterFrames = (letters: string): Made[] =>
  [...letters].map((l) => ({ pose: LETTERS[l], waved: false }));
export const ATTENTION_FRAMES: Made[] = [{ pose: ATTENTION, waved: true }];

// Plays signals at a pace, one after another, from rest and back to rest.
// `run` changes when there is something new to play. `hold` keeps the last
// signal up instead (attention, until it is answered).
export function usePlayer(frames: Made[], pace: number, run: number, hold = false) {
  // Where it is, and in which run: on the render that starts a new one the old
  // place means nothing, and would flash a signal of the new word.
  const [place, setPlace] = useState({ run, at: -1 });
  const at = place.run === run ? place.at : -1;
  const [replays, setReplays] = useState(0);

  useEffect(() => {
    setPlace({ run, at: -1 });
    let i = -1;
    let timer: number;
    const step = () => {
      i += 1;
      setPlace({ run, at: i });
      if (i < frames.length && !(hold && i === frames.length - 1)) {
        timer = window.setTimeout(step, 60000 / pace);
      }
    };
    if (frames.length > 0) timer = window.setTimeout(step, LEAD_MS);
    return () => window.clearTimeout(timer);
    // `run` stands for the frames, which are rebuilt on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, replays, pace, hold]);

  const replay = useCallback(() => setReplays((n) => n + 1), []);
  return { shown: frames[at] ?? REST, signalling: at >= 0 && at < frames.length, replay };
}
