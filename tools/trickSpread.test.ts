import { expect, it } from 'vitest';
import { TRICKS } from '../src/content/tricks';
import type { GameState } from '../src/sim/state';
import { M1_BOTS, playM1 } from './m1Bots';

it('no trick appears in more than 60% of the best tenth of 1,000 Balanced runs', () => {
  const bot = M1_BOTS.find((b) => b.name === 'balanced')!;
  const runs = Array.from({ length: 1000 }, (_, i) => {
    let last: GameState | null = null;
    const out = playM1(bot, `tricks-${i}`, Number.POSITIVE_INFINITY, (s) => (last = s));
    return { cash: out.endCashCents, tricks: ((last as GameState | null)?.tricks.owned ?? []).map((o) => o.id) };
  });
  const best = [...runs].sort((a, b) => b.cash - a.cash).slice(0, 100);
  const shares = TRICKS.map((t) => ({ id: t.id, pct: best.filter((r) => r.tricks.includes(t.id)).length }));
  expect(shares.filter((s) => s.pct > 60)).toEqual([]);
  expect(shares.filter((s) => s.pct > 0).length).toBeGreaterThan(8);
}, 120_000);
