import { describe, expect, it } from 'vitest';
import { playMonth } from './autoplay';
import { demand, reputationPctFor, valuePctFor, type DemandInput } from './demand';
import { capacityFor, goingRateCents, rivalAppealOf } from './month';
import { monthIndex } from './calendar';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';

const neutral: DemandInput = {
  footfall: 12_000,
  appetitePct: 100,
  eventDemandPct: 100,
  qualityPct: 100,
  reputationPct: 100,
  valuePct: 100,
  hygienePct: 100,
  rivalAppeal: 140,
  elsewhereAppeal: 60,
  capacityPlates: 5_000,
  queueLimitPct: 30,
  noisePct: 100,
};
const sold = (over: Partial<DemandInput>) => demand({ ...neutral, ...over }).sold;

describe('demand and capacity', () => {
  it('sells 4,000 plates at the baseline', () => {
    const d = demand(neutral);
    expect(d.interested).toBe(12_000);
    expect(d.appeal).toBe(100);
    expect(d.attracted).toBe(4_000);
    expect(d.sold).toBe(4_000);
    expect(d.unserved).toBe(0);
  });

  it('scales with footfall, appetite and events', () => {
    expect(sold({ footfall: 6_000 })).toBe(2_000);
    expect(sold({ appetitePct: 120 })).toBe(4_800);
    expect(sold({ eventDemandPct: 70 })).toBe(2_800);
  });

  it.each(['qualityPct', 'reputationPct', 'valuePct', 'hygienePct'] as const)('rises and falls with %s', (key) => {
    expect(sold({ [key]: 120 })).toBeGreaterThan(4_000);
    expect(sold({ [key]: 80 })).toBeLessThan(4_000);
  });

  it('loses share to stronger rivals and to eating elsewhere', () => {
    expect(sold({ rivalAppeal: 300 })).toBe(2_609);
    expect(sold({ rivalAppeal: 0 })).toBe(5_000);
    expect(sold({ elsewhereAppeal: 160 })).toBe(3_000);
  });

  it('caps sales at capacity and counts unserved customers', () => {
    const d = demand({ ...neutral, capacityPlates: 3_500 });
    expect(d.sold).toBe(3_500);
    expect(d.unserved).toBe(500);
    expect(d.queueOverPct).toBe(14);
    expect(d.walkedAway).toBe(0);
  });

  it('turns a short queue into buzz and a long one into walk-outs and lost reputation', () => {
    const buzz = demand({ ...neutral, capacityPlates: 3_400 });
    expect(buzz.reputationChange).toBeGreaterThan(0);
    const long = demand({ ...neutral, capacityPlates: 2_500 });
    expect(long.walkedAway).toBe(4_000 - 2_500 - 750);
    expect(long.reputationChange).toBeLessThan(0);
    expect(demand(neutral).reputationChange).toBe(0);
  });

  it('applies customer noise', () => {
    expect(sold({ noisePct: 105 })).toBe(4_200);
  });

  it('maps reputation and price to appeal', () => {
    expect(reputationPctFor(50)).toBe(100);
    expect(reputationPctFor(100)).toBeGreaterThan(100);
    expect(valuePctFor(360, 360)).toBe(100);
    expect(valuePctFor(300, 360)).toBeGreaterThan(100);
    expect(valuePctFor(500, 360)).toBeLessThan(100);
  });
});

describe('the 2015 starting stall', () => {
  it('matches the baseline inputs', () => {
    const month = monthIndex(2015, 1);
    expect(goingRateCents(month)).toBe(360);
    expect(rivalAppealOf(newGame('2015', 'neutral'))).toBe(140);
    expect(capacityFor('chickenRice')).toBeGreaterThan(4_000);
  });

  it('sells about 4,000 plates a month', () => {
    const fresh = withBaselineAssistant(newGame('2015', 'neutral'));
    let state: GameState = { ...fresh, events: { ...fresh.events, deck: [], nextRandomMonth: 10_000, pending: [] } };
    const plates: number[] = [];
    for (let i = 0; i < 8; i++) {
      state = playMonth(state, undefined, [], undefined, () => ({ type: 'pickTrick', id: null })).state;
      expect(state.lastReport!.effects).toEqual([]);
      plates.push(state.lastReport!.plates);
    }
    const avg = plates.reduce((a, b) => a + b, 0) / plates.length;
    expect(Math.abs(avg - 4_000)).toBeLessThan(150);
    for (const p of plates) expect(Math.abs(p - 4_000)).toBeLessThanOrEqual(200);
  });
});
