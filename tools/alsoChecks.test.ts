import { expect, it } from 'vitest';
import { alsoChecks } from './alsoChecks';

it('meets the 2015 also-check lines it can measure', () => {
  const c = alsoChecks(400);
  expect(c.dishLegacyRatio).toBeLessThanOrEqual(1.5);
  expect(c.foresightRatio).toBeLessThanOrEqual(1.6);
  expect(c.rushProfitPct).toBeGreaterThanOrEqual(2);
  expect(c.rushProfitPct).toBeLessThanOrEqual(5);
  expect(c.skipLegacyLossPct).toBeLessThanOrEqual(5);
  expect(c.rhythmPct).toBeGreaterThanOrEqual(95);
}, 240_000);
