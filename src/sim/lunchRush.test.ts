import { describe, expect, it } from 'vitest';
import { RUSH } from '../content/lunchRush';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { monthIndex } from './calendar';
import { drawOrders, FULL_PREP, NO_PREP, resultOf, scoreRush, setupFor, START_RUN, tapProblem, tapRun, type RushOrder, type RushTap } from './lunchRush';
import { seedStream, Stream } from './rng';
import { TAPPERS, tapRush, type TapperId } from './rushPlayers';
import { newGame, type GameState } from './state';

const EXPECTED: readonly (readonly [string, TapperId, boolean, number, number, number])[] = [
  ['Beginner', 'beginner', false, 16, 2, 63],
  ['Slower', 'slow', false, 21, 28, 79],
  ['Typical', 'typical', false, 28, 54, 102],
  ['Quick', 'fast', false, 38, 78, 127],
  ['Expert', 'expert', false, 50, 97, 158],
  ['Typical, all four upgrades', 'typical', true, 36, 79, 124],
];

function simulate(id: TapperId, upgrades: boolean, n = 1000) {
  const setup = setupFor('normal', upgrades ? FULL_PREP : NO_PREP);
  let pay = 0;
  let served = 0;
  let fire = 0;
  for (let i = 0; i < n; i++) {
    const { orders } = drawOrders(new Stream(seedStream(`expected-${i}`, 'rushes')), setup.plates);
    const taps = tapRush(TAPPERS[id], setup, orders, seedStream(`player-${i}`, 'rushes'));
    const r = scoreRush(setup, orders, taps);
    pay += r.payPct;
    served += r.served;
    fire += r.caughtFire ? 1 : 0;
  }
  return { pay: pay / n, served: served / n, fire: (fire * 100) / n };
}

describe('Lunch Rush expected results', () => {
  it.each(EXPECTED)('%s lands within 3 points of the table', (_name, id, up, served, fire, pay) => {
    const r = simulate(id, up);
    expect(Math.abs(r.pay - pay)).toBeLessThanOrEqual(3);
    expect(Math.abs(r.served - served)).toBeLessThanOrEqual(3);
    expect(Math.abs(r.fire - fire)).toBeLessThanOrEqual(3);
  });

  it('never pays more than twice the usual amount, however fast the taps', () => {
    const r = simulate('perfect', true, 200);
    expect(r.pay).toBeLessThanOrEqual(200);
  });
});

