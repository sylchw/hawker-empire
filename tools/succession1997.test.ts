import { expect, it } from 'vitest';
import { successionOf } from '../src/sim/succession';
import type { GameState } from '../src/sim/state';
import { M1_BOTS, playM1 } from './m1Bots';

it('Balanced hands over once in most 1997 runs that last to 2026', () => {
  const bot = M1_BOTS.find((b) => b.name === 'balanced')!;
  const counts: number[] = [];
  for (let i = 0; i < 200; i++) {
    let last: GameState | null = null;
    const o = playM1(bot, `succ-${i}`, Number.POSITIVE_INFINITY, (s) => {
      last = s;
    }, '1997');
    if (o.survived && last) counts.push(successionOf(last).handovers);
  }
  const once = counts.filter((n) => n === 1).length;
  console.log(`handovers in ${counts.length} surviving runs: once ${once}, none ${counts.filter((n) => n === 0).length}, more ${counts.filter((n) => n > 1).length}`);
  expect(counts.length).toBeGreaterThan(80);
  expect(once / counts.length).toBeGreaterThan(0.5);
}, 240_000);
