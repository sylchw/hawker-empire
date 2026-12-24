import { describe, expect, it } from 'vitest';
import { SUPPLY } from '../content/suppliers';
import { applyAction } from './actions';
import { playMonth, type Chooser } from './autoplay';
import { monthIndex } from './calendar';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';
import { applySupply, reliabilityPct, stepSupply, supplyCostPct, supplyNote, supplyQualityPct } from './supply';

const at = (seed: string, month: number): GameState => {
  const s = withBaselineAssistant(newGame('2015', seed));
  return { ...s, month, cashCents: 1_000_000_000, stall: { ...s.stall!, leaseEndMonth: month + 36 }, events: { ...s.events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER } };
};

const fresh: Chooser = (_s, id, ids) => (id === 'chickenBan2022' ? 'payFresh' : ids[0]!);

/** Profit over the five ban months, June to October 2022. */
function banProfit(seed: string, backup: string | null): number {
  let s = at(seed, monthIndex(2022, 5));
  if (backup) s = (applyAction(s, { type: 'setBackup', id: backup }) as { state: GameState }).state;
  let total = 0;
  while (s.month <= monthIndex(2022, 10)) {
    s = playMonth(s, fresh).state;
    if (s.lastReport!.month >= monthIndex(2022, 6)) total += s.lastReport!.profitCents;
  }
  return total;
}

describe('suppliers', () => {
  it('in the 2022 chicken ban a stall with a backup supplier loses less than one without', () => {
    let withBackup = 0;
    let without = 0;
    let shortMonths = 0;
    for (let i = 0; i < 20; i++) {
      withBackup += banProfit(`ban-${i}`, 'wetMarket');
      without += banProfit(`ban-${i}`, null);
    }
    for (let i = 0; i < 20; i++) {
      let s = at(`ban-${i}`, monthIndex(2022, 5));
      while (s.month <= monthIndex(2022, 10)) {
        s = playMonth(s, fresh).state;
        if (s.lastReport!.supply?.short) shortMonths++;
      }
    }
    expect(shortMonths).toBeGreaterThan(5);
    expect(withBackup).toBeGreaterThan(without);
  });

  it('a shortage lowers reliability, and loyal buyers are served first', () => {
    const s = at('rel', monthIndex(2022, 7));
    const banned: GameState = { ...s, events: { ...s.events, active: [{ eventId: 'chickenBan2022', choiceId: 'payFresh', target: 'ingredientCostPct', amount: 30, fromMonth: s.month, toMonth: s.month + 3 }] } };
    expect(reliabilityPct(banned, 'importer')).toBeLessThan(reliabilityPct(s, 'importer'));
    const loyal = { ...banned, supply: { ...banned.supply, relationship: { importer: SUPPLY.loyalAt } } };
    expect(reliabilityPct(loyal, 'importer')).toBe(reliabilityPct(banned, 'importer') + SUPPLY.loyalBonus);
  });

  it('the wet market uncle grows more reliable with friendship', () => {
    const s = at('friend', monthIndex(2016, 1));
    const close = { ...s, supply: { ...s.supply, relationship: { wetMarket: 50 } } };
    expect(reliabilityPct(close, 'wetMarket')).toBe(reliabilityPct(s, 'wetMarket') + 10);
  });

  it('relationship grows with the main supplier and fades with the others', () => {
    const sup = stepSupply({ main: 'wetMarket', backup: null, relationship: { wetMarket: 10, importer: 10 } });
    expect(sup.relationship).toMatchObject({ wetMarket: 12, importer: 9, wholesaler: 0 });
  });

  it('a backup cannot be the main supplier, and a short delivery without one costs plates', () => {
    const s = at('rules', monthIndex(2016, 1));
    expect(applySupply(s, { type: 'setBackup', id: 'wholesaler' }).ok).toBe(false);
    const n = supplyNote(s);
    expect(n.covered).toBe(false);
  });
});

describe('negotiation', () => {
  const base = at('deal', monthIndex(2017, 3));
  const terms = { type: 'negotiate', supplier: 'wholesaler', months: 6, volume: 'small', ask: 'price' } as const;
  const ok = (r: ReturnType<typeof applySupply>): GameState => {
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };

  it('accepts a long, large order and signs it with the price cut', () => {
    const s = ok(applySupply(base, { ...terms, months: 24, volume: 'large' }));
    expect(s.supply.contract).toMatchObject({ supplier: 'wholesaler', sharePct: 100, endMonth: base.month + 24 });
    expect(supplyCostPct(s, supplyNote(s))).toBe(92);
  });

  it('counters a small short order at half the ask, which the player may take or leave', () => {
    const s = ok(applySupply(base, terms));
    expect(s.supply.counter).toMatchObject({ sharePct: 50 });
    expect(s.supply.contract ?? null).toBeNull();
    const signed = ok(applySupply(s, { type: 'answerCounter', accept: true }));
    expect(supplyCostPct(signed, supplyNote(signed))).toBe(96);
    expect(ok(applySupply(s, { type: 'answerCounter', accept: false })).supply.counter).toBeNull();
  });

  it('walks away from a priority ask in a shortage with no relationship, and the relationship suffers', () => {
    const banned: GameState = { ...base, supply: { ...base.supply, relationship: { importer: 5 } }, events: { ...base.events, active: [{ eventId: 'chickenBan2022', choiceId: 'payFresh', target: 'ingredientCostPct', amount: 30, fromMonth: base.month, toMonth: base.month + 3 }] } };
    const s = ok(applySupply(banned, { ...terms, supplier: 'importer', ask: 'priority' }));
    expect(s.supply.contract ?? null).toBeNull();
    expect(s.supply.counter ?? null).toBeNull();
    expect(s.supply.relationship.importer).toBe(0);
  });

  it('a better relationship turns a counter into a yes', () => {
    const friend = { ...base, supply: { ...base.supply, relationship: { wholesaler: 30 } } };
    expect(ok(applySupply(friend, terms)).supply.contract).toMatchObject({ sharePct: 100 });
  });

  it('a quality deal lifts quality, and leaving the contract early costs money and goodwill', () => {
    const s = ok(applySupply({ ...base, supply: { ...base.supply, relationship: { wholesaler: 40 } } }, { ...terms, ask: 'quality' }));
    expect(supplyQualityPct(s)).toBe(106);
    const left = ok(applySupply(s, { type: 'setSupplier', id: 'importer' }));
    expect(left.cashCents).toBe(s.cashCents - 50_000);
    expect(left.supply.relationship.wholesaler).toBe(10);
    expect(left.supply.contract).toBeNull();
  });

  it('a contract ends on its end month', () => {
    const s = ok(applySupply(base, { ...terms, months: 24, volume: 'large' }));
    expect(stepSupply(s.supply, base.month + 23).contract).not.toBeNull();
    expect(stepSupply(s.supply, base.month + 24).contract).toBeNull();
  });
});
