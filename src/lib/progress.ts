import { keysWithPrefix, namespaced, readRaw, removeRaw, writeRaw } from './storage';
import { resolveQuestionId } from '../drills/colregs/idAliases';

// The answer ledger.
//
// The design shows mastery percentages, a drilled total and a day streak on
// the hub. Those are real numbers here rather than decoration: every answered
// question is recorded, and the figures are derived from that record. A fresh
// install therefore reads 0% / 0 / 0 rather than showing invented progress.
//
// Storage goes through ../../lib/storage, so it inherits that module's
// swallow-everything behaviour: if localStorage is unavailable the drill still
// runs, it just forgets between sessions.

const STORAGE_KEY = 'charttable:progress';

export interface CategoryProgress {
  answered: number;
  correct: number;
  // Epoch ms of the last answer in this category, or 0 if never drilled.
  last: number;
}

// Per-question (or per-compass-point) tallies. This is the grain the weak-spot
// list needs: a category mastery of 62% says nothing about WHICH questions are
// costing it. Kept deliberately thin - two counters, no timestamps, no answer
// history - because the only question asked of it is "how often is this one
// wrong".
export interface ItemProgress {
  answered: number;
  correct: number;
}

export interface Progress {
  cats: Record<string, CategoryProgress>;
  // Keyed by question id for the written bank ('nl-01'), and by
  // '<type>:<abbr>' for compass points - see itemIdForPoint in ./syllabus.
  items: Record<string, ItemProgress>;
  // ISO yyyy-mm-dd for each day the user answered anything, most recent last.
  days: string[];
}

const EMPTY: Progress = { cats: {}, items: {}, days: [] };

// A tally is only trusted if its counts could have been written by
// recordAnswer: whole, non-negative, and never more right than answered.
function isTally(c: Record<string, unknown>): boolean {
  const { answered, correct } = c;
  return (
    Number.isSafeInteger(answered) &&
    Number.isSafeInteger(correct) &&
    (correct as number) >= 0 &&
    (correct as number) <= (answered as number)
  );
}

function isCategoryProgress(v: unknown): v is CategoryProgress {
  if (typeof v !== 'object' || v === null) return false;
  const c = v as Record<string, unknown>;
  return isTally(c) && typeof c.last === 'number' && Number.isFinite(c.last);
}

function isItemProgress(v: unknown): v is ItemProgress {
  if (typeof v !== 'object' || v === null) return false;
  return isTally(v as Record<string, unknown>);
}

// JSON.parse makes "__proto__" an ordinary own key, but assigning it back
// onto a plain object replaces that object's prototype. Stored data is
// hand-editable, so these keys are never copied (security report S-07).
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// Hand-edited or older-shaped storage reads as "no progress" rather than
// crashing a render deep in the hub. A ledger written before per-item tallies
// existed simply has no `items` key, and reads back with an empty one - the
// category figures it does carry survive untouched.
//
// Records for ids the app does not recognise are KEPT if well-formed: a
// downgrade, or an alias added later, can still recover them. A category tally
// whose counts are sound but whose `last` is missing or broken is repaired to
// last: 0 rather than dropped. Hostile or impossible values are still rejected
// (S-07). `lossy` says whether anything stored was dropped or repaired, so the
// writer backs the raw value up before replacing it (F-09).
function coerceReporting(raw: unknown): { progress: Progress; lossy: boolean } {
  if (typeof raw !== 'object' || raw === null) return { progress: EMPTY, lossy: raw !== null };
  const r = raw as Record<string, unknown>;
  let lossy = false;
  const cats: Record<string, CategoryProgress> = {};
  if (typeof r.cats === 'object' && r.cats !== null) {
    for (const [id, value] of Object.entries(r.cats as Record<string, unknown>)) {
      if (UNSAFE_KEYS.has(id)) {
        lossy = true;
      } else if (isCategoryProgress(value)) {
        cats[id] = value;
      } else if (typeof value === 'object' && value !== null && isTally(value as Record<string, unknown>)) {
        const v = value as { answered: number; correct: number };
        cats[id] = { answered: v.answered, correct: v.correct, last: 0 };
        lossy = true;
      } else {
        lossy = true;
      }
    }
  } else if (r.cats !== undefined) {
    lossy = true;
  }
  const items: Record<string, ItemProgress> = {};
  if (typeof r.items === 'object' && r.items !== null) {
    for (const [id, value] of Object.entries(r.items as Record<string, unknown>)) {
      if (!UNSAFE_KEYS.has(id) && isItemProgress(value)) items[id] = value;
      else lossy = true;
    }
  } else if (r.items !== undefined) {
    lossy = true;
  }
  let days: string[] = [];
  if (Array.isArray(r.days)) {
    days = r.days.filter((d): d is string => typeof d === 'string');
    if (days.length !== r.days.length) lossy = true;
  } else if (r.days !== undefined) {
    lossy = true;
  }
  return { progress: { cats, items, days }, lossy };
}

