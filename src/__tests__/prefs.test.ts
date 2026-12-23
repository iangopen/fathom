import { describe, it, expect, beforeEach } from 'vitest';

// Same stub as the ledger test: src/lib/storage treats a missing
// window.localStorage as "nothing was persisted", which is exactly the
// first-run case here, so the stub is what lets the *stored* cases be checked
// at all.
const store = new Map<string, string>();

const localStorageStub = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() {
    return store.size;
  },
} as unknown as Storage;

(globalThis as { window?: unknown }).window = { localStorage: localStorageStub };

const KEY = 'nauticalmaster:charttable:prefs';

const { readPrefs, DEFAULT_PREFS } = await import('../lib/prefs');

describe('the default lighting', () => {
  beforeEach(() => store.clear());

  it('opens at the night helm when nothing has been chosen', () => {
    expect(DEFAULT_PREFS.theme).toBe('dark');
    expect(readPrefs().theme).toBe('dark');
  });

  it('respects a light theme that was chosen explicitly', () => {
    store.set(KEY, JSON.stringify({ ...DEFAULT_PREFS, theme: 'light' }));
    expect(readPrefs().theme).toBe('light');
  });

  it('keeps an explicit dark choice too', () => {
    store.set(KEY, JSON.stringify({ ...DEFAULT_PREFS, theme: 'dark' }));
    expect(readPrefs().theme).toBe('dark');
  });

  // Prefs written before the theme existed, or hand-edited nonsense: never
  // chosen, so the default applies rather than the old light fallback.
  it('treats prefs with no theme at all as never chosen', () => {
    store.set(KEY, JSON.stringify({ colorblind: true }));
    const prefs = readPrefs();
    expect(prefs.theme).toBe('dark');
    expect(prefs.colorblind).toBe(true);
  });

  it('leaves the other preferences alone', () => {
    store.set(KEY, JSON.stringify({ theme: 'light', showCitations: false, haptics: true }));
    const prefs = readPrefs();
    expect(prefs.showCitations).toBe(false);
    expect(prefs.haptics).toBe(true);
  });
});

describe('the drawing descriptions setting', () => {
  beforeEach(() => store.clear());

  it('is off when nothing has been chosen', () => {
    expect(DEFAULT_PREFS.showDescriptions).toBe(false);
    expect(readPrefs().showDescriptions).toBe(false);
  });

  it('reads back on only when it was stored as true', () => {
    store.set(KEY, JSON.stringify({ ...DEFAULT_PREFS, showDescriptions: true }));
    expect(readPrefs().showDescriptions).toBe(true);
    store.set(KEY, JSON.stringify({ ...DEFAULT_PREFS, showDescriptions: 'yes' }));
    expect(readPrefs().showDescriptions).toBe(false);
  });
});

describe('the Preparing for choice', () => {
  beforeEach(() => store.clear());

  it('is All topics until one is chosen', () => {
    expect(DEFAULT_PREFS.competition).toBe('all');
    expect(readPrefs().competition).toBe('all');
    store.set(KEY, JSON.stringify({ theme: 'light' }));
    expect(readPrefs().competition).toBe('all');
  });

  it('reads back a known choice and nothing else', () => {
    for (const competition of ['amr', 'rendezvous', 'all']) {
      store.set(KEY, JSON.stringify({ ...DEFAULT_PREFS, competition }));
      expect(readPrefs().competition).toBe(competition);
    }
    for (const competition of ['AMR', 'constructor', 7, null, { id: 'amr' }]) {
      store.set(KEY, JSON.stringify({ ...DEFAULT_PREFS, competition }));
      expect(readPrefs().competition).toBe('all');
    }
  });
});

// Stored before the games kept their settings together, and still honoured.
describe('the old semaphore preferences', () => {
  beforeEach(() => store.clear());

  it('show the chart unless it was turned off', () => {
    expect(readPrefs().games.semaphore.chart).toBe('chart');
    for (const [stored, read] of [[false, false], [true, true], ['no', true], [0, true], [null, true]]) {
      store.set(KEY, JSON.stringify({ theme: 'light', showSemaphoreChart: stored }));
      expect(readPrefs().games.semaphore.chart).toBe(read ? 'chart' : 'nochart');
    }
  });

  it('take a listed pace and nothing else', () => {
    for (const [stored, read] of [[40, 40], [0, 20], [-5, 20], ['40', 20], [1e9, 20], [null, 20]]) {
      store.set(KEY, JSON.stringify({ theme: 'light', semaphorePace: stored }));
      expect(readPrefs().games.semaphore.pace).toBe(String(read));
    }
  });
});
