import { describe, expect, it } from 'vitest';
import { TRICKS, TRICK_RULES } from '../content/tricks';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { capacityFor, monthDemand } from './month';
import { setupFor, rushPrep } from './lunchRush';
import { Stream } from './rng';
import { newGame, type GameState } from './state';
import { firstTrickAnswer, isQuiet, stepTricks, thresholdFor, trickCapacityPct, trickDemandPct, trickIngredientPct, trickQualityPct, trickQueueLimitPct, trickTirePct } from './tricks';

const base = () => newGame('2015', 'tricks-test');
const own = (s: GameState, ...owned: [string, number][]): GameState => ({ ...s, tricks: { ...s.tricks, owned: owned.map(([id, level]) => ({ id, level })) } });
const demandOf = (s: GameState) => monthDemand(s, new Stream(s.rng.customers), 100)!;

describe('know-how bar and offers', () => {
  it('plates sold fill the bar and a full bar makes an offer of three, owned first', () => {
    const s0 = own({ ...base(), knowHow: thresholdFor(0) - 1 }, ['nightOwl', 1]);
    const step = stepTricks(s0, 4000);
    expect(step.tricks.offer).toHaveLength(TRICK_RULES.offerSize);
    expect(new Set(step.tricks.offer).size).toBe(3);
    expect(step.knowHow).toBe(s0.knowHow + 50 - thresholdFor(0));
    expect(step.tricks.offers).toBe(1);
    expect(stepTricks(base(), 4000).tricks.offer).toBeNull();
  });

  it('a first offer arrives within two to three months of normal trade', () => {
    let s = base();
    let months = 0;
    while (!s.tricks.offer && months < 6) {
      s = playMonth(s).state;
      months++;
    }
    expect(months).toBeGreaterThanOrEqual(2);
    expect(months).toBeLessThanOrEqual(3);
  });

  it('endMonth waits for the pick; picking a new trick adds it, an owned one levels up', () => {
    let s = base();
    s = { ...s, tricks: { ...s.tricks, offer: ['secondWok', 'nightOwl', 'kopiQueue'] } };
    expect(applyAction(s, { type: 'endMonth' })).toEqual({ ok: false, error: 'decision-pending' });
    expect(applyAction(s, { type: 'pickTrick', id: 'earlyMarket' })).toEqual({ ok: false, error: 'not-offered' });
    const r = applyAction(s, { type: 'pickTrick', id: 'secondWok' });
    expect(r.ok && r.state.tricks.owned).toEqual([{ id: 'secondWok', level: 1 }]);
    expect(r.ok && r.rewards.map((x) => x.size)).toEqual(['medium']);
    const again = r.ok ? applyAction({ ...r.state, tricks: { ...r.state.tricks, offer: ['secondWok'] } }, { type: 'pickTrick', id: 'secondWok' }) : r;
    expect(again.ok && again.state.tricks.owned).toEqual([{ id: 'secondWok', level: 2 }]);
  });

  it('full slots need a swap, and a swap replaces the named trick', () => {
    const s = { ...own(base(), ['secondWok', 2], ['nightOwl', 1], ['kopiQueue', 1]), tricks: { owned: [{ id: 'secondWok', level: 2 }, { id: 'nightOwl', level: 1 }, { id: 'kopiQueue', level: 1 }], offer: ['earlyMarket'], offers: 3 } };
    expect(applyAction(s, { type: 'pickTrick', id: 'earlyMarket' })).toEqual({ ok: false, error: 'slots-full' });
    const r = applyAction(s, { type: 'pickTrick', id: 'earlyMarket', swap: 'nightOwl' });
    expect(r.ok && r.state.tricks.owned.map((o) => o.id)).toEqual(['secondWok', 'kopiQueue', 'earlyMarket']);
  });

  it('automated players pick the first offer and play on', () => {
    let s = base();
    for (let i = 0; i < 24; i++) s = playMonth(s).state;
    expect(s.tricks.owned.length).toBeGreaterThan(0);
    expect(s.tricks.offer === null || s.tricks.offers > 0).toBe(true);
    expect(firstTrickAnswer(base())).toEqual({ type: 'pickTrick', id: null });
  });
});

