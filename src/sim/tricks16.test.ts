import { describe, expect, it } from 'vitest';
import { TRICK_COMBOS, TRICKS } from '../content/tricks';
import { applyAction } from './actions';
import { monthIndex } from './calendar';
import { stepFame, newFame } from './fame';
import { newHygiene, stepHygiene } from './hygiene';
import { monthDemand } from './month';
import { seedStream, Stream } from './rng';
import { newGame, type GameState } from './state';
import { stepSupply } from './supply';
import { trickBonus } from './tricks';

const own = (s: GameState, id: string, level = 1): GameState => ({ ...s, tricks: { ...s.tricks, owned: [{ id, level }] } });
const base = (): GameState => newGame('2015', 'tricks16');
const sold = (s: GameState) => monthDemand(s, new Stream(seedStream('t16', 'customers')))!;

describe('sixteen tricks', () => {
  it('there are sixteen, each with a combination that exists', () => {
    expect(TRICKS).toHaveLength(16);
    for (const t of TRICKS) expect(TRICKS.map((x) => x.id)).toContain(TRICK_COMBOS[t.id]);
  });

  it('Old regulars: a high price costs fewer customers', () => {
    const dear = { ...base(), priceCents: 500 };
    expect(sold(own(dear, 'oldRegulars')).attracted).toBeGreaterThan(sold(dear).attracted);
  });

  it('Good neighbour: rivals pull fewer customers away', () => {
    expect(sold(own(base(), 'goodNeighbour')).attracted).toBeGreaterThan(sold(base()).attracted);
  });

  it("Auntie's network: the haze warning arrives a month earlier", () => {
    let s = own({ ...base(), events: { ...base().events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER } }, 'auntiesNetwork');
    s = { ...s, month: monthIndex(2015, 6) };
    const r = applyAction(s, { type: 'endMonth' });
    if (!r.ok) throw new Error(r.error);
    expect(r.state.events.news.map((n) => n.text)).toContain('event.haze2015.warning');
  });

  it('Clean counter, Social savvy and Market friend add to hygiene, buzz and relationship each month', () => {
    const s = own(base(), 'cleanCounter', 2);
    const m = { seed: 'x', month: monthIndex(2015, 3), busyPct: 50, fatigue: 0 };
    expect(stepHygiene(newHygiene(), { ...m, bonus: trickBonus(s, 'hygieneChange') }).hygiene.level - stepHygiene(newHygiene(), m).hygiene.level).toBe(2);
    const f = { seed: 'x', month: monthIndex(2015, 3), reputation: 50, eventFame: 0, grade: null };
    expect(stepFame(newFame(), { ...f, bonus: trickBonus(own(base(), 'socialSavvy', 3), 'buzz') }).buzz).toBe(3);
    const sup = { main: 'wholesaler', backup: null, relationship: {} };
    expect(stepSupply(sup, 0, trickBonus(own(base(), 'marketFriend'), 'relationshipGain')).relationship.wholesaler).toBe(3);
  });

  it('Warm welcome: regulars gain heart faster', () => {
    const month = monthIndex(2016, 1);
    const s0 = base();
    const s: GameState = { ...s0, month, stall: { ...s0.stall!, leaseEndMonth: month + 36 }, cashCents: 100_000_000 };
    const plain = applyAction(s, { type: 'endMonth' });
    const warm = applyAction(own(s, 'warmWelcome'), { type: 'endMonth' });
    if (!plain.ok || !warm.ok) throw new Error('month');
    expect(warm.state.regulars.list[0]!.heart - plain.state.regulars.list[0]!.heart).toBe(2);
  });

  it('Steady flame: a Perfect Lunch Rush adds buzz', () => {
    expect(trickBonus(own(base(), 'steadyFlame', 3), 'perfectBuzz')).toBe(18);
  });
});