function coerce(raw: unknown): Progress {
  return coerceReporting(raw).progress;
}

// ── Backups and save failures (F-09) ─────────────────────────────────────
//
// Before a stored ledger is replaced by one that does not carry all of it -
// unparseable, partly dropped or repaired, or an older/newer version - its raw
// string is copied to `charttable:progress:backup:<ISO time>`. At most
// MAX_BACKUPS are kept, oldest removed first. If the backup cannot be written,
// the ledger is NOT overwritten: the answer is lost for this session, the
// history is not.

// Cross-tab: every write re-reads storage first (recordAnswer), and the app
// re-reads the ledger when another tab changes it. `key === null` is a
// storage.clear() from elsewhere.
export function isLedgerStorageEvent(e: StorageEvent): boolean {
  return e.key === null || e.key === namespaced(STORAGE_KEY);
}

export const BACKUP_PREFIX = `${STORAGE_KEY}:backup:`;
export const MAX_BACKUPS = 3;

function backupKeys(): string[] {
  return keysWithPrefix(BACKUP_PREFIX).sort();
}

function backup(raw: string, now: number): boolean {
  const keys = backupKeys();
  const newest = keys[keys.length - 1];
  if (newest && readRaw(newest) === raw) return true;
  let key = `${BACKUP_PREFIX}${new Date(now).toISOString()}`;
  for (let n = 1; keys.includes(key); n += 1) key = `${BACKUP_PREFIX}${new Date(now).toISOString()}-${n}`;
  if (!writeRaw(key, raw)) return false;
  const all = backupKeys();
  for (const old of all.slice(0, Math.max(0, all.length - MAX_BACKUPS))) removeRaw(old);
  return true;
}

// Whether the last attempt to save the ledger failed (quota, blocked
// storage). The app shows a calm notice, once per session, while it is true.
let saveFailed = false;
const saveListeners = new Set<(failed: boolean) => void>();

export function ledgerSaveFailed(): boolean {
  return saveFailed;
}

export function subscribeLedgerSave(fn: (failed: boolean) => void): () => void {
  saveListeners.add(fn);
  return () => {
    saveListeners.delete(fn);
  };
}

function reportSave(ok: boolean): void {
  if (saveFailed === !ok) return;
  saveFailed = !ok;
  for (const fn of saveListeners) fn(saveFailed);
}

// ── Versions and migrations ──────────────────────────────────────────────
//
// The stored ledger carries `version`. A ledger with none is version 0 (every
// ledger written before 2026-12-19). On read, MIGRATIONS[v] takes a version-v
// ledger to v+1, each in order, once; the result is written back stamped with
// LEDGER_VERSION, and the stored version only advances if that write
// succeeds. A failed write leaves the old ledger and its old version in
// place, so the same migrations run again next time from the same input -
// every migration must therefore be a pure function of the raw ledger.
//
// To add a migration: append a function to MIGRATIONS (never edit or reorder
// a shipped one), bump LEDGER_VERSION to MIGRATIONS.length, and add a test
// that seeds the previous version. Migrations see the RAW parsed object, before
// coerce(), so they must tolerate anything.

export type RawLedger = Record<string, unknown>;

export const MIGRATIONS: ReadonlyArray<(ledger: RawLedger) => RawLedger> = [
  // 0 -> 1: introduces the version field; the shape is unchanged.
  (ledger) => ledger,
  // 1 -> 2: history on retired question ids moves onto their replacements
  // (ID_ALIASES in drills/colregs/idAliases; audit F-01).
  (ledger) => mergeAliasedItems(ledger),
];

export const LEDGER_VERSION = MIGRATIONS.length;

function lastOf(v: unknown): number {
  const last = (v as { last?: unknown } | undefined)?.last;
  return typeof last === 'number' && Number.isFinite(last) ? last : 0;
}

// Folds each retired id's tally into the id that replaced it: answered and
// correct summed, the later last-seen time kept if either carries one. A
// record that is not a well-formed tally, or whose target is not, is left
// under its own id untouched - never dropped. Pure and idempotent: it is
// migration 2, and load() also runs it on every read, so a record written
// under a retired id after the migration (an old tab, a downgrade, an alias
// added later) is folded in too.
export function mergeAliasedItems(ledger: RawLedger): RawLedger {
  const src = ledger.items;
  if (typeof src !== 'object' || src === null || Array.isArray(src)) return ledger;
  const entries = Object.entries(src as Record<string, unknown>).filter(([id]) => !UNSAFE_KEYS.has(id));
  if (!entries.some(([id]) => resolveQuestionId(id) !== id)) return ledger;
  const out: Record<string, unknown> = {};
  for (const [id, v] of entries) if (resolveQuestionId(id) === id) out[id] = v;
  for (const [id, v] of entries) {
    const target = resolveQuestionId(id);
    if (target === id) continue;
    const cur: unknown = out[target];
    const base: ItemProgress | null =
      cur === undefined ? { answered: 0, correct: 0 } : isItemProgress(cur) ? cur : null;
    if (isItemProgress(v) && base) {
      const merged: ItemProgress & { last?: number } = {
        answered: base.answered + v.answered,
        correct: base.correct + v.correct,
      };
      const last = Math.max(lastOf(v), lastOf(cur));
      if (last > 0) merged.last = last;
      out[target] = merged;
    } else {
      out[id] = v;
    }
  }
  return { ...ledger, items: out };
}

