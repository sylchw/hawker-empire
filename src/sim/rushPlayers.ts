import { RUSH } from '../content/lunchRush';
import { divRound } from './intmath';
import { Stream, type StreamState } from './rng';
import { START_RUN, tapRun, type RushOrder, type RushSetup, type RushTap } from './lunchRush';

export interface Tapper {
  /** Mean time from one customer to the next first tap. */
  readonly timeMs: number;
  /** Chance of tapping a wrong plate first, in whole percent. */
  readonly wrongPct: number;
  /** Mean time between the taps of a big order. */
  readonly repeatMs: number;
}

export type TapperId = 'beginner' | 'slow' | 'typical' | 'fast' | 'expert' | 'perfect' | 'relaxed';

/** The players from the Expected results table in game_design.md. */
export const TAPPERS: Readonly<Record<TapperId, Tapper>> = {
  beginner: { timeMs: 1000, wrongPct: 10, repeatMs: 260 },
  slow: { timeMs: 800, wrongPct: 7, repeatMs: 230 },
  typical: { timeMs: 600, wrongPct: 5, repeatMs: 190 },
  fast: { timeMs: 450, wrongPct: 4, repeatMs: 150 },
  expert: { timeMs: 350, wrongPct: 2, repeatMs: 130 },
  perfect: { timeMs: 350, wrongPct: 0, repeatMs: 130 },
  relaxed: { timeMs: 900, wrongPct: 3, repeatMs: 250 },
};

/** Time per customer varies by 25% and repeat taps by 15%. */
const vary = (stream: Stream, base: number, pct: number): number => divRound(base * (100 - pct + stream.below(2 * pct + 1)), 100);

/** A tap list for a player who always reads the front customer, built tap by tap against the real rules. */
export function tapRush(tapper: Tapper, setup: RushSetup, orders: readonly RushOrder[], seed: StreamState): RushTap[] {
  const stream = new Stream(seed);
  const taps: RushTap[] = [];
  let run = START_RUN;
  let at = 0;
  const push = (plate: number, ms: number): boolean => {
    const last = taps[taps.length - 1];
    const when = last ? Math.max(ms, last.ms + RUSH.minTapGapMs) : Math.max(ms, 0);
    if (when >= setup.durationMs) return false;
    const tap = { plate, ms: when };
    taps.push(tap);
    run = tapRun(setup, orders, run, tap).run;
    at = when;
    return true;
  };
  for (;;) {
    const order = orders[run.index];
    if (!order) break;
    const wrong = setup.plates > 1 && stream.chance(tapper.wrongPct);
    let when = at + vary(stream, tapper.timeMs, 25);
    if (wrong) {
      if (!push((order.plate + 1 + stream.below(setup.plates - 1)) % setup.plates, when)) break;
      when = at + setup.lockMs + vary(stream, tapper.timeMs, 25);
    }
    if (!push(order.plate, when)) break;
    if (order.big) {
      let more = true;
      for (let i = 1; i < setup.bigTaps && more; i++) more = push(order.plate, at + vary(stream, tapper.repeatMs, 15));
      if (!more) break;
    }
  }
  return taps;
}
