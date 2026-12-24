import { describe, expect, it } from 'vitest';
import { SUPPLY } from '../content/suppliers';
import { applyAction } from './actions';
import { playMonth, type Chooser } from './autoplay';
import { monthIndex } from './calendar';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';
import { applySupply, reliabilityPct, stepSupply, supplyNote } from './supply';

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
