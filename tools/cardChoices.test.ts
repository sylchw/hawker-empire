import { expect, it } from 'vitest';
import { eventById } from '../src/sim/events';
import type { GameState } from '../src/sim/state';
import { M1_BOTS, playM1 } from './m1Bots';

/** Share of the best tenth's picks that went to each card's most-picked choice, for cards seen often enough. */
export function topChoiceShares(games: number): Map<string, number> {
  const base = M1_BOTS.find((b) => b.name === 'balanced')!;
  const bot = { ...base, choose: (_s: GameState, ids: readonly string[], rng: { below(n: number): number }) => ids[rng.below(ids.length)]! };
  const runs = Array.from({ length: games }, (_, i) => {
    let last: GameState | null = null;
    const out = playM1(bot, `cards-${i}`, Number.POSITIVE_INFINITY, (s) => (last = s));
    return { cash: out.endCashCents, history: (last as GameState | null)?.events.history ?? [] };
  });
  const best = [...runs].sort((a, b) => b.cash - a.cash).slice(0, Math.ceil(games / 10));
  const picks = new Map<string, Map<string, number>>();
  for (const r of best) {
    for (const o of r.history) {
      if (eventById(o.eventId).kind !== 'random') continue;
      const m = picks.get(o.eventId) ?? new Map<string, number>();
      m.set(o.choiceId, (m.get(o.choiceId) ?? 0) + 1);
      picks.set(o.eventId, m);
    }
  }
  const shares = new Map<string, number>();
  for (const [id, m] of picks) {
    const total = [...m.values()].reduce((a, b) => a + b, 0);
    if (total >= 20) shares.set(id, Math.max(...m.values()) / total);
  }
  return shares;
}

it('no choice of any random card is taken by more than 80% of the best tenth of 1,000 Balanced runs', () => {
  const shares = topChoiceShares(1000);
  expect(shares.size).toBeGreaterThan(20);
  const over = [...shares].filter(([, s]) => s > 0.8).map(([id, s]) => `${id} ${Math.round(s * 100)}%`);
  expect(over).toEqual([]);
}, 120_000);
