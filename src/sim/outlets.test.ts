import { describe, expect, it } from 'vitest';
import { EVENTS } from '../content/events';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { outletBlocker, stageOf } from './branches';
import { monthIndex } from './calendar';
import { eligible, eventById } from './events';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';

const ok = (s: GameState, a: Parameters<typeof applyAction>[1]): GameState => {
  const r = applyAction(s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
};

/** A business in 2020 with two stalls, two units and a kitchen, and a good name. */
function ready(): GameState {
  const s0 = withBaselineAssistant(newGame('2015', 'outlets'));
  const month = monthIndex(2020, 1);
  let s: GameState = { ...s0, month, reputation: 80, cashCents: 30_000_000, stall: { ...s0.stall!, leaseEndMonth: month + 60 }, crew: { ...s0.crew, assistant: { ...s0.crew.assistant!, trained: 1, loyalty: 80 } }, profitStreak: 5 };
  s = ok(s, { type: 'openSecondStall', centre: 'cbdFoodCentre', dish: s.stall!.dish });
  s = ok(s, { type: 'openUnit', centre: 'estateCoffeeShop', dish: s.stall!.dish });
  s = ok(s, { type: 'openUnit', centre: 'mallFoodCourt', dish: s.stall!.dish });
  s = ok(s, { type: 'openKitchen' });
  return { ...s, events: { ...s.events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER } };
}

describe('branded outlets and franchising', () => {
  it('need a kitchen, two managed units and a strong name', () => {
    const r = ready();
    expect(outletBlocker({ ...r, kitchen: null }, 'cityMall', false)).toBe('need-kitchen');
    expect(outletBlocker({ ...r, reputation: 60 }, 'cityMall', false)).toBe('need-name');
    expect(outletBlocker(r, 'estateCoffeeShop', false)).toBe('bad-centre');
    expect(outletBlocker(r, 'cityMall', false)).toBeNull();
  });

  it('a fixed game opens a company-run outlet and a franchise; the franchise pays a fee and a royalty', () => {
    const r = ready();
    let s = ok(r, { type: 'openOutlet', centre: 'cityMall', franchise: false });
    expect(s.cashCents).toBe(r.cashCents - 4_000_000);
    const before = s.cashCents;
    s = ok(s, { type: 'openOutlet', centre: 'heartlandMall', franchise: true });
    expect(s.cashCents).toBe(before + 2_000_000);
    expect(stageOf(s)).toBe(6);
    s = playMonth(s).state;
    const lines = s.lastReport!.sites!;
    const own = lines.find((l) => l.centre === 'cityMall')!;
    const fr = lines.find((l) => l.centre === 'heartlandMall')!;
    expect(own.plates).toBeGreaterThan(0);
    expect(fr.profitCents).toBe(Math.round((fr.revenueCents * 6) / 100));
  });

  it('a franchisee who cuts corners lowers the name every site trades on, and ending the contract closes the outlet', () => {
    let s = ok(ok(ready(), { type: 'openOutlet', centre: 'heartlandMall', franchise: true }), { type: 'openOutlet', centre: 'cityMall', franchise: false });
    s = { ...s, events: { ...s.events, pending: [{ eventId: 'franchiseCorners', textIndex: 0, month: s.month }] } };
    const warned = ok(s, { type: 'choose', eventId: 'franchiseCorners', choiceId: 'warn' });
    const calm = playMonth({ ...s, events: { ...s.events, pending: [] } }).state;
    const hit = playMonth(warned).state;
    expect(hit.reputation).toBeLessThan(calm.reputation);
    const ended = ok(s, { type: 'choose', eventId: 'franchiseCorners', choiceId: 'endContract' });
    expect(ended.branches.some((b) => b.franchise)).toBe(false);
  });

  it('R26 to R28 are drawn only at stage 6 or later, R27 only with a franchise', () => {
    const base = newGame('2015', 'cards').events;
    const ctx = { situation: '2015' as const, month: monthIndex(2021, 1), stage: 'stall' as const };
    for (const id of ['investorHalf', 'franchiseCorners']) expect(eligible(eventById(id), base, { ...ctx, business: { stage: 5, franchise: true } })).toBe(false);
    expect(eligible(eventById('investorHalf'), base, { ...ctx, business: { stage: 6, franchise: false } })).toBe(true);
    expect(eligible(eventById('franchiseCorners'), base, { ...ctx, business: { stage: 6, franchise: false } })).toBe(false);
    expect(eligible(eventById('franchiseCorners'), base, { ...ctx, business: { stage: 6, franchise: true } })).toBe(true);
    expect(EVENTS.filter((e) => e.minStage === 6).map((e) => e.ref).sort()).toEqual(['R26', 'R27', 'R28']);
  });
});
