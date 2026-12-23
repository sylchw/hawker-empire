import { describe, expect, it } from 'vitest';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { goingRateCents, rivalAppealOf } from './month';
import { recipeOfferReady, rivalMarginCents, rivalPriceCents, type RivalState } from './rivals';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';

const quiet = (seed: string, situation: '2015' | '1997' | '1965' = '2015'): GameState => {
  const g = withBaselineAssistant(newGame(situation, seed));
  return { ...g, events: { ...g.events, deck: [], nextRandomMonth: 10_000, pending: [] } };
};
const fighter = (s: GameState): RivalState => s.rivals.list.find((r) => r.kind === 'priceFighter')!;
const master = (s: GameState): RivalState => s.rivals.list.find((r) => r.kind === 'oldMaster')!;
const setPrice = (s: GameState, priceCents: number): GameState => {
  const r = applyAction(s, { type: 'setPrice', priceCents });
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const margin = (s: GameState) => s.lastReport!.ledger.priceCents - s.lastReport!.ledger.ingredientPerPlateCents - s.lastReport!.ledger.utilityPerPlateCents;
const sum = (xs: readonly { amountCents: number }[]) => xs.reduce((a, x) => a + x.amountCents, 0);

describe('rival appeal', () => {
  it('totals 140 at the starting prices in every situation', () => {
    expect(rivalAppealOf(newGame('2015', 'a'))).toBe(140);
    expect(Math.abs(rivalAppealOf(newGame('1997', 'a')) - 140)).toBeLessThanOrEqual(2);
  });

  it('stays 140 while the player holds the going rate', () => {
    let s = quiet('hold');
    for (let i = 0; i < 8; i++) {
      s = playMonth(s).state;
      expect(rivalAppealOf(s)).toBe(140);
    }
  });
});

describe('a price war', () => {
  const start = quiet('war-start');
  const going = goingRateCents(start.month);
  const cutPrice = Math.round((going * 78) / 100);

  it('brings the matching cut a month late, in the news and the report', () => {
    const base = playMonth(start).state;
    const n0 = setPrice(base, cutPrice);
    expect(fighter(n0).pricePct).toBe(85);
    const n = playMonth(n0).state;
    expect(n.lastReport!.rivalNotes).toEqual([]);
    expect(fighter(n).pricePct).toBe(78);
    expect(fighter(n).war).toBe(true);
    const cutNews = n.events.news[n.events.news.length - 1]!;
    expect(cutNews.month).toBe(n.month);
    expect(cutNews.text).toMatch(/Lucky Wok cut prices to \$\d\.\d\d to match you/);

    const n1 = playMonth(n).state;
    expect(n1.lastReport!.rivalNotes).toEqual([cutNews.text]);
    expect(rivalPriceCents(fighter(n1), going)).toBeLessThan(rivalPriceCents(fighter(base), going));
  });

  it('squeezes both margins', () => {
    const hold = playMonth(playMonth(start).state).state;
    const war = playMonth(playMonth(setPrice(playMonth(start).state, cutPrice)).state).state;
    expect(margin(war)).toBeLessThan(margin(hold));
    expect(rivalMarginCents(fighter(war), going)).toBeLessThan(rivalMarginCents(fighter(hold), going));
  });

  it('keeps the report reasons adding up exactly, with a rivals cause', () => {
    let s = playMonth(setPrice(quiet('reasons'), cutPrice)).state;
    let sawRivals = false;
    for (let i = 0; i < 6; i++) {
      const prev = s.lastReport!;
      s = playMonth(s).state;
      const r = s.lastReport!;
      expect(sum(r.reasons)).toBe(r.profitCents - prev.profitCents);
      if (r.reasons.some((x) => x.key === 'rivals')) sawRivals = true;
    }
    expect(sawRivals).toBe(true);
  });

  it('ends when the rival runs out of cash, and he shuts for a while', () => {
    let s = setPrice(quiet('broke'), cutPrice);
    s = { ...s, rivals: { ...s.rivals, list: s.rivals.list.map((r) => (r.kind === 'priceFighter' ? { ...r, cashCents: 1_000 } : r)) } };
    for (let i = 0; i < 3; i++) s = playMonth(s).state;
    expect(fighter(s).closedMonths).toBeGreaterThan(0);
    expect(fighter(s).war).toBe(false);
    expect(s.events.news.some((n) => n.text.includes('ran out of cash'))).toBe(true);
    expect(rivalAppealOf(s)).toBeLessThanOrEqual(65);
    expect(rivalAppealOf(s)).toBeGreaterThan(50);
  });

  it('ends when the player puts prices back, and the rival eases up', () => {
    let s = playMonth(setPrice(quiet('truce'), cutPrice)).state;
    s = playMonth(s).state;
    expect(fighter(s).war).toBe(true);
    s = playMonth(setPrice(s, going)).state;
    expect(fighter(s).war).toBe(false);
    for (let i = 0; i < 6; i++) s = playMonth(s).state;
    expect(fighter(s).pricePct).toBe(85);
  });

  it('is not started by holding the going rate', () => {
    let s = quiet('no-war');
    for (let i = 0; i < 12; i++) {
      s = playMonth(s).state;
      expect(fighter(s).war).toBe(false);
      expect(fighter(s).pricePct).toBe(85);
    }
    expect(s.events.news.filter((n) => n.text.includes('Lucky Wok'))).toEqual([]);
  });

  it('is not started by a small cut', () => {
    const s = playMonth(playMonth(setPrice(quiet('small'), Math.round((going * 90) / 100))).state).state;
    expect(fighter(s).war).toBe(false);
  });
});

describe('Old Master', () => {
  it('keeps steady prices and slowly tires', () => {
    let s = quiet('old');
    for (let i = 0; i < 24; i++) {
      s = playMonth(s).state;
      expect(master(s).pricePct).toBe(110);
    }
    expect(master(s).staminaPct).toBeLessThan(100);
    expect(master(s).staminaPct).toBeGreaterThan(50);
    expect(recipeOfferReady(s.rivals)).toBe(false);
    expect(recipeOfferReady({ ...s.rivals, list: s.rivals.list.map((r) => (r.kind === 'oldMaster' ? { ...r, staminaPct: 40 } : r)) })).toBe(true);
  });
});
