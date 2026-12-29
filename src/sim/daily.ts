import { OPENING } from '../content/opening';
import { applyAction } from './actions';
import { hashText } from './intmath';
import { seedStream } from './rng';
import { newGame, type GameState } from './state';

/** Daily Rush 1 is this day; one number a day after it, the same for everyone. */
export const DAILY_EPOCH = { year: 2026, month: 12, day: 1 } as const;

export type DailyTwist = 'none' | 'secondWok' | 'quickHands' | 'auntieStepsIn' | 'kopiBreak';
export const DAILY_TWISTS: readonly DailyTwist[] = ['none', 'secondWok', 'quickHands', 'auntieStepsIn', 'kopiBreak'];

/** Days since 1 March 0000 in the proleptic Gregorian calendar; month is 1 to 12. */
function dayCount(year: number, month: number, day: number): number {
  const y = month <= 2 ? year - 1 : year;
  const m = month <= 2 ? month + 9 : month - 3;
  return 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + Math.floor((153 * m + 2) / 5) + day - 1;
}

/** The Daily Rush number for a calendar date in the player's own time zone; month is 1 to 12. */
export function dailyNumber(year: number, month: number, day: number): number {
  const e = DAILY_EPOCH;
  return dayCount(year, month, day) - dayCount(e.year, e.month, e.day) + 1;
}

export interface Daily {
  readonly n: number;
  readonly dish: string;
  readonly twist: DailyTwist;
}

/** The dish of the day and the day's twist, from the number alone. */
export function dailyFor(n: number): Daily {
  const h = hashText(`daily/${n}`);
  return { n, dish: OPENING.dishes[h % OPENING.dishes.length]!, twist: DAILY_TWISTS[Math.floor(h / 97) % DAILY_TWISTS.length]! };
}

/** A stall set up for the day's rush: same dish, same customers and same twist for every player. */
export function dailyState(d: Daily): GameState {
  const opened = applyAction(newGame('2015', `daily-${d.n}`), { type: 'openRun', dish: d.dish });
  if (!opened.ok) throw new Error(opened.error);
  const s = opened.state;
  const base: GameState = { ...s, rng: { ...s.rng, rushes: seedStream(`daily-${d.n}`, 'rushes') } };
  if (d.twist === 'secondWok' || d.twist === 'quickHands') return { ...base, tricks: { ...base.tricks, owned: [{ id: d.twist, level: 1 }] } };
  if (d.twist === 'auntieStepsIn' || d.twist === 'kopiBreak') return { ...base, tickets: { ...base.tickets, armed: d.twist } };
  return base;
}

export interface DailyResult {
  readonly stars: number;
  readonly served: number;
  readonly bestStreak: number;
}

/** The share line, for example "Hawker Empire Daily Rush 41 ⭐⭐⭐ 38 served, best streak 24 🔥". */
export function shareText(n: number, r: DailyResult): string {
  const stars = r.stars > 0 ? '⭐'.repeat(r.stars) : '☆';
  return `Hawker Empire Daily Rush ${n} ${stars} ${r.served} served, best streak ${r.bestStreak} 🔥`;
}
