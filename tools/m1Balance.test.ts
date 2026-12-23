import { expect, it } from 'vitest';
import { M1_BANDS, m1Table } from './m1Balance.ts';

it('every bot lands inside its M1 band, and Balanced keeps the reward rhythm in 95% of games', () => {
  const rows = m1Table(1000);
  for (const r of rows) {
    const [lo, hi] = M1_BANDS[r.bot]!;
    expect(r.survivalPct, r.bot).toBeGreaterThanOrEqual(lo);
    expect(r.survivalPct, r.bot).toBeLessThanOrEqual(hi);
  }
  const balanced = rows.find((r) => r.bot === 'balanced')!;
  expect(balanced.rhythmPct).toBeGreaterThanOrEqual(95);
  expect(balanced.firstQuickBy4Pct).toBeGreaterThanOrEqual(80);
}, 60_000);
