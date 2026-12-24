import { describe, expect, it } from 'vitest';
import { RUSH } from '../content/lunchRush';
import { applyAction } from './actions';
import { NO_PREP, payPct, rushOrders, setupFor, specialFor, START_RUN, tapRun, withSpecial, type RushOrder, type RushRun } from './lunchRush';
import { TAPPERS, tapRush } from './rushPlayers';
import { seedStream } from './rng';
import { newGame, type GameState } from './state';

const setup = setupFor('normal', NO_PREP);
const plain: RushOrder[] = Array.from({ length: 30 }, (_, i) => ({ plate: i % 3, big: false }));
const at = (kind: 'uncle' | 'tourist' | 'writer') => withSpecial(plain, { kind, index: 0 });

/** Serves the front customer with the right plate as many times as the order needs. */
function serve(orders: readonly RushOrder[], run: RushRun = START_RUN, ms = 1_000): RushRun {
  let r = run;
  const o = orders[r.index]!;
  for (let k = 0; k < (o.big ? setup.bigTaps : 1); k++) r = tapRun(setup, orders, r, { plate: o.plate, ms: ms + k * 200 }).run;
  return r;
}

describe('special Lunch Rush customers', () => {
  it('each rush has one special customer, fixed by the seed and month, and shown in the orders', () => {
    const s = { ...newGame('2015', 'special'), rush: { ...newGame('2015', 'special').rush, offer: { month: 600 } } };
    const sp = specialFor(s);
    expect(RUSH.specials).toContain(sp.kind);
    const orders = rushOrders(s as GameState, 'normal').orders;
    expect(orders.filter((o) => o.special)).toEqual([expect.objectContaining({ special: sp.kind })]);
    expect(orders[sp.index]!.special).toBe(sp.kind);
  });

  it('Fussy Uncle pays a bonus when served right, and costs points and a longer lock when served wrong', () => {
    const normal = serve(plain);
    const uncle = serve(at('uncle'));
    expect(uncle.pointsX2 - normal.pointsX2).toBe(RUSH.uncleBonusHalves);
    const warmed = { ...START_RUN, pointsX2: 10 };
    const wrong = tapRun(setup, at('uncle'), warmed, { plate: 2, ms: 1_000 }).run;
    expect(wrong.pointsX2).toBe(10 - RUSH.uncleLossHalves);
    expect(wrong.lockedUntilMs - 1_000).toBe(setup.lockMs * RUSH.uncleLockFactor);
    expect(wrong.special).toBe('upset');
  });

  it('the Tourist is always a big order, with a bonus once it is done', () => {
    const orders = at('tourist');
    expect(orders[0]!.big).toBe(true);
    const done = serve(orders);
    expect(done.served).toBe(1);
    expect(done.special).toBe('pleased');
    expect(done.pointsX2).toBeGreaterThanOrEqual(RUSH.touristBonusHalves);
  });

  it('the Food Writer doubles the points; a clean serve adds fame and a wrong plate costs reputation', () => {
    const warmed: RushRun = { ...START_RUN, streak: 5 };
    expect(serve(at('writer'), warmed).pointsX2).toBe(2 * serve(plain, warmed).pointsX2);
    const writerMonth = Array.from({ length: 400 }, (_, i) => 500 + i).find((m) => specialFor({ seed: 'w', month: m }).kind === 'writer')!;
    const base = newGame('2015', 'w');
    const s: GameState = { ...base, month: writerMonth, rush: { ...base.rush, offer: { month: writerMonth } } };
    const sp = specialFor(s);
    const orders = rushOrders(s, 'normal').orders;
    const taps: { plate: number; ms: number }[] = [];
    let ms = 0;
    for (let i = 0; i <= sp.index; i++) {
      const o = orders[i]!;
      for (let k = 0; k < (o.big ? setup.bigTaps : 1); k++) taps.push({ plate: o.plate, ms: (ms += 150) });
    }
    const r = applyAction(s, { type: 'rush', mode: 'normal', taps });
    if (!r.ok) throw new Error(r.error);
    expect(r.state.fame.buzz).toBe(s.fame.buzz + RUSH.writerBuzz);
    expect(r.state.rush.last!.special).toEqual({ kind: 'writer', outcome: 'pleased' });
    const wrongTaps = [...taps.slice(0, -1), { plate: (orders[sp.index]!.plate + 1) % setup.plates, ms: taps[taps.length - 1]!.ms }];
    const w = applyAction(s, { type: 'rush', mode: 'normal', taps: wrongTaps });
    if (!w.ok) throw new Error(w.error);
    expect(w.state.reputation).toBe(s.reputation + RUSH.writerReputation);
  });

  it('however fast the taps, no rush pays more than twice the usual amount', () => {
    for (const kind of RUSH.specials) {
      const orders = withSpecial(plain, { kind, index: 3 });
      const taps = tapRush(TAPPERS.fast, setup, orders, seedStream('cap', 'rushes'));
      let run = START_RUN;
      for (const t of taps) run = tapRun(setup, orders, run, t).run;
      expect(payPct({ ...run, pointsX2: run.pointsX2 + 10_000 }, 'normal')).toBeLessThanOrEqual(RUSH.maxPayPct);
    }
  });
});
