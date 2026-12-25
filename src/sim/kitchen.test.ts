import { describe, expect, it } from 'vitest';
import { KITCHEN } from '../content/growth';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { branchMonth, stageOf } from './branches';
import { monthIndex } from './calendar';
import { brandReputation, kitchenBlocker } from './kitchen';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';

const ok = (s: GameState, a: Parameters<typeof applyAction>[1]): GameState => {
  const r = applyAction(s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
};

/** A four-site business in 2019: home stall, a second stall and two units. */
function fourSites(): GameState {
  const s0 = withBaselineAssistant(newGame('2015', 'kitchen'));
  const month = monthIndex(2019, 1);
  let s: GameState = { ...s0, month, reputation: 70, cashCents: 20_000_000, stall: { ...s0.stall!, leaseEndMonth: month + 60 }, crew: { ...s0.crew, assistant: { ...s0.crew.assistant!, trained: 1, loyalty: 80 } }, profitStreak: 5 };
  s = ok(s, { type: 'openSecondStall', centre: 'cbdFoodCentre', dish: s.stall!.dish });
  s = ok(s, { type: 'openUnit', centre: 'estateCoffeeShop', dish: s.stall!.dish });
  s = ok(s, { type: 'openUnit', centre: 'mallFoodCourt', dish: s.stall!.dish });
  return { ...s, events: { ...s.events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER } };
}

describe('central kitchen', () => {
  it('opens at four sites and makes stage 5', () => {
    expect(kitchenBlocker(withBaselineAssistant(newGame('2015', 'k')))).toBe('need-four-sites');
    const s = ok(fourSites(), { type: 'openKitchen' });
    expect(stageOf(s)).toBe(5);
    expect(s.kitchen).toEqual({ sharePct: 50, tasteGap: 0 });
  });

  it('cooking centrally cuts costs and lifts quality at the other sites', () => {
    const none = ok(ok(fourSites(), { type: 'openKitchen' }), { type: 'setKitchenShare', sharePct: 0 });
    const all = ok(none, { type: 'setKitchenShare', sharePct: 100 });
    const b = none.branches[0]!;
    const a0 = branchMonth(none, b);
    const a1 = branchMonth(all, b);
    expect(a1.plates).toBeGreaterThan(a0.plates);
    expect(a1.profitCents).toBeGreaterThan(a0.profitCents);
  });

  it('it tastes different now: the other sites lose name month by month, while the original stall keeps its own', () => {
    let s = ok(ok(fourSites(), { type: 'openKitchen' }), { type: 'setKitchenShare', sharePct: 100 });
    for (let i = 0; i < 6; i++) s = playMonth(s).state;
    expect(s.kitchen!.tasteGap).toBe(12);
    expect(brandReputation(s)).toBe(Math.max(0, s.reputation - 12));
    for (let i = 0; i < 4; i++) s = playMonth(ok(s, { type: 'setKitchenShare', sharePct: 0 })).state;
    expect(s.kitchen!.tasteGap).toBe(8);
    expect(s.kitchen!.tasteGap).toBeLessThanOrEqual(KITCHEN.tasteGapMax);
  });

  it('costs money every month', () => {
    const s = ok(fourSites(), { type: 'openKitchen' });
    const without = playMonth({ ...s, kitchen: null }).state.lastReport!.ledger.serviceCents;
    const with_ = playMonth(s).state.lastReport!.ledger.serviceCents;
    expect(with_).toBeGreaterThan(without);
  });
});
