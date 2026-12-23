import { describe, expect, it } from 'vitest';
import { compareHiring, formatHiringTable } from './hiringCompare.ts';

describe('hiring timing', () => {
  it('rewards hiring when the queue builds, and punishes hiring too early, too late or never', () => {
    const rows = compareHiring(200, 24);
    console.log(`\n${formatHiringTable(rows)}\n`);
    const [early, sensible, late, never] = rows;
    const median = (r: typeof early) => r!.medianCents;
    expect(sensible!.games).toBeGreaterThanOrEqual(200);
    expect(median(sensible) - median(early)).toBeGreaterThanOrEqual(500_000);
    expect(median(sensible) - median(late)).toBeGreaterThanOrEqual(500_000);
    expect(median(sensible) - median(never)).toBeGreaterThanOrEqual(500_000);
    expect(sensible!.p10Cents).toBeGreaterThan(early!.p90Cents);
    expect(sensible!.survivalPct).toBeGreaterThanOrEqual(Math.max(early!.survivalPct, late!.survivalPct, never!.survivalPct));
  }, 120_000);
});
