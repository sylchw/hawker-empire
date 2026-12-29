import type { DailyResult } from '../sim/daily';
import type { KeyValueStore } from './store';

export const DAILY_KEY = 'he.daily';

/** Days played and each counted result; only the day's own rush is counted, once. */
export interface DailyRecord {
  readonly results: Readonly<Record<string, DailyResult>>;
}

export function loadDaily(store: KeyValueStore): DailyRecord {
  const r = store.get(DAILY_KEY);
  if (!r.ok || r.value === null) return { results: {} };
  try {
    const v = JSON.parse(r.value) as unknown;
    if (v && typeof v === 'object' && 'results' in v && v.results && typeof v.results === 'object') return { results: v.results as Record<string, DailyResult> };
  } catch {
    // A damaged record starts fresh.
  }
  return { results: {} };
}

export const daysPlayed = (rec: DailyRecord): number => Object.keys(rec.results).length;

/** Counts a result only for today's number and only the first time; any other play is practice. */
export function recordDaily(store: KeyValueStore, rec: DailyRecord, n: number, today: number, result: DailyResult): { readonly counted: boolean; readonly rec: DailyRecord } {
  if (n !== today || rec.results[String(n)]) return { counted: false, rec };
  const next = { results: { ...rec.results, [String(n)]: result } };
  return { counted: store.set(DAILY_KEY, JSON.stringify(next)).ok, rec: next };
}
