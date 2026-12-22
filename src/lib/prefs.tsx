import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CompetitionChoice, isCompetitionChoice } from './competitions';
import { DEFAULT_PACE, PACES } from '../drills/semaphore/table';
import { ThemeName } from './theme';
import { readJSON, writeJSON } from './storage';

// App-wide display preferences. These used to be the Chart Table drill's own
// prefs; the chart table is the whole site's design now, so they are read once
// at the root and handed down rather than being re-read per drill.
//
// The storage key keeps its original `charttable:` name, in the same spirit as
// the `nauticalmaster` namespace in ./storage - a rename would silently reset
// the preferences of anyone who has already set them.
const PREFS_KEY = 'charttable:prefs';

export const EXAM_LENGTHS = [5, 10, 15, 20, 25];
export const DEFAULT_EXAM_LENGTH = 10;

export interface Prefs {
  theme: ThemeName;
  colorblind: boolean;
  haptics: boolean;
  showCitations: boolean;
  // Opens every drawing's written description under it - see VisualPanel.
  // Off by default: the descriptions are always there for screen readers, and
  // each drawing has its own Describe button for anyone who wants one.
  showDescriptions: boolean;
  examLength: number;
  // The Mastery page's "Preparing for" switch. It narrows what is asked and
  // counted (poolFor in ./syllabus) and never touches the ledger.
  competition: CompetitionChoice;
  // The semaphore chart beside the game. On by default, because AMR T-19 puts
  // one in front of the team; off is practice from memory.
  showSemaphoreChart: boolean;
  // How fast the semaphore figure signals, in letters a minute.
  semaphorePace: number;
}

// Night helm is the default lighting. A chart table is read at the wheel more
// often than at a desk, so the app opens dark unless someone has said
// otherwise - see readPrefs, which only falls back to this for a preference
// that was never expressed.
export const DEFAULT_PREFS: Prefs = {
  theme: 'dark',
  colorblind: false,
  haptics: false,
  showCitations: true,
  showDescriptions: false,
  examLength: DEFAULT_EXAM_LENGTH,
  competition: 'all',
  showSemaphoreChart: true,
  semaphorePace: DEFAULT_PACE,
};

// Hand-edited or older-shaped storage reads as the default rather than
// crashing the root render.
export function readPrefs(): Prefs {
  const raw = readJSON<unknown>(PREFS_KEY, DEFAULT_PREFS);
  if (typeof raw !== 'object' || raw === null) return DEFAULT_PREFS;
  const r = raw as Record<string, unknown>;
  return {
    // Only an explicitly stored theme wins over the default. Anything else -
    // no key at all, or a value from a shape we no longer write - is "never
    // chosen", and gets the default rather than being pinned to light.
    theme: r.theme === 'light' || r.theme === 'dark' ? r.theme : DEFAULT_PREFS.theme,
    colorblind: r.colorblind === true,
    haptics: r.haptics === true,
    showCitations: r.showCitations !== false,
    showDescriptions: r.showDescriptions === true,
    examLength:
      typeof r.examLength === 'number' && EXAM_LENGTHS.includes(r.examLength)
        ? r.examLength
        : DEFAULT_EXAM_LENGTH,
    competition: isCompetitionChoice(r.competition) ? r.competition : DEFAULT_PREFS.competition,
    showSemaphoreChart: r.showSemaphoreChart !== false,
    semaphorePace:
      typeof r.semaphorePace === 'number' && PACES.includes(r.semaphorePace)
        ? r.semaphorePace
        : DEFAULT_PACE,
  };
}

interface PrefsValue {
  prefs: Prefs;
  savePrefs: (next: Prefs) => void;
}

// Defaults rather than a null check, so a component rendered outside the
// provider (a test, a Storybook-style harness) still renders correctly instead
// of throwing.
const PrefsContext = createContext<PrefsValue>({
  prefs: DEFAULT_PREFS,
  savePrefs: () => undefined,
});

export const PrefsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prefs, setPrefs] = useState<Prefs>(readPrefs);

  const savePrefs = useCallback((next: Prefs) => {
    setPrefs(next);
    writeJSON(PREFS_KEY, next);
  }, []);

  const value = useMemo(() => ({ prefs, savePrefs }), [prefs, savePrefs]);
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
};

export function usePrefs(): PrefsValue {
  return useContext(PrefsContext);
}
