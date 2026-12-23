import { describe, expect, it } from 'vitest';
import type { Action } from './actions';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { FINAL_MONTH, monthIndex } from './calendar';
import { replay, stateHash, type Run } from './run';
import { newGame, RULES_VERSION, type GameState } from './state';

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
}

function months(seed: string, n: number, extra: (i: number) => Action[] = () => []): Action[] {
  let state = newGame('2015', seed);
  const out: Action[] = [];
  for (let i = 0; i < n && !state.finished; i++) {
    const r = playMonth(state, undefined, extra(i));
    state = r.state;
    out.push(...r.actions);
  }
  return out;
}

const run = (seed: string, actions: Action[]): Run => ({ situation: '2015', seed, rulesVersion: RULES_VERSION, actions });

describe('simulation core', () => {
  it('gives an identical final state for the same seed and actions', () => {
    const actions = months('fixed-seed', 24, (i) => (i % 5 === 0 ? [{ type: 'setPrice', priceCents: 350 + i }] : []));
    const a = replay(run('fixed-seed', actions));
    const b = replay(run('fixed-seed', actions));
    expect(a.state).toEqual(b.state);
    expect(a.rewards).toEqual(b.rewards);
    expect(stateHash(a.state)).toBe(stateHash(b.state));
  });

  it('differs with a different seed or different actions', () => {
    const base = replay(run('one', months('one', 12))).state;
    expect(stateHash(replay(run('two', months('two', 12))).state)).not.toBe(stateHash(base));
    const priced = months('one', 12, (i) => (i === 0 ? [{ type: 'setPrice', priceCents: 400 }] : []));
    expect(stateHash(replay(run('one', priced)).state)).not.toBe(stateHash(base));
  });

  it('never mutates the input state', () => {
    let state: GameState = deepFreeze(newGame('2015', 'frozen'));
    for (const action of months('frozen', 6)) {
      const r = applyAction(state, action);
      if (!r.ok) throw new Error(r.error);
      state = deepFreeze(r.state);
    }
    expect(state.month).toBe(monthIndex(2015, 7));
  });

  it('holds money in whole cents', () => {
    const { state } = replay(run('cents', months('cents', 24, () => [{ type: 'setPrice', priceCents: 377 }])));
    expect(Number.isSafeInteger(state.cashCents)).toBe(true);
    expect(Number.isSafeInteger(state.lastReport?.revenueCents)).toBe(true);
  });

  it('starts each situation in its first month', () => {
    expect(newGame('1965', 's').month).toBe(monthIndex(1965, 1));
    expect(newGame('1997', 's').month).toBe(monthIndex(1997, 1));
    expect(newGame('2015', 's').month).toBe(monthIndex(2015, 1));
  });

  it('ends after December 2026', () => {
    const total = FINAL_MONTH - monthIndex(2015, 1) + 1;
    const { state } = replay(run('end', months('end', total)));
    expect(state.finished).toBe(true);
    expect(applyAction(state, { type: 'endMonth' })).toEqual({ ok: false, error: 'run-finished' });
  });

  it('rejects illegal actions and other rules versions', () => {
    expect(applyAction(newGame('2015', 's'), { type: 'setPrice', priceCents: 1.5 }).ok).toBe(false);
    expect(() => replay(run('s', [{ type: 'setPrice', priceCents: -1 }]))).toThrow(/action 0/);
    expect(() => replay({ ...run('s', []), rulesVersion: RULES_VERSION + 1 })).toThrow(/rules version/);
  });
});
