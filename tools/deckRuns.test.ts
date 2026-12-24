import { expect, it } from 'vitest';
import { eventById } from '../src/sim/events';
import type { GameState } from '../src/sim/state';
import { M1_BOTS, playM1 } from './m1Bots';

it('over 1,000 full Balanced runs no random event comes up more than four times', () => {
  const balanced = M1_BOTS.find((b) => b.name === 'balanced')!;
  let worst = 0;
  for (let i = 0; i < 1000; i++) {
    let last: GameState | null = null;
    playM1(balanced, `deck-${i}`, Number.POSITIVE_INFINITY, (s) => (last = s));
    const counts = new Map<string, number>();
    for (const o of (last as GameState | null)?.events.history ?? []) {
      if (eventById(o.eventId).kind === 'random') counts.set(o.eventId, (counts.get(o.eventId) ?? 0) + 1);
    }
    worst = Math.max(worst, ...counts.values(), 0);
  }
  expect(worst).toBeLessThanOrEqual(4);
}, 60_000);
