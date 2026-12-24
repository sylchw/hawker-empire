import { describe, expect, it } from 'vitest';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { monthIndex } from './calendar';
import { stageOf, unitBlocker } from './branches';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';

const ok = (s: GameState, a: Parameters<typeof applyAction>[1]): GameState => {
  const r = applyAction(s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
};

/** A business in 2018 with both hawker stalls open. */
function twoStalls(seed = 'units'): GameState {
  const s0 = withBaselineAssistant(newGame('2015', seed));
  const month = monthIndex(2018, 1);
  const s: GameState = { ...s0, month, cashCents: 10_000_000, stall: { ...s0.stall!, leaseEndMonth: month + 60 }, crew: { ...s0.crew, assistant: { ...s0.crew.assistant!, trained: 1, loyalty: 80 } }, profitStreak: 5 };
  return ok(s, { type: 'openSecondStall', centre: 'cbdFoodCentre', dish: s.stall!.dish });
}

describe('coffee shops and food courts', () => {
  it('open only at the two-stall limit, and reach stage 4', () => {
    const one = withBaselineAssistant(newGame('2015', 'one'));
    expect(unitBlocker({ ...one, cashCents: 10_000_000 }, 'estateCoffeeShop')).toBe('need-two-stalls');
    const s = twoStalls();
    expect(stageOf(s)).toBe(3);
    expect(unitBlocker(s, 'cbdFoodCentre')).toBe('bad-centre');
    const shop = ok(s, { type: 'openUnit', centre: 'estateCoffeeShop', dish: s.stall!.dish });
    expect(stageOf(shop)).toBe(4);
  });

  it('a food court landlord takes a commission on takings', () => {
    const s = ok(twoStalls(), { type: 'openUnit', centre: 'mallFoodCourt', dish: 'laksa' });
    const r = playMonth(s).state.lastReport!.sites!.find((x) => x.centre === 'mallFoodCourt')!;
    expect(r.plates).toBeGreaterThan(0);
    expect(r.profitCents).toBeLessThan(r.revenueCents - r.revenueCents / 5 + 1);
  });

  it('a business with four sites and standing orders needs fewer taps a month than one stall', () => {
    const count = (start: GameState): number => {
      let s = start;
      let taps = 0;
      for (let i = 0; i < 36 && !s.finished; i++) {
        taps += s.events.pending.length + (s.rush.offer ? 1 : 0);
        s = playMonth(s).state;
      }
      return taps;
    };
    const s0 = withBaselineAssistant(newGame('2015', 'units'));
    const month = monthIndex(2018, 1);
    const single: GameState = { ...s0, month, cashCents: 10_000_000, stall: { ...s0.stall!, leaseEndMonth: month + 60 } };
    let four = ok(twoStalls(), { type: 'openUnit', centre: 'estateCoffeeShop', dish: 'chickenRice' });
    four = ok(four, { type: 'openUnit', centre: 'mallFoodCourt', dish: 'chickenRice' });
    four = ok(four, { type: 'setOrders', orders: { rushToStaff: true, cardsToManager: true } });
    expect(1 + four.branches.length).toBe(4);
    expect(count(four)).toBeLessThan(count(single));
  });

  it('standing orders need a manager to carry them out', () => {
    expect(applyAction(twoStalls(), { type: 'setOrders', orders: { rushToStaff: true, cardsToManager: true } }).ok).toBe(false);
  });
});
