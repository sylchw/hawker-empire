import { describe, expect, it } from 'vitest';
import { EVENTS } from '../content/events';
import { recallLines } from './recall';
import { playMonth, type Chooser } from '../sim/autoplay';
import { monthIndex } from '../sim/calendar';
import { eventById } from '../sim/events';
import { withBaselineAssistant } from '../sim/staff';
import { newGame, type GameState } from '../sim/state';

/** Long returns, like the student's 8 to 15 years, only fit the 1997 and 1965 runs. */
const start = (long = false): GameState => {
  const s = withBaselineAssistant(newGame(long ? '1997' : '2015', 'returns'));
  // Spotless, so a long wait never costs the licence.
  return { ...s, cashCents: 1_000_000_000, hygiene: { ...s.hygiene, level: 100, cleaning: 'thorough', equipment: true, course: true }, events: { ...s.events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER } };
};

/** A state with one card waiting to be answered. */
const withCard = (s: GameState, eventId: string): GameState => ({ ...s, events: { ...s.events, pending: [{ eventId, textIndex: 0, month: s.month }] } });

const choosing = (eventId: string, choiceId: string): Chooser => (_s, id, ids) => (id === eventId ? choiceId : ids[0]!);

describe('choices that come back', () => {
  const returns = EVENTS.filter((e) => e.kind === 'return');

  it('ships at least three', () => expect(returns.length).toBeGreaterThanOrEqual(3));

  for (const r of returns) {
    const from = r.recalls!;
    const link = eventById(from.event).choices.find((c) => c.id === from.choice)!.returns!;

    it(`${r.id} comes back ${link.minMonths} to ${link.maxMonths} months after ${from.event}.${from.choice}, and the report names it`, () => {
      const long = link.maxMonths > 120;
      const begin = { ...start(long), month: monthIndex(long ? 1997 : 2015, 6) };
      let s = playMonth(withCard(begin, from.event), choosing(from.event, from.choice)).state;
      const chosen = begin.month;
      let came = -1;
      while (s.month <= chosen + link.maxMonths && came < 0) {
        if (s.events.pending.some((p) => p.eventId === r.id)) came = s.month;
        else s = playMonth(s).state;
      }
      expect(came - chosen).toBeGreaterThanOrEqual(link.minMonths);
      expect(came - chosen).toBeLessThanOrEqual(link.maxMonths);
      s = playMonth(s).state;
      const lines = recallLines(s, s.lastReport!);
      expect(lines).toHaveLength(1);
      expect(lines[0]).toContain(long ? 'Jun 1997' : 'Jun 2015');
    });

    it(`${r.id} never comes back after a different choice`, () => {
      const other = eventById(from.event).choices.find((c) => c.id !== from.choice && c.returns?.event !== r.id)!;
      const long = link.maxMonths > 120;
      let s = playMonth(withCard({ ...start(long), month: monthIndex(long ? 1997 : 2015, 6) }, from.event), choosing(from.event, other.id)).state;
      for (let i = 0; i < link.maxMonths + 2 && !s.finished; i++) {
        expect(s.events.pending.map((p) => p.eventId)).not.toContain(r.id);
        s = playMonth(s).state;
      }
    });
  }
});
