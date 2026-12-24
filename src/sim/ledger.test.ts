import { eventById } from './events';
import { describe, expect, it } from 'vitest';
import { applyAction } from './actions';
import { firstTrickAnswer } from './tricks';
import { computeLedger, profitReasons, rentFor, staffWageFor, topReasons, type LedgerInput } from './ledger';
import { seedStream, Stream } from './rng';
import { newGame, type GameState } from './state';

const baseline = (year: number): LedgerInput => ({
  year,
  plates: 4_000,
  priceCents: { 1997: 250, 2015: 360, 2025: 500 }[year] ?? 500,
  rentCents: rentFor('estateMarket', year),
  staffWagesCents: staffWageFor(year),
  ingredientCostPct: 100,
  utilityCostPct: 100,
});

const within2 = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(Math.abs(expected) * 0.02);

describe('ledger', () => {
  it.each([
    [2025, { revenue: 2_000_000, ingredients: 896_000, staff: 320_000, utilities: 112_000, rent: 145_000, service: 72_000, other: 55_000, profit: 400_000, family: 250_000, left: 150_000 }],
    [2015, { revenue: 1_440_000, ingredients: 645_100, staff: 230_400, utilities: 80_600, rent: 125_000, service: 51_800, other: 39_600, profit: 267_500, family: 180_000, left: 87_500 }],
    [1997, { revenue: 1_000_000, ingredients: 448_000, staff: 160_000, utilities: 56_000, rent: 90_000, service: 36_000, other: 27_500, profit: 182_500, family: 125_000, left: 57_500 }],
  ])('matches the %i baseline table within 2%%', (year, t) => {
    const l = computeLedger(baseline(year));
    within2(l.revenueCents, t.revenue);
    within2(l.ingredientsCents, t.ingredients);
    within2(l.staffCents, t.staff);
    within2(l.utilitiesCents, t.utilities);
    within2(l.rentCents, t.rent);
    within2(l.serviceCents, t.service);
    within2(l.otherCents, t.other);
    within2(l.profitCents, t.profit);
    within2(l.familyCents, t.family);
    within2(l.leftCents, t.left);
  });

  it('keeps every line in whole cents', () => {
    const l = computeLedger({ ...baseline(2019), plates: 3_337, priceCents: 377, ingredientCostPct: 113, utilityCostPct: 91 });
    for (const v of Object.values(l)) expect(Number.isSafeInteger(v)).toBe(true);
  });
});

describe('reasons for the profit change', () => {
  it('add up to the actual change for any pair of months', () => {
    const rng = new Stream(seedStream('reasons', 'events'));
    for (let i = 0; i < 500; i++) {
      const random = (): LedgerInput => ({
        year: rng.between(1997, 2026),
        plates: rng.between(0, 6_000),
        priceCents: rng.between(100, 900),
        rentCents: rng.between(0, 400_000),
        staffWagesCents: rng.between(0, 600_000),
        ingredientCostPct: rng.between(50, 200),
        utilityCostPct: rng.between(50, 200),
      });
      const prev = computeLedger(random());
      const next = computeLedger(random());
      const change = next.profitCents - prev.profitCents;
      expect(profitReasons(prev, next).reduce((s, r) => s + r.amountCents, 0)).toBe(change);
      const top = topReasons(prev, next);
      expect(top.reduce((s, r) => s + r.amountCents, 0)).toBe(change);
      expect(top.length).toBeLessThanOrEqual(4);
    }
  });

  it('names the biggest cause first', () => {
    const prev = computeLedger(baseline(2025));
    const fewer = computeLedger({ ...baseline(2025), plates: 3_000 });
    expect(topReasons(prev, fewer)[0]?.key).toBe('customers');
    const pricier = computeLedger({ ...baseline(2025), ingredientCostPct: 130 });
    expect(topReasons(prev, pricier)[0]).toEqual({ key: 'ingredients', amountCents: -268_000 });
    expect(topReasons(prev, prev)).toEqual([]);
  });

  it('appear in the monthly report from the second month', () => {
    let state = newGame('2015', 'report');
    let ticketCents = 0;
    const step = (s: GameState) => {
      const r = applyAction(s, { type: 'endMonth' });
      if (!r.ok) throw new Error(r.error);
      ticketCents = r.rewards.filter((x) => x.reason.startsWith('reward.ticket')).reduce((n, x) => n + (x.amountCents ?? 0), 0);
      return r.state;
    };
    state = step(state);
    expect(state.lastReport?.reasons).toEqual([]);
    const prevProfit = state.lastReport!.profitCents;
    state = step({ ...state, priceCents: 420 });
    const total = state.lastReport!.reasons.reduce((s, r) => s + r.amountCents, 0);
    expect(total).toBe(state.lastReport!.profitCents - prevProfit);
    expect(state.lastReport!.reasons.map((r) => r.key)).toContain('price');
    expect(state.cashCents).toBe(state.lastReport!.cashBeforeCents + state.lastReport!.ledger.leftCents + ticketCents);
  });
});

