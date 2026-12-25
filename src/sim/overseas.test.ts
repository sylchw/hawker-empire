import { describe, expect, it } from 'vitest';
import { CITIES } from '../content/overseas';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { branchMonth, currencyPct, overseasBlocker, overseasPct, stageOf } from './branches';
import { monthIndex } from './calendar';
import { dishRateCents } from './month';
import { eligible, eventById } from './events';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';

const ok = (s: GameState, a: Parameters<typeof applyAction>[1]): GameState => {
  const r = applyAction(s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
};

/** A 2022 business with two stalls, two units, a kitchen cooking everything and a company outlet. */
function ready(): GameState {
  const s0 = withBaselineAssistant(newGame('2015', 'overseas'));
  const month = monthIndex(2022, 1);
  let s: GameState = { ...s0, month, priceCents: Math.round(dishRateCents(month, 'chickenRice') / 10) * 10, reputation: 85, cashCents: 80_000_000, stall: { ...s0.stall!, leaseEndMonth: month + 60 }, crew: { ...s0.crew, assistant: { ...s0.crew.assistant!, trained: 1, loyalty: 80 } }, profitStreak: 5 };
  s = ok(s, { type: 'openSecondStall', centre: 'cbdFoodCentre', dish: s.stall!.dish });
  s = ok(s, { type: 'openUnit', centre: 'estateCoffeeShop', dish: s.stall!.dish });
  s = ok(s, { type: 'openUnit', centre: 'mallFoodCourt', dish: s.stall!.dish });
  s = ok(ok(s, { type: 'openKitchen' }), { type: 'setKitchenShare', sharePct: 100 });
  s = ok(s, { type: 'openOutlet', centre: 'cityMall', franchise: false });
  return { ...s, events: { ...s.events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER } };
}

describe('overseas', () => {
  it('needs a kitchen, an outlet and a strong name, and opens stage 7', () => {
    const r = ready();
    expect(overseasBlocker({ ...r, reputation: 70 }, 'perth')).toBe('need-name');
    expect(overseasBlocker({ ...r, branches: r.branches.filter((b) => b.kind !== 'outlet') }, 'perth')).toBe('need-outlet');
    expect(stageOf(ok(r, { type: 'openOverseas', city: 'johorBahru' }))).toBe(7);
  });

  it('each city has its own taste and its own currency swing', () => {
    let s = ready();
    for (const c of CITIES) s = ok(s, { type: 'openOverseas', city: c.id });
    for (const c of CITIES) {
      const b = s.branches.find((x) => x.city === c.id)!;
      expect(overseasPct(s, b)).toBe(Math.round(((c.tastes[b.dish] ?? 95) * c.distancePct) / 100));
      const rates = Array.from({ length: 10 }, (_, i) => currencyPct({ ...s, month: monthIndex(2016 + i, 1) }, c.id));
      expect(Math.min(...rates)).toBeGreaterThanOrEqual(100 - c.swingPct);
      expect(Math.max(...rates)).toBeLessThanOrEqual(100 + c.swingPct);
      expect(new Set(rates).size).toBeGreaterThan(1);
    }
    const laksa = { ...s.branches.find((x) => x.city === 'melbourne')!, dish: 'laksa' };
    const kopi = { ...laksa, dish: 'kopiToast' };
    expect(overseasPct(s, laksa)).toBeGreaterThan(overseasPct(s, kopi));
  });

  it('shipping only part of the spice mix lets the taste drift abroad', () => {
    const s = ok(ready(), { type: 'openOverseas', city: 'perth' });
    const b = s.branches.find((x) => x.city === 'perth')!;
    expect(overseasPct(ok(s, { type: 'setKitchenShare', sharePct: 50 }), b)).toBeLessThan(overseasPct(s, b));
  });

  it('a new city knows you by its own name, which grows toward the brand', () => {
    let s = ok(ready(), { type: 'openOverseas', city: 'kualaLumpur' });
    expect(s.branches.find((x) => x.city === 'kualaLumpur')!.localReputation).toBe(35);
    for (let i = 0; i < 6; i++) s = playMonth(s).state;
    const kl = s.branches.find((x) => x.city === 'kualaLumpur')!;
    expect(kl.localReputation).toBe(47);
    expect(kl.localReputation).not.toBe(s.reputation);
  });

  it('R28: signing the quiet suburban mall in a hurry loses money even with a good brand', () => {
    let s = ready();
    expect(eligible(eventById('overseasMall'), s.events, { situation: '2015', month: s.month, stage: 'stall', business: { stage: 6, franchise: false } })).toBe(true);
    s = { ...s, events: { ...s.events, pending: [{ eventId: 'overseasMall', textIndex: 0, month: s.month }] } };
    s = ok(s, { type: 'choose', eventId: 'overseasMall', choiceId: 'signQuickly' });
    const mall = s.branches.find((b) => b.centre === 'suburbMall')!;
    expect(mall).toBeDefined();
    for (let i = 0; i < 12; i++) s = playMonth(s).state;
    expect(branchMonth(s, s.branches.find((b) => b.centre === 'suburbMall')!).profitCents).toBeLessThan(0);
    const checked = ok({ ...ready(), events: { ...ready().events, pending: [{ eventId: 'overseasMall', textIndex: 0, month: s.month }] } }, { type: 'choose', eventId: 'overseasMall', choiceId: 'checkFootfall' });
    expect(checked.branches.some((b) => b.centre === 'suburbMall')).toBe(false);
  });
});

it('a nearby city site makes money once its own name has grown', () => {
  let s = ready();
  for (const c of ['johorBahru', 'kualaLumpur']) s = ok(s, { type: 'openOverseas', city: c });
  const first = playMonth(s).state.lastReport!.sites!.filter((l) => l.centre === 'jbSite' || l.centre === 'klSite');
  for (let i = 0; i < 12; i++) s = playMonth(s).state;
  const later = s.lastReport!.sites!.filter((l) => l.centre === 'jbSite' || l.centre === 'klSite');
  for (const l of first) expect(l.profitCents).toBeLessThan(0);
  for (const l of later) expect(l.profitCents).toBeGreaterThan(0);
});
