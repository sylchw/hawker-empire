import { describe, expect, it } from 'vitest';
import { passiveBot, randomBot } from './bots.ts';
import { playGame, runBalance } from './balanceRunner.ts';

describe('balance runner', () => {
  it('plays 1,000 games of 24 months in under 30 seconds', () => {
    const t0 = performance.now();
    const passive = runBalance(passiveBot, '2015', 1000, 24);
    const random = runBalance(randomBot, '2015', 1000, 24);
    const elapsed = performance.now() - t0;
    expect(passive.games).toBe(1000);
    expect(random.months).toBe(24);
    expect(elapsed).toBeLessThan(30_000);
  });

  it('repeats exactly for the same seed', () => {
    expect(playGame(randomBot, '2015', 'repeat', 24)).toEqual(playGame(randomBot, '2015', 'repeat', 24));
  });

  it('reports survival and spread', () => {
    const s = runBalance(randomBot, '1997', 50, 24);
    expect(s.survivalPct).toBeGreaterThanOrEqual(0);
    expect(s.survivalPct).toBeLessThanOrEqual(100);
    expect(s.cashCents.p10).toBeLessThanOrEqual(s.cashCents.median);
    expect(s.cashCents.median).toBeLessThanOrEqual(s.cashCents.p90);
  });
});
