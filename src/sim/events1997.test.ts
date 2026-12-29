import { describe, expect, it } from 'vitest';
import { EVENTS } from '../content/events';
import { playMonth } from './autoplay';
import { monthIndex } from './calendar';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';

const start = (situation: '1997' | '2015' = '1997'): GameState => {
  const s = withBaselineAssistant(newGame(situation, 'events-1997'));
  return { ...s, cashCents: 1_000_000_000, events: { ...s.events, deck: [], nextRandomMonth: 1_000_000 } };
};

/** Jumps to a month with the lease running, then plays month by month. */
function at(month: number, dish = 'chickenRice'): GameState {
  const s = start();
  return { ...s, month, stall: { ...s.stall!, dish, leaseEndMonth: month + 36 } };
}

const firstDish = (e: (typeof EVENTS)[number]) => e.dishes?.[0] ?? 'chickenRice';

describe('scheduled events 19 to 36', () => {
  const dated = EVENTS.filter((e) => e.kind === 'scheduled' && e.date!.year >= 1997 && e.date!.year <= 2014);
  it('covers every scheduled event from 19 to 36', () => expect(dated.filter((e) => /^\d+$/.test(e.ref)).map((e) => Number(e.ref)).sort((a, b) => a - b)).toEqual(Array.from({ length: 18 }, (_, i) => 19 + i)));
  for (const e of dated) {
    it(`${e.ref} ${e.id}: hint first, then the event in its month, then its effect in the report`, () => {
      const month = monthIndex(e.date!.year, e.date!.month);
      let s = { ...at(month - e.warningMonths - 1, firstDish(e)), reputation: e.minReputation ?? 50 };
      s = playMonth(s).state;
      expect(s.events.news.map((n) => n.text)).toContain(e.warning);
      expect(s.events.pending.map((p) => p.eventId)).not.toContain(e.id);
      while (s.month < month) s = playMonth(s).state;
      expect(s.events.pending.map((p) => p.eventId)).toContain(e.id);
      const wait = Math.min(...e.choices[0]!.effects.map((f) => f.startOffset));
      for (let i = 0; i <= wait; i++) s = playMonth(s).state;
      expect(s.lastReport!.effects.map((f) => f.eventId)).toContain(e.id);
    });
  }

  it('SARS cuts demand by about a third for two months, then lets go', () => {
    let s = playMonth(at(monthIndex(2003, 3))).state;
    const sars = (x: GameState) => x.lastReport!.effects.filter((f) => f.eventId === 'sars2003' && f.target === 'demandPct').reduce((n, f) => n + f.amount, 0);
    s = playMonth(s).state;
    expect(sars(s)).toBe(-30);
    s = playMonth(s).state;
    expect(sars(s)).toBe(-30);
    s = playMonth(s).state;
    expect(sars(s)).toBe(0);
  });

  it('the pork and chicken bans only reach stalls that cook them', () => {
    const nipah = monthIndex(1999, 3);
    expect(playMonth(at(nipah - 1, 'laksa')).state.events.pending.map((p) => p.eventId)).not.toContain('nipah1999');
    expect(playMonth(at(nipah - 1, 'bakChorMee')).state.events.pending.map((p) => p.eventId)).toContain('nipah1999');
    const flu = monthIndex(2004, 8);
    expect(playMonth(at(flu - 1, 'charKwayTeow')).state.events.pending.map((p) => p.eventId)).not.toContain('birdFlu2004');
    expect(playMonth(at(flu - 1, 'chickenRice')).state.events.pending.map((p) => p.eventId)).toContain('birdFlu2004');
  });

  it('the cook-off only comes to a stall with a strong name', () => {
    const month = monthIndex(2013, 7);
    const queued = (reputation: number) => playMonth({ ...at(month - 1), reputation }).state.events.pending.map((p) => p.eventId);
    expect(queued(80)).toContain('cookOff2013');
    expect(queued(50)).not.toContain('cookOff2013');
  });

  it('none of them reach a 2015 run', () => {
    for (const e of dated) expect(e.situations).not.toContain('2015');
  });
});
