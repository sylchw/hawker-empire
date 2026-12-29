import { describe, expect, it } from 'vitest';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { monthIndex } from './calendar';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';

const CLOSES = monthIndex(2002, 3);

function before(): GameState {
  const s = withBaselineAssistant(newGame('1997', 'upgrading'));
  const month = CLOSES - 1;
  return { ...s, month, cashCents: 50_000_000, stall: { ...s.stall!, leaseEndMonth: month + 60, rentCents: 90_000 }, events: { ...s.events, deck: [], nextRandomMonth: 1_000_000 } };
}

/** Plays to the closure card, takes `choice`, then plays `months` more months, collecting each report. */
function through(choice: string, months: number) {
  let s = playMonth(before()).state;
  expect(s.events.pending.map((p) => p.eventId)).toContain('upgradeClosure2002');
  const r = applyAction(s, { type: 'choose', eventId: 'upgradeClosure2002', choiceId: choice });
  if (!r.ok) throw new Error(r.error);
  s = r.state;
  const reports = [];
  for (let i = 0; i < months; i++) {
    s = playMonth(s).state;
    reports.push(s.lastReport!);
  }
  return reports;
}

describe('upgrading closures', () => {
  const normal = (() => {
    let s = playMonth({ ...before(), month: CLOSES - 13 }).state;
    s = playMonth(s).state;
    return s.lastReport!;
  })();

  it('the temporary centre keeps you cooking for fewer customers', () => {
    const r = through('temporary', 6);
    for (const m of r) expect(m.plates).toBeGreaterThan(0);
    expect(r[2]!.plates).toBeLessThan(normal.plates);
  });

  it('a break means no takings and no rent for six months', () => {
    const r = through('rest', 6);
    for (const m of r) {
      expect(m.plates).toBe(0);
      expect(m.ledger.rentCents).toBe(0);
    }
  });

  it('either way, the rebuilt centre is busier and dearer', () => {
    for (const choice of ['temporary', 'rest']) {
      const r = through(choice, 9);
      const back = r[8]!;
      expect(back.plates).toBeGreaterThan(0);
      expect(back.ledger.rentCents).toBeGreaterThan(normal.ledger.rentCents);
      expect(back.effects.some((f) => f.eventId === 'upgradeClosure2002' && f.target === 'demandPct' && f.amount === 10)).toBe(true);
    }
  });

  it('only a stall at a centre closes, not the weekend fair', () => {
    const fair = { ...before(), stall: { ...before().stall!, fair: true as const } };
    expect(playMonth(fair).state.events.pending.map((p) => p.eventId)).not.toContain('upgradeClosure2002');
  });
});
