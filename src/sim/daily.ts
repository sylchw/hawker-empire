import { OPENING } from '../content/opening';
import { applyAction } from './actions';
import { hashText } from './intmath';
import { seedStream } from './rng';
import { newGame, type GameState } from './state';

/** Daily Rush 1 is this day; one number a day after it, the same for everyone. */
export const DAILY_EPOCH_UTC = Date.UTC(2026, 11, 1);
const DAY_MS = 86_400_000;

export type DailyTwist = 'none' | 'secondWok' | 'quickHands' | 'auntieStepsIn' | 'kopiBreak';
export const DAILY_TWISTS: readonly DailyTwist[] = ['none', 'secondWok', 'quickHands', 'auntieStepsIn', 'kopiBreak'];

/** The Daily Rush number for a calendar date, read in the player's own time zone. */
export function dailyNumber(date: Date): number {
  const local = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((local - DAILY_EPOCH_UTC) / DAY_MS) + 1;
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