function storedVersion(raw: RawLedger): number {
  const v = raw.version;
  return Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : 0;
}

export function migrate(raw: RawLedger): RawLedger {
  let cur = raw;
  for (let v = storedVersion(raw); v < LEDGER_VERSION; v += 1) cur = MIGRATIONS[v](cur);
  return cur;
}

interface Loaded {
  progress: Progress;
  // The stored string exactly as read; null when nothing is stored, undefined
  // when storage itself is unavailable.
  raw: string | null | undefined;
  version: number;
  // Whether `progress` leaves out or changes anything in `raw`.
  lossy: boolean;
}

function load(): Loaded {
  const raw = readRaw(STORAGE_KEY);
  if (raw === null || raw === undefined) {
    return { progress: EMPTY, raw, version: LEDGER_VERSION, lossy: false };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // Unparseable: nothing to migrate, so a read leaves it alone (version
    // reads as current). The next answer backs it up, then replaces it.
    return { progress: EMPTY, raw, version: LEDGER_VERSION, lossy: true };
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { progress: EMPTY, raw, version: LEDGER_VERSION, lossy: true };
  }
  const obj = parsed as RawLedger;
  const { progress, lossy } = coerceReporting(mergeAliasedItems(migrate(obj)));
  return { progress, raw, version: storedVersion(obj), lossy };
}

function serialise(p: Progress): string {
  return JSON.stringify({ version: LEDGER_VERSION, cats: p.cats, items: p.items, days: p.days });
}

// Writes `next` over whatever `loaded` read, backing that up first when the
// new ledger would not carry all of it. Returns whether it was stored, and
// reports the outcome for the save-failure notice.
function persist(next: Progress, loaded: Loaded | null, now = Date.now()): boolean {
  const needsBackup =
    loaded !== null &&
    typeof loaded.raw === 'string' &&
    (loaded.lossy || loaded.version !== LEDGER_VERSION);
  if (needsBackup && !backup(loaded.raw as string, now)) {
    reportSave(false);
    return false;
  }
  const ok = writeRaw(STORAGE_KEY, serialise(next));
  reportSave(ok);
  return ok;
}

export function readProgress(): Progress {
  const loaded = load();
  // An older ledger is written back migrated, once; if the write fails the
  // stored version stays where it was and this runs again next time.
  if (typeof loaded.raw === 'string' && loaded.version < LEDGER_VERSION) persist(loaded.progress, loaded);
  return loaded.progress;
}

// A deliberate reset ("Cannot be undone" in Settings): no backup is taken.
export function clearProgress(): void {
  persist(EMPTY, null);
}

