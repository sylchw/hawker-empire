import { expect, it } from 'vitest';
import { playM1, M1_BOTS } from './m1Bots';
import { FINAL_MONTH } from '../src/sim/calendar';
import { runOver, twoYearsIn, startMonthOf } from '../src/sim/opening';
import { newGame } from '../src/sim/state';

it('a fixed Balanced game plays on to December 2026 and then finishes', () => {
  // The first of the fixed seeds whose business is still trading at the end.
  const seed = ['full-0', 'full-1', 'full-2', 'full-3', 'full-4'].find((x) => playM1(M1_BOTS.find((b) => b.name === 'balanced')!, x, Number.POSITIVE_INFINITY).survived)!;
  let last = newGame('2015', seed);
  const out = playM1(M1_BOTS.find((b) => b.name === 'balanced')!, seed, Number.POSITIVE_INFINITY, (s) => (last = s));
  expect(out.survived).toBe(true);
  expect(last.finished).toBe(true);
  // The month counter moves past December 2026 as that month is closed.
  expect(last.month).toBe(FINAL_MONTH + 1);
  expect(runOver(last)).toBe(true);
});

it('the two-years-in card belongs to one month only', () => {
  const s = newGame('2015', 'x');
  const at = (n: number) => ({ ...s, month: startMonthOf(s) + n });
  expect([23, 24, 25].map((n) => twoYearsIn(at(n)))).toEqual([false, true, false]);
  expect(runOver(at(24))).toBe(false);
});
