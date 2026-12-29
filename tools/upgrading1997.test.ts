import { expect, it } from 'vitest';
import { monthIndex } from '../src/sim/calendar';
import { M1_BOTS, playM1 } from './m1Bots';

it('Balanced gets through its centre closing for upgrading in most 1997 runs', () => {
  const bot = M1_BOTS.find((b) => b.name === 'balanced')!;
  let closed = 0;
  let through = 0;
  for (let i = 0; i < 200; i++) {
    let hit = false;
    let after = false;
    playM1(bot, `up-${i}`, monthIndex(2004, 1) - monthIndex(1997, 1), (s) => {
      if (s.events.history.some((h) => h.eventId === 'upgradeClosure2002')) hit = true;
      if (hit && s.month === monthIndex(2004, 1) && !s.closed) after = true;
    }, '1997');
    if (hit) closed++;
    if (after) through++;
  }
  console.log(`upgrading: ${through} of ${closed} got through`);
  expect(closed).toBeGreaterThan(100);
  expect(through / closed).toBeGreaterThan(0.8);
}, 120_000);
