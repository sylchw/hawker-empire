import { describe, expect, it } from 'vitest';
import { applyAction } from './actions';
import { playMonth, type Chooser } from './autoplay';
import { monthIndex } from './calendar';
import { dishRateCents } from './month';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';

const at = (month: number, over: Partial<GameState> = {}): GameState => {
  const s = withBaselineAssistant(newGame('2015', 'delivery'));
  return { ...s, month, priceCents: Math.round(dishRateCents(month, 'chickenRice') / 10) * 10, cashCents: 3_000_000, stall: { ...s.stall!, leaseEndMonth: month + 60 }, events: { ...s.events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER }, ...over };
};

/** Profit over the dine-in stop months of 2020 and 2021. */
function covid(delivery: boolean): number {
  const choose: Chooser = (_s, id, ids) => (id.startsWith('covid') ? (delivery ? 'delivery' : ids.includes('cutHours') ? 'cutHours' : 'rest') : id === 'seafoodCut2021' ? 'changeMenu' : ids[0]!);
  const stopped = [[2020, 4], [2020, 5], [2020, 6], [2020, 7], [2021, 5], [2021, 6], [2021, 7]].map(([y, m]) => monthIndex(y!, m!));
  let s = at(monthIndex(2020, 3));
  let total = 0;
  while (s.month <= monthIndex(2021, 8)) {
    s = playMonth(s, choose).state;
    if (stopped.includes(s.lastReport!.month)) total += s.lastReport!.profitCents;
  }
  return total;
}

describe('delivery apps, cashless and vouchers', () => {
  it('the Covid months are survivable with delivery and much harder without', () => {
    const withApps = covid(true);
    const without = covid(false);
    expect(withApps).toBeGreaterThan(without);
    expect(withApps).toBeGreaterThan(0);
    expect(without).toBeLessThan(withApps / 2);
  });

  it('delivery brings its own orders and the app keeps a commission', () => {
    const s = at(monthIndex(2018, 3));
    const on = applyAction(s, { type: 'setDelivery', on: true });
    if (!on.ok) throw new Error(on.error);
    const a = playMonth(s).state.lastReport!;
    const b = playMonth(on.state).state.lastReport!;
    expect(b.interested).toBeGreaterThan(a.interested);
    expect(b.ledger.serviceCents).toBeGreaterThan(a.ledger.serviceCents);
    expect(applyAction(at(monthIndex(2015, 3)), { type: 'setDelivery', on: true }).ok).toBe(false);
  });

  it('cashless from June 2020, and the 2026 vouchers lift demand only with cashless', () => {
    expect(applyAction(at(monthIndex(2020, 5)), { type: 'goCashless' }).ok).toBe(false);
    const month = monthIndex(2026, 7);
    const voucher = { eventId: 'vouchers2026', choiceId: 'signUp', target: 'demandPct' as const, amount: 12, fromMonth: month - 1, toMonth: month + 5 };
    const base = at(month);
    const signed: GameState = { ...base, events: { ...base.events, active: [voucher] } };
    const cash = playMonth(signed).state.lastReport!.interested;
    const card = playMonth({ ...signed, cashless: true }).state.lastReport!.interested;
    const none = playMonth(base).state.lastReport!.interested;
    expect(cash).toBe(none);
    expect(card).toBeGreaterThan(none);
  });

  it('going on the apps in a dine-in stop switches delivery on', () => {
    let s = at(monthIndex(2020, 3));
    s = playMonth(s).state;
    expect(s.events.pending.map((p) => p.eventId)).toContain('covid2020');
    const r = applyAction(s, { type: 'choose', eventId: 'covid2020', choiceId: 'delivery' });
    if (!r.ok) throw new Error(r.error);
    expect(r.state.delivery).toBe(true);
  });
});
