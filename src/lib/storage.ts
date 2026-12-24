// Best-effort localStorage wrapper.
//
// Every entry point swallows its own errors and falls back to "nothing was
// persisted". localStorage can throw rather than return in several ordinary
// situations - Safari private browsing, a full quota, storage disabled by
// policy, or a non-browser context with no window at all - and none of those
// are worth crashing a drill over. Persistence here is a convenience, so the
// app must behave exactly as it did before when storage is unavailable.

const NAMESPACE = 'nauticalmaster';

export function namespaced(key: string): string {
  return `${NAMESPACE}:${key}`;
}

// Accessing window.localStorage is itself throwable, so it stays inside try.
function getStorage(kind: 'localStorage' | 'sessionStorage' = 'localStorage'): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window[kind] ?? null;
  } catch {
    return null;
  }
}

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const storage = getStorage();
    if (!storage) return fallback;
    const raw = storage.getItem(namespaced(key));
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    // Unreadable or malformed - treat it as absent rather than propagating.
    return fallback;
  }
}

// Returns whether the value was stored. Callers that only want best effort
// (prefs, best scores) can ignore it; the progress ledger reports a failure.
export function writeJSON(key: string, value: unknown): boolean {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(namespaced(key), JSON.stringify(value));
    return true;
  } catch {
    // Quota exceeded or storage disabled.
    return false;
  }
}

// This tab only, and gone when it closes: the quiz paper in progress. null
// clears it, and nothing stored or unreadable reads as null.
export function readSession(key: string): unknown {
  try {
    return JSON.parse(getStorage('sessionStorage')?.getItem(namespaced(key)) ?? 'null');
  } catch {
    return null;
  }
}

export function writeSession(key: string, value: unknown): void {
  try {
    const storage = getStorage('sessionStorage');
    if (value === null) storage?.removeItem(namespaced(key));
    else storage?.setItem(namespaced(key), JSON.stringify(value));
  } catch {
    // Full or blocked: it still works until a reload.
  }
}

// Raw access for the progress ledger, which must see an unparseable value
// (to back it up) rather than have it read as absent. `undefined` means
// storage itself is unavailable; `null` means nothing is stored.
export function readRaw(key: string): string | null | undefined {
  try {
    const storage = getStorage();
    if (!storage) return undefined;
    return storage.getItem(namespaced(key));
  } catch {
    return undefined;
  }
}

export function writeRaw(key: string, value: string): boolean {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(namespaced(key), value);
    return true;
  } catch {
    return false;
  }
}

export function removeRaw(key: string): void {
  try {
    getStorage()?.removeItem(namespaced(key));
  } catch {
    // Nothing to do.
  }
}

// Un-namespaced keys that start with `prefix`.
export function keysWithPrefix(prefix: string): string[] {
  try {
    const storage = getStorage();
    if (!storage) return [];
    const full = namespaced(prefix);
    const out: string[] = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && k.startsWith(full)) out.push(k.slice(NAMESPACE.length + 1));
    }
    return out;
  } catch {
    return [];
  }
}

// Key scheme: nauticalmaster:best:<drillId>[:<dimension>...]
//
// The dimensions are whatever makes two bests unrelated within a drill, so a
// Day Shapes exam best cannot overwrite an All-COLREGS exam best. Callers pass
// their own, which keeps this helper from needing to know any drill's shape.
export function bestScoreKey(drillId: string, ...dimensions: string[]): string {
  return ['best', drillId, ...dimensions].join(':');
}

// A persisted best is only trusted if it still looks like a score - anything
// else (hand-edited storage, an older shape) reads as "no best yet".
export function readBestScore(key: string): number {
  const value = readJSON<unknown>(key, 0);
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0;
  return Math.floor(value);
}

export function writeBestScore(key: string, score: number): void {
  writeJSON(key, score);
}