describe('running out of money', () => {
  it('closes the business after three months below zero', () => {
    let state: GameState = { ...newGame('2015', 'broke'), cashCents: -1_000_000, priceCents: 1 };
    const seen: boolean[] = [];
    for (let i = 0; i < 6 && !state.finished; i++) {
      if (state.rush.offer) {
        const d = applyAction(state, { type: 'rush', mode: 'delegate', taps: [] });
        if (!d.ok) throw new Error(d.error);
        state = d.state;
      }
      while (state.events.pending.length > 0) {
        const e = state.events.pending[0]!;
        const c = applyAction(state, { type: 'choose', eventId: e.eventId, choiceId: eventById(e.eventId).choices[0]!.id });
        if (!c.ok) throw new Error(c.error);
        state = c.state;
      }
      if (state.tricks.offer) {
        const p = applyAction(state, firstTrickAnswer(state));
        if (!p.ok) throw new Error(p.error);
        state = p.state;
      }
      const r = applyAction(state, { type: 'endMonth' });
      if (!r.ok) throw new Error(r.error);
      state = r.state;
      seen.push(state.closed);
    }
    expect(seen).toEqual([false, false, false, true]);
    expect(state.finished).toBe(true);
    expect(applyAction(state, { type: 'endMonth' }).ok).toBe(false);
  });

  it('resets the warning when cash recovers', () => {
    const state: GameState = { ...newGame('2015', 'recover'), cashCents: 100, negativeMonths: 2 };
    const r = applyAction(state, { type: 'endMonth' });
    expect(r.ok && r.state.negativeMonths).toBe(0);
  });
});

describe('portion and ingredient quality', () => {
  it('keeps the profit reasons adding up when the offer changes', () => {
    const base = { year: 2015, plates: 4000, priceCents: 360, rentCents: 125_000, staffWagesCents: 0, ingredientCostPct: 100, utilityCostPct: 100 };
    const prev = computeLedger(base);
    const next = computeLedger({ ...base, plates: 4300, priceCents: 380, ingredientCostPct: 108, offerCostPct: 159 });
    const change = next.profitCents - prev.profitCents;
    expect(topReasons(prev, next, 8).reduce((s, r) => s + r.amountCents, 0)).toBe(change);
    expect(topReasons(prev, next, 2).reduce((s, r) => s + r.amountCents, 0)).toBe(change);
    expect(topReasons(prev, next, 8).map((r) => r.key)).toContain('offer');
  });
});

describe('family loan', () => {
  it('can be taken once and is repaid after the grace months', () => {
    let s: GameState = { ...newGame('2015', 'loan'), cashCents: -100 };
    const r = applyAction(s, { type: 'borrowFamily' });
    if (!r.ok) throw new Error(r.error);
    s = r.state;
    expect(s.cashCents).toBe(499_900);
    expect(applyAction(s, { type: 'borrowFamily' })).toEqual({ ok: false, error: 'already-borrowed' });
    const due = { ...s, month: s.loan!.fromMonth, events: { ...s.events, pending: [] }, rush: { ...s.rush, offer: null }, tricks: { ...s.tricks, offer: null } };
    const after = applyAction(due, { type: 'endMonth' });
    if (!after.ok) throw new Error(after.error);
    expect(after.state.loan!.owedCents).toBe(475_000);
  });
});