describe('Lunch Rush rules', () => {
  const setup = setupFor('normal', NO_PREP);
  const orders: RushOrder[] = Array.from({ length: 40 }, (_, i) => ({ plate: i % 3, big: false }));

  it('rejects impossible taps', () => {
    expect(tapProblem([{ plate: 0, ms: 100 }, { plate: 1, ms: 150 }], setup)).toBe('too-fast');
    expect(tapProblem([{ plate: 0, ms: 500 }, { plate: 1, ms: 400 }], setup)).toBe('out-of-order');
    expect(tapProblem([{ plate: 0, ms: RUSH.baseMs }], setup)).toBe('after-time-limit');
    expect(tapProblem([{ plate: 3, ms: 100 }], setup)).toBe('bad-plate');
    expect(tapProblem([{ plate: 0, ms: 1.5 }], setup)).toBe('bad-time');
    expect(tapProblem([{ plate: 0, ms: 100 }, { plate: 1, ms: 180 }], setup)).toBeNull();
  });

  it('locks the plates for 0.4 s after a wrong plate and resets the streak, keeping the customer', () => {
    let run = START_RUN;
    run = tapRun(setup, orders, run, { plate: 0, ms: 100 }).run;
    expect(run.streak).toBe(1);
    const wrong = tapRun(setup, orders, run, { plate: 0, ms: 300 });
    expect(wrong.kind).toBe('wrong');
    expect(wrong.run.streak).toBe(0);
    expect(wrong.run.index).toBe(1);
    expect(tapRun(setup, orders, wrong.run, { plate: 1, ms: 650 }).kind).toBe('ignored');
    expect(tapRun(setup, orders, wrong.run, { plate: 1, ms: 700 }).kind).toBe('served');
  });

  it('keeps the streak on the first wrong plate with the second wok, and locks 0.1 s with quick hands', () => {
    const prep = setupFor('normal', { ...NO_PREP, secondWok: true, quickHands: true });
    let run = tapRun(prep, orders, START_RUN, { plate: 0, ms: 100 }).run;
    run = tapRun(prep, orders, run, { plate: 0, ms: 200 }).run;
    expect(run.streak).toBe(1);
    expect(tapRun(prep, orders, run, { plate: 1, ms: 300 }).kind).toBe('served');
    run = tapRun(prep, orders, run, { plate: 1, ms: 300 }).run;
    run = tapRun(prep, orders, run, { plate: 0, ms: 400 }).run;
    expect(run.streak).toBe(0);
  });

  it('doubles points in Last Orders and counts big orders as three taps', () => {
    const big: RushOrder[] = [{ plate: 1, big: true }, ...orders];
    let run = START_RUN;
    for (const ms of [100, 200, 300]) run = tapRun(setup, big, run, { plate: 1, ms }).run;
    expect(run.served).toBe(1);
    expect(run.pointsX2).toBe(6);
    const late = tapRun(setup, orders, START_RUN, { plate: 0, ms: RUSH.baseMs - 1_000 });
    expect(late.gainX2).toBe(4);
  });

  it('gives the same result for the same taps', () => {
    const { orders: o } = drawOrders(new Stream(seedStream('same', 'rushes')), 3);
    const taps: RushTap[] = tapRush(TAPPERS.typical, setup, o, seedStream('same-p', 'rushes'));
    expect(scoreRush(setup, o, taps)).toEqual(scoreRush(setup, o, taps));
    expect(resultOf(START_RUN, 'normal').payPct).toBe(0);
  });

  it('relaxed mode has two plates, 30 seconds, one tap for big orders, and pays at most the usual amount', () => {
    const relaxed = setupFor('relaxed', NO_PREP);
    expect(relaxed.plates).toBe(2);
    expect(relaxed.durationMs).toBe(30_000);
    expect(relaxed.lockMs).toBe(0);
    expect(relaxed.bigTaps).toBe(1);
    const { orders: o } = drawOrders(new Stream(seedStream('relaxed', 'rushes')), 2);
    expect(scoreRush(relaxed, o, tapRush(TAPPERS.expert, relaxed, o, seedStream('rx', 'rushes'))).payPct).toBeLessThanOrEqual(100);
  });
});

describe('Lunch Rush in the game', () => {
  const until = (s: GameState) => {
    let state = s;
    for (let i = 0; i < 12 && !state.rush.offer; i++) state = playMonth(state, undefined, [], () => ({ type: 'rush', mode: 'delegate', taps: [] })).state;
    return state;
  };

  it('offers a rush every 3 to 5 months in the first three years and blocks the month end until answered', () => {
    let s = newGame('2015', 'cadence');
    const offers: number[] = [];
    while (s.month < monthIndex(2017, 12)) {
      if (s.rush.offer) offers.push(s.month);
      s = playMonth(s).state;
    }
    expect(offers.length).toBeGreaterThanOrEqual(6);
    for (let i = 1; i < offers.length; i++) {
      const gap = offers[i]! - offers[i - 1]!;
      expect(gap).toBeGreaterThanOrEqual(3);
      expect(gap).toBeLessThanOrEqual(5);
    }
    const offered = until(newGame('2015', 'block'));
    expect(applyAction(offered, { type: 'endMonth' })).toEqual({ ok: false, error: 'decision-pending' });
  });

  it('pays half when left to the staff, and pays for a played rush from the taps alone', () => {
    const s = until(newGame('2015', 'pay'));
    const staff = applyAction(s, { type: 'rush', mode: 'delegate', taps: [] });
    if (!staff.ok) throw new Error(staff.error);
    const setup = setupFor('normal', NO_PREP);
    const { orders } = drawOrders(new Stream(s.rng.rushes), setup.plates);
    const taps = tapRush(TAPPERS.typical, setup, orders, seedStream('pay-p', 'rushes'));
    const played = applyAction(s, { type: 'rush', mode: 'normal', taps });
    if (!played.ok) throw new Error(played.error);
    expect(played.state.cashCents - s.cashCents).toBeGreaterThan(staff.state.cashCents - s.cashCents);
    expect(played.rewards[0]?.size).toBe('medium');
    expect(applyAction(s, { type: 'rush', mode: 'normal', taps: [{ plate: 0, ms: 10 }, { plate: 0, ms: 20 }] })).toEqual({ ok: false, error: 'too-fast' });
  });
});
