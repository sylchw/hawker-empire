import { expect, it } from 'vitest';
import { M1_BANDS, m1Table } from './m1Balance.ts';

it('every bot lands inside its M1 band, and Balanced keeps the reward rhythm in 95% of games', () => {
  const rows = m1Table(1000);
  for (const r of rows) {
    const [lo, hi] = M1_BANDS[r.bot]!;
    expect(r.survivalPct, r.bot).toBeGreaterThanOrEqual(lo);
    expect(r.survivalPct, r.bot).toBeLessThanOrEqual(hi);
  }
  expect(rows.find((r) => r.bot === 'balanced')!.rhythmPct).toBeGreaterThanOrEqual(95);
}, 60_000);
