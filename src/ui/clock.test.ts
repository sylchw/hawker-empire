import { describe, expect, it } from 'vitest';
import { MONTH_MS } from '../content/timing';
import { advance, type Speed } from './clock';

function run(speed: Speed, realMs: number, blocked = false, frameMs = 16): number {
  let elapsed = 0;
  let months = 0;
  for (let t = 0; t < realMs; t += frameMs) {
    const step = advance(elapsed, speed, Math.min(frameMs, realMs - t), blocked);
    elapsed = step.elapsedMs;
    months += step.months;
  }
  return months;
}

describe('clock', () => {
  it('ends one month after 20 seconds at 1x', () => {
    expect(run(1, 19_900)).toBe(0);
    expect(run(1, 20_000)).toBe(1);
    expect(run(1, 40_000)).toBe(2);
  });

  it('runs twice as fast at 2x and four times at 4x', () => {
    expect(run(2, 9_900)).toBe(0);
    expect(run(2, 10_000)).toBe(1);
    expect(run(4, 4_900)).toBe(0);
    expect(run(4, 5_000)).toBe(1);
  });

  it('does nothing while paused', () => {
    expect(run('paused', 120_000)).toBe(0);
  });

  it('does nothing while a decision is pending', () => {
    expect(run(4, 120_000, true)).toBe(0);
    expect(advance(5_000, 1, 1_000, true)).toEqual({ elapsedMs: 5_000, months: 0 });
  });

  it('yields at most one month for a huge delta', () => {
    const step = advance(MONTH_MS - 1, 4, 300_000, false);
    expect(step.months).toBe(1);
    expect(advance(0, 4, 300_000, false).months).toBeLessThanOrEqual(1);
    expect(step.elapsedMs).toBeLessThan(MONTH_MS);
  });

  it('ignores bad deltas', () => {
    expect(advance(100, 1, -5, false)).toEqual({ elapsedMs: 100, months: 0 });
    expect(advance(100, 1, Number.NaN, false)).toEqual({ elapsedMs: 100, months: 0 });
  });
});