describe('each trick changes its target', () => {
  const has = (id: string) => TRICKS.some((t) => t.id === id);
  it('has sixteen tricks with three levels each, rising', () => {
    expect(TRICKS).toHaveLength(16);
    for (const t of TRICKS) expect(t.values[0] < t.values[2]).toBe(true);
  });

  it('second wok and quick hands raise capacity and set the rush prep', () => {
    expect(has('secondWok') && has('quickHands')).toBe(true);
    const s = base();
    const wok = own(s, ['secondWok', 1]);
    const hands = own(s, ['quickHands', 1]);
    expect(trickCapacityPct(wok)).toBe(110);
    expect(trickCapacityPct(hands)).toBe(110);
    expect(demandOf(wok).capacity).toBeGreaterThan(demandOf(s).capacity);
    expect(demandOf(wok).capacity).toBe(Math.round((demandOf(s).capacity * 110) / 100));
    expect(demandOf(s).capacity).toBeGreaterThan(capacityFor(s.stall!.dish) / 2);
    expect(rushPrep(wok).secondWok).toBe(true);
    expect(setupFor('normal', rushPrep(wok)).keepFirstWrong).toBe(true);
    expect(rushPrep(hands).quickHands).toBe(true);
    expect(setupFor('normal', rushPrep(hands)).lockMs).toBe(100);
    expect(setupFor('normal', rushPrep(s)).lockMs).toBe(400);
    expect(trickQualityPct(hands)).toBe(97);
    expect(trickCapacityPct(own(s, ['secondWok', 3]))).toBe(118);
  });

  it('secret chilli raises quality and appeal', () => {
    const s = own(base(), ['secretChilli', 1]);
    expect(trickQualityPct(s)).toBe(108);
    expect(demandOf(s).appeal).toBeGreaterThan(demandOf(base()).appeal);
  });

  it('kopi for the queue lifts the queue limit to 50%', () => {
    const s = own(base(), ['kopiQueue', 1]);
    expect(trickQueueLimitPct(base())).toBe(30);
    expect(trickQueueLimitPct(s)).toBe(50);
    expect(trickQueueLimitPct(own(base(), ['kopiQueue', 3]))).toBe(80);
  });

  it('night owl and handwritten sign bring customers; the sign does more at tourist spots', () => {
    const owl = own(base(), ['nightOwl', 1]);
    expect(trickDemandPct(owl, 'mixed')).toBe(112);
    expect(demandOf(owl).interested).toBeGreaterThan(demandOf(base()).interested);
    const sign = own(base(), ['handwrittenSign', 1]);
    expect(trickDemandPct(sign, 'mixed')).toBe(104);
    expect(trickDemandPct(sign, 'tourist')).toBe(108);
  });

  it('early market run and nothing wasted cut ingredient costs; nothing wasted only in quiet months', () => {
    const early = own(base(), ['earlyMarket', 1]);
    expect(trickIngredientPct(early, false)).toBe(95);
    expect(trickIngredientPct(base(), false)).toBe(100);
    const waste = own(base(), ['nothingWasted', 1]);
    expect(trickIngredientPct(waste, false)).toBe(100);
    expect(trickIngredientPct(waste, true)).toBe(90);
    expect(isQuiet(3000, 4000)).toBe(true);
    expect(isQuiet(3500, 4000)).toBe(false);
    const a = applyAction(early, { type: 'endMonth' });
    const b = applyAction(base(), { type: 'endMonth' });
    expect(a.ok && b.ok && a.state.lastReport!.ledger.ingredientsCents < b.state.lastReport!.ledger.ingredientsCents).toBe(true);
  });

  it('staff tire faster with early market run and night owl', () => {
    expect(trickTirePct(own(base(), ['earlyMarket', 1]))).toBe(125);
    expect(trickTirePct(own(base(), ['earlyMarket', 1], ['nightOwl', 1]))).toBe(150);
    const slow = applyAction(base(), { type: 'endMonth' });
    const fast = applyAction(own(base(), ['earlyMarket', 1], ['nightOwl', 1]), { type: 'endMonth' });
    expect(slow.ok && fast.ok && fast.state.crew.ownerFatigue > slow.state.crew.ownerFatigue).toBe(true);
  });
});
