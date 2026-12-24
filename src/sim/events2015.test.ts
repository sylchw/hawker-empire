import { describe, expect, it } from 'vitest';
import { EVENTS } from '../content/events';
import { RUSH } from '../content/lunchRush';
import { playMonth } from './autoplay';
import { monthIndex } from './calendar';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';

const start = (): GameState => {
  const s = withBaselineAssistant(newGame('2015', 'events-2015'));
  return { ...s, cashCents: 1_000_000_000, events: { ...s.events, deck: [], nextRandomMonth: 1_000_000 } };
};

/** Jumps to a month with the lease running, then plays month by month. */
function at(month: number, dish = 'chickenRice'): GameState {
  const s = start();
  return { ...s, month, stall: { ...s.stall!, dish, leaseEndMonth: month + 36 } };
}

describe('scheduled events 37 to 59', () => {
  const dated = EVENTS.filter((e) => e.kind === 'scheduled' && e.date!.year >= 2015);
  it('covers every scheduled event from 37 to 59', () => expect(dated.map((e) => Number(e.ref)).sort((a, b) => a - b)).toEqual(Array.from({ length: 23 }, (_, i) => 37 + i)));
  for (const e of dated) {
    it(`${e.ref} ${e.id}: hint first, then the event, then its effect in the report`, () => {
      const month = monthIndex(e.date!.year, e.date!.month);
      let s = at(month - e.warningMonths - 1);
      s = playMonth(s).state;
      expect(s.month).toBe(month - e.warningMonths);
      expect(s.events.news.map((n) => n.text)).toContain(e.warning);
      expect(s.events.pending.map((p) => p.eventId)).not.toContain(e.id);
      while (s.month < month) s = playMonth(s).state;
      expect(s.events.pending.map((p) => p.eventId)).toContain(e.id);
      s = playMonth(s).state;
      expect(s.lastReport!.effects.map((f) => f.eventId)).toContain(e.id);
    });
  }

  it('the chicken ban only reaches stalls that cook chicken', () => {
    const month = monthIndex(2022, 6);
    const kwayTeow = playMonth(at(month - 1, 'charKwayTeow')).state;
    expect(kwayTeow.events.pending.map((p) => p.eventId)).not.toContain('chickenBan2022');
    const rice = playMonth(at(month - 1)).state;
    expect(rice.events.pending.map((p) => p.eventId)).toContain('chickenBan2022');
  });

  it('a price choice changes the menu price once', () => {
    const month = monthIndex(2023, 3);
    let s = at(month - 1);
    while (s.month < month) s = playMonth(s).state;
    const before = s.priceCents;
    s = playMonth(s, (_s, id, ids) => (id === 'prices2023' ? 'raise' : ids[0]!)).state;
    expect(s.priceCents).toBe(before + 30);
  });

  it('Covid months are quiet: no Lunch Rush while they run', () => {
    for (const id of ['covid2020', 'covid2021', 'seafoodCut2021']) expect(RUSH.blockedEvents).toContain(id);
  });
});
