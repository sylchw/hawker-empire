import { describe, expect, it } from 'vitest';
import { TICKET_TEMPLATES } from '../content/tickets';
import { playMonth } from './autoplay';
import { monthIndex } from './calendar';
import { newGame, type GameState, type MonthReport } from './state';
import { stepTickets, ticketCondHolds, ticketTarget, type Ticket } from './tickets';

/** A real stall a year in, with one regular, a played rush and a month's report. */
function stall(): GameState {
  const s0 = newGame('2015', 'templates');
  const month = monthIndex(2016, 1);
  let s: GameState = { ...s0, month, cashCents: 2_000_000, stall: { ...s0.stall!, leaseEndMonth: month + 36 }, events: { ...s0.events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER } };
  s = playMonth(s).state;
  return { ...s, regulars: { ...s.regulars, list: [{ id: 'mdmTan', heart: 20, told: 0, wavingSince: null, gifted: false }] } };
}

const losing = (s: GameState): GameState => ({ ...s, lastReport: { ...s.lastReport!, profitCents: -10_000, costCents: 2_000_000 } });
const rush = (s: GameState, stars: number, perfect: boolean): GameState => ({ ...s, rush: { ...s.rush, last: { month: s.month, mode: 'normal', served: 30, bestStreak: 20, points: 200, stars, perfect, payCents: 1 } } });
const report = (s: GameState, over: Partial<MonthReport> = {}): MonthReport => ({ ...s.lastReport!, ...over });

interface Case {
  /** Makes the template's condition true. */
  readonly start?: (s: GameState) => GameState;
  /** Makes the goal true; may run for several months. */
  readonly win: (s: GameState, t: Ticket) => { state: GameState; report: MonthReport };
}

const CASES: Readonly<Record<string, Case>> = {
  quickProfit: { start: losing, win: (s) => ({ state: s, report: report(s, { profitCents: 50_000 }) }) },
  quickCosts: { start: losing, win: (s, t) => ({ state: s, report: report(s, { costCents: t.target, profitCents: -1 }) }) },
  quickPlates: { win: (s, t) => ({ state: s, report: report(s, { plates: t.target }) }) },
  mediumSteady: { start: losing, win: (s) => ({ state: s, report: report(s, { profitCents: 50_000 }) }) },
  mediumShare: {
    start: (s) => ({ ...s, rivals: { ...s.rivals, lastSharePm: 300 } }),
    win: (s) => ({ state: { ...s, rivals: { ...s.rivals, lastSharePm: 600 } }, report: report(s) }),
  },
  mediumDish: {
    start: (s) => ({ ...s, recipe: { ...s.recipe, launched: null } }),
    win: (s) => ({ state: { ...s, recipe: { ...s.recipe, launched: { dish: 'chickenRice', twist: null, side: null, scoreTenths: 70, qualityPct: 100, pairing: null, month: s.month } as never } }, report: report(s) }),
  },
  mediumPlates: { win: (s, t) => ({ state: s, report: report(s, { plates: t.target }) }) },
  longBank: { start: losing, win: (s) => ({ state: s, report: report(s, { profitCents: 50_000 }) }) },
  longCash: { win: (s, t) => ({ state: { ...s, cashCents: t.target }, report: report(s) }) },
  longReputation: { win: (s, t) => ({ state: { ...s, reputation: t.target }, report: report(s) }) },
  quickClean: { win: (s, t) => ({ state: { ...s, hygiene: { ...s.hygiene, level: t.target } }, report: report(s) }) },
  quickStars: { win: (s) => ({ state: rush(s, 2, false), report: report(s) }) },
  quickStory: { win: (s) => ({ state: { ...s, regulars: { ...s.regulars, list: [{ ...s.regulars.list[0]!, told: 1 }] } }, report: report(s) }) },
  mediumRelationship: { win: (s, t) => ({ state: { ...s, supply: { ...s.supply, relationship: { [s.supply.main]: t.target } } }, report: report(s) }) },
  mediumGradeA: { win: (s) => ({ state: { ...s, hygiene: { ...s.hygiene, level: 95, visitGrade: 'A' } }, report: report(s) }) },
  mediumPerfect: { win: (s) => ({ state: rush(s, 3, true), report: report(s) }) },
  mediumTrick: { win: (s) => ({ state: { ...s, tricks: { ...s.tricks, owned: [...s.tricks.owned, { id: 'secretChilli', level: 1 }] } }, report: report(s) }) },
  longPlates: { win: (s, t) => ({ state: s, report: report(s, { plates: t.target }) }) },
  longGift: { win: (s) => ({ state: { ...s, regulars: { ...s.regulars, list: [{ ...s.regulars.list[0]!, gifted: true, told: 3 }] } }, report: report(s) }) },
  longGradeYear: { win: (s) => ({ state: { ...s, hygiene: { ...s.hygiene, level: 95, visitGrade: 'A' } }, report: report(s) }) },
};

describe('twenty ticket templates', () => {
  it('there are twenty, and every one has a case below', () => {
    expect(TICKET_TEMPLATES).toHaveLength(20);
    expect(Object.keys(CASES).sort()).toEqual(TICKET_TEMPLATES.map((t) => t.id).sort());
  });

  for (const tpl of TICKET_TEMPLATES) {
    it(`${tpl.id} is possible, not automatic, and finishes in a fixed game`, () => {
      const c = CASES[tpl.id]!;
      const s = (c.start ?? ((x: GameState) => x))(stall());
      expect(ticketCondHolds(tpl.id, s)).toBe(true);
      const t: Ticket = { id: 99, template: tpl.id, size: tpl.size, startMonth: s.month, months: 3, target: ticketTarget(tpl.id, s), count: 0, ready: false };
      const withTicket: GameState = { ...s, tickets: { ...s.tickets, live: [t] } };
      const idle = stepTickets(withTicket, report(withTicket));
      expect(idle.rewards).toEqual([]);
      let state = withTicket;
      let done = false;
      for (let i = 0; i < 14 && !done; i++) {
        const w = c.win(state, t);
        const r = stepTickets({ ...w.state, month: state.month + 1, tickets: state.tickets }, w.report);
        done = r.rewards.some((x) => x.reason.startsWith('reward.ticket'));
        state = { ...r.state, month: state.month + 1 };
      }
      expect(done).toBe(true);
    });
  }
});