function isoDay(ms: number): string {
  const d = new Date(ms);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

// Records one answered question and returns the updated progress, so a caller
// can hand the new value straight to setState without re-reading storage.
//
// `itemId` is optional: a caller that has no stable id for what it just asked
// still gets its category tally updated, it just contributes nothing to the
// weak-spot list.
export function recordAnswer(
  categoryId: string,
  correct: boolean,
  itemId: string | null = null,
  now = Date.now()
): Progress {
  // Re-read immediately before writing, never from a cached copy: another tab
  // may have recorded answers since this one last looked (see ledgerSafety).
  const loaded = load();
  const prev = loaded.progress;
  const cur = prev.cats[categoryId] ?? { answered: 0, correct: 0, last: 0 };
  const items = { ...prev.items };
  if (itemId) {
    const item = items[itemId] ?? { answered: 0, correct: 0 };
    items[itemId] = {
      answered: item.answered + 1,
      correct: item.correct + (correct ? 1 : 0),
    };
  }
  const next: Progress = {
    cats: {
      ...prev.cats,
      [categoryId]: {
        answered: cur.answered + 1,
        correct: cur.correct + (correct ? 1 : 0),
        last: now,
      },
    },
    items,
    days: prev.days,
  };

  const today = isoDay(now);
  if (next.days[next.days.length - 1] !== today) {
    // Keep the tail bounded - a streak only ever reads backwards from today,
    // so unbounded history earns nothing.
    next.days = [...next.days, today].slice(-400);
  }

  persist(next, loaded, now);
  return next;
}

export function masteryPct(p: Progress, categoryId: string): number {
  const c = p.cats[categoryId];
  if (!c || c.answered === 0) return 0;
  return Math.round((c.correct / c.answered) * 100);
}

// Mastery over a set of items: every answer recorded against any of them,
// read from the per-item tallies. This is what a card's bar shows, so the bar
// and the weak-spot list are always about the same questions. The ids are
// de-duplicated, so an id listed twice can never be counted twice in one bar.
// `null` means none of them has been answered yet - the caller decides what
// that reads as.
export function itemsMasteryPct(p: Progress, itemIds: readonly string[]): number | null {
  let answered = 0;
  let correct = 0;
  for (const id of new Set(itemIds)) {
    const item = p.items[id];
    if (!item) continue;
    answered += item.answered;
    correct += item.correct;
  }
  if (answered === 0) return null;
  return Math.round((correct / answered) * 100);
}

export function overallPct(p: Progress): number {
  let answered = 0;
  let correct = 0;
  for (const c of Object.values(p.cats)) {
    answered += c.answered;
    correct += c.correct;
  }
  if (answered === 0) return 0;
  return Math.round((correct / answered) * 100);
}

export function totalAnswered(p: Progress): number {
  return Object.values(p.cats).reduce((n, c) => n + c.answered, 0);
}

// Consecutive days ending today or yesterday. Counting yesterday as alive
// means the streak does not vanish at midnight before the day is used.
export function streakDays(p: Progress, now = Date.now()): number {
  if (p.days.length === 0) return 0;
  const seen = new Set(p.days);
  const dayMs = 86_400_000;

  let cursor = now;
  if (!seen.has(isoDay(cursor))) {
    cursor -= dayMs;
    if (!seen.has(isoDay(cursor))) return 0;
  }

  let n = 0;
  while (seen.has(isoDay(cursor))) {
    n += 1;
    cursor -= dayMs;
  }
  return n;
}

// "2 d", "today", or an em dash when the category has never been drilled.
export function lastDrilledLabel(p: Progress, categoryId: string, now = Date.now()): string {
  const c = p.cats[categoryId];
  if (!c || c.last === 0) return '—';
  const days = Math.floor((now - c.last) / 86_400_000);
  if (days <= 0) return 'today';
  return `${days} d`;
}

// ── Weak spots ───────────────────────────────────────────────────────────
//
// "What am I missing in this category", read straight off the per-item
// tallies. Two rules keep the list honest rather than merely noisy:
//
//   * an item needs at least WEAK_MIN_ATTEMPTS answers before it can appear,
//     so one unlucky first guess is not reported as a 0% weak spot; and
//   * an item answered right every time is never a weak spot, however few
//     times it has been seen.
//
// Everything below takes the category's item ids from the caller. The ledger
// does not know which questions belong to which category - ./syllabus does -
// and keeping it that way means the ledger never has to be migrated when the
// bank grows.

export const WEAK_MIN_ATTEMPTS = 2;

export interface WeakSpot {
  id: string;
  answered: number;
  correct: number;
  // Accuracy, 0-100, rounded.
  pct: number;
}

export function itemPct(item: ItemProgress): number {
  if (item.answered === 0) return 0;
  return Math.round((item.correct / item.answered) * 100);
}

// Total answers recorded against this set of items. What the "not enough
// history yet" state is decided on.
export function itemsAnswered(p: Progress, itemIds: readonly string[]): number {
  return itemIds.reduce((n, id) => n + (p.items[id]?.answered ?? 0), 0);
}

// The lowest-accuracy items in a category, worst first. Ties break towards the
// one answered most often, which is the one there is most evidence about.
export function weakSpots(
  p: Progress,
  itemIds: readonly string[],
  limit = 5
): WeakSpot[] {
  const spots: WeakSpot[] = [];
  for (const id of itemIds) {
    const item = p.items[id];
    if (!item || item.answered < WEAK_MIN_ATTEMPTS) continue;
    if (item.correct === item.answered) continue;
    spots.push({ id, answered: item.answered, correct: item.correct, pct: itemPct(item) });
  }
  spots.sort((a, b) => a.pct - b.pct || b.answered - a.answered);
  return spots.slice(0, limit);
}

// The queue filter behind "focus on weak spots": missed more often than got
// right. Deliberately stricter than `weakSpots` above, which is a report and
// so includes anything imperfect - this one decides what to re-drill, and a
// question answered 4 out of 5 does not need re-drilling.
export function isWeakItem(p: Progress, itemId: string): boolean {
  const item = p.items[itemId];
  if (!item || item.answered < WEAK_MIN_ATTEMPTS) return false;
  return item.correct * 2 < item.answered;
}
