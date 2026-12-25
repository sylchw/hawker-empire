import { describe, expect, it } from 'vitest';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { ORDER_KEYS, type StandingOrders } from './branches';
import { monthIndex } from './calendar';
import { dishRateCents } from './month';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';

const ok = (s: GameState, a: Parameters<typeof applyAction>[1]): GameState => {
  const r = applyAction(s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
};

const ALL: StandingOrders = { rushToStaff: true, cardsToManager: true, priceToRate: true, keepClean: true, renewDeals: true, pickTricks: true };

function start(seed: string): GameState {
  const s0 = withBaselineAssistant(newGame('2015', seed));
  const month = monthIndex(2022, 1);
  return { ...s0, month, priceCents: 430, reputation: 85, cashCents: 80_000_000, stall: { ...s0.stall!, leaseEndMonth: month + 60 }, crew: { ...s0.crew, assistant: { ...s0.crew.assistant!, trained: 1, loyalty: 80 } }, profitStreak: 5 };
}

/** Home, a second stall, two units, an outlet and two cities: seven sites. */
function sevenSites(seed: string): GameState {
  let s = start(seed);
  s = ok(s, { type: 'openSecondStall', centre: 'cbdFoodCentre', dish: s.stall!.dish });
  s = ok(s, { type: 'openUnit', centre: 'estateCoffeeShop', dish: s.stall!.dish });
  s = ok(s, { type: 'openUnit', centre: 'mallFoodCourt', dish: s.stall!.dish });
  s = ok(s, { type: 'openKitchen' });
  s = ok(s, { type: 'openOutlet', centre: 'cityMall', franchise: false });
  s = ok(s, { type: 'openOverseas', city: 'johorBahru' });
  s = ok(s, { type: 'openOverseas', city: 'kualaLumpur' });
  return s;
}

/** Decisions waiting for the player at each month start, over three years. */
function decisions(s0: GameState): number {
  let s = s0;
  let n = 0;
  for (let i = 0; i < 36 && !s.finished; i++) {
    n += s.events.pending.length + (s.rush.offer ? 1 : 0) + (s.tricks.offer ? 1 : 0);
    s = playMonth({ ...s, cashCents: Math.max(s.cashCents, 80_000_000) }).state;
  }
  return n;
}

describe('delegation', () => {
  it('a seven-site business with standing orders brings fewer decisions a month than one stall', () => {
    let big = 0;
    let small = 0;
    for (const seed of ['d1', 'd2', 'd3']) {
      const seven = ok(sevenSites(seed), { type: 'setOrders', orders: ALL });
      expect(1 + seven.branches.length).toBe(7);
      big += decisions(seven);
      small += decisions(start(seed));
    }
    expect(big).toBeLessThan(small);
  });

  it('managers keep the price at the going rate, the stall clean and a supply deal signed', () => {
    let s = ok(sevenSites('d4'), { type: 'setOrders', orders: ALL });
    s = { ...s, hygiene: { ...s.hygiene, level: 60, cleaning: 'light' } };
    s = playMonth(s).state;
    expect(s.priceCents).toBe(Math.round(dishRateCents(s.month, s.stall!.dish) / 10) * 10);
    expect(s.hygiene.cleaning).toBe('thorough');
    expect(s.supply.contract).not.toBeNull();
  });

  it('every order can be switched off on its own', () => {
    const s = ok(sevenSites('d5'), { type: 'setOrders', orders: ALL });
    for (const k of ORDER_KEYS) {
      const off = ok(s, { type: 'setOrders', orders: { ...ALL, [k]: false } });
      expect(off.orders[k]).toBe(false);
      for (const j of ORDER_KEYS) if (j !== k) expect(off.orders[j]).toBe(true);
    }
    const none = ok(s, { type: 'setOrders', orders: { rushToStaff: false, cardsToManager: false } });
    const hold = playMonth({ ...none, priceCents: 100 }).state;
    expect(hold.priceCents).toBe(100);
  });
});
