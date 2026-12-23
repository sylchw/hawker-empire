import { MAX_FRAME_MS, MONTH_MS, SPEED_FACTOR } from '../content/timing';

export type RunSpeed = keyof typeof SPEED_FACTOR;
export type Speed = 'paused' | RunSpeed;

export interface ClockStep {
  readonly elapsedMs: number;
  readonly months: 0 | 1;
}

/** Adds real time to the month timer; at most one month end per call. */
export function advance(elapsedMs: number, speed: Speed, deltaMs: number, blocked: boolean): ClockStep {
  if (speed === 'paused' || blocked || !(deltaMs > 0)) return { elapsedMs, months: 0 };
  const total = elapsedMs + Math.min(deltaMs, MAX_FRAME_MS) * SPEED_FACTOR[speed];
  if (total < MONTH_MS) return { elapsedMs: total, months: 0 };
  return { elapsedMs: Math.min(total - MONTH_MS, MONTH_MS - 1), months: 1 };
}
