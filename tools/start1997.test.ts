import { expect, it } from 'vitest';
import { EVENTS } from '../src/content/events';
import { monthIndex, yearOf } from '../src/sim/calendar';
import type { GameState } from '../src/sim/state';
import { M1_BOTS, playM1 } from './m1Bots';

it('a Balanced 1997 run wins a stall in 1997 and reaches January 2015 with the 2015 events still to come', () => {
  const bot = M1_BOTS.find((b) => b.name === 'balanced')!;
  const later = EVENTS.filter((e) => e.kind === 'scheduled' && e.date!.year >= 2015 && e.situations.includes('1997')).map((e) => e.id);
  expect(later.length).toBeGreaterThan(10);
  let checked = 0;
  for (let i = 0; i < 10 && checked < 3; i++) {
    let at2015: GameState | null = null;
    let last: GameState | null = null;
    const o = playM1(bot, `y97-${i}`, monthIndex(2016, 1) - monthIndex(1997, 1), (s) => {
      if (s.month === monthIndex(2015, 1)) at2015 = s;
      last = s;
    }, '1997');
    if (!o.survived || o.stallMonth === null || !at2015) continue;
    expect(yearOf(o.start + o.stallMonth)).toBe(1997);
    const fired = new Set((at2015 as GameState).events.history.map((h) => h.eventId));
    for (const id of later) expect(fired.has(id), id).toBe(false);
    expect((last as GameState | null)?.events.history.some((h) => h.eventId === 'haze2015')).toBe(true);
    checked++;
  }
  expect(checked).toBe(3);
}, 60_000);
