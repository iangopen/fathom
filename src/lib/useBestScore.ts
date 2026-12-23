import { useEffect, useMemo } from 'react';
import { readBestScore, writeBestScore } from './storage';

// The best for `key`, written as a run finishes with a better score.
export function useBestScore(key: string, score: number, finished: boolean): number {
  // `finished` is a dependency because the stored best can change with it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stored = useMemo(() => readBestScore(key), [key, finished]);
  useEffect(() => {
    if (finished && score > readBestScore(key)) writeBestScore(key, score);
  }, [key, score, finished]);
  return finished ? Math.max(stored, score) : stored;
}
