import { describe, expect, it } from 'vitest';
import { compareWar } from './rivalWar.ts';

describe('price war against holding the going rate', () => {
  const c = compareWar(200);

  it('is neither always best nor always worst', () => {
    expect(c.warWinPct).toBeGreaterThanOrEqual(25);
    expect(c.warWinPct).toBeLessThanOrEqual(75);
  });

  it('pays against a thin-tilled rival and costs against a deep-pocketed one', () => {
    const [thin, , deep] = c.byRivalCash;
    expect(thin!.meanDiffCents).toBeGreaterThan(0);
    expect(deep!.meanDiffCents).toBeLessThan(0);
    expect(thin!.warWinPct).toBeGreaterThan(60);
    expect(deep!.warWinPct).toBeLessThan(20);
  });
});
