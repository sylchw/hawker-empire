import { describe, expect, it } from 'vitest';
import { formatSweep, PRICE_GRID, runSweep, SWEEP_CENTRES } from './offerSweep.ts';

const SEEDS = 30;

describe('offer sweep', () => {
  const result = runSweep(SEEDS);
  console.log(formatSweep(result, SEEDS));

  it('plays every price, portion and quality at all three centres', () => {
    expect(SWEEP_CENTRES).toHaveLength(3);
    expect(PRICE_GRID.length).toBeGreaterThanOrEqual(5);
    expect(result.rows).toHaveLength(PRICE_GRID.length * 9);
    for (const r of result.rows) expect(Object.keys(r.meanGainCents)).toEqual(SWEEP_CENTRES);
  });

  it('has a different most profitable combination in at least two centres', () => {
    const names = new Set(SWEEP_CENTRES.map((c) => JSON.stringify([result.best[c]!.pricePct, result.best[c]!.portion, result.best[c]!.quality])));
    expect(names.size).toBeGreaterThanOrEqual(2);
    for (const c of SWEEP_CENTRES) expect(result.best[c]!.meanGainCents[c]).toBeGreaterThan(0);
  });

  it('has no combination within 2% of the best in every centre', () => {
    expect(result.goodEverywhere).toEqual([]);
  });

  it('keeps the best price inside the grid, not on its edge', () => {
    for (const c of SWEEP_CENTRES) {
      expect(result.best[c]!.pricePct).toBeGreaterThan(PRICE_GRID[0]);
      expect(result.best[c]!.pricePct).toBeLessThan(PRICE_GRID[PRICE_GRID.length - 1]!);
    }
  });
});
