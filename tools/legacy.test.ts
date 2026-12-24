import { expect, it } from 'vitest';
import type { Action } from '../src/sim/actions';
import { legacyOf } from '../src/sim/legacy';
import type { GameState } from '../src/sim/state';
import { M1_BOTS, playM1 } from './m1Bots';

const GROWTH: readonly Action['type'][] = ['openSecondStall', 'openUnit', 'trainAssistant'];

it('a steady single-stall fixed game earns a named title and a respectable score', () => {
  const base = M1_BOTS.find((b) => b.name === 'balanced')!;
  const steady = { ...base, decide: (s: GameState, rng: Parameters<typeof base.decide>[1]) => base.decide(s, rng).filter((a) => !GROWTH.includes(a.type)) };
  let last: GameState | null = null;
  const seed = ['steady-0', 'steady-1', 'steady-2', 'steady-3'].find((x) => playM1(steady, x, Number.POSITIVE_INFINITY).survived)!;
  playM1(steady, seed, Number.POSITIVE_INFINITY, (s) => (last = s));
  const s = last as GameState | null;
  expect(s!.branches).toHaveLength(0);
  const l = legacyOf(s!);
  expect(l.title).not.toBe('closedWithDignity');
  expect(l.score).toBeGreaterThanOrEqual(400);
});
