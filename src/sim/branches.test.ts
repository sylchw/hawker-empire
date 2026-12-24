import { describe, expect, it } from 'vitest';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { monthIndex } from './calendar';
import { secondStallBlocker } from './branches';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';

/** An established stall in 2017 with a trained, loyal assistant and money in the bank. */
function ready(): GameState {
  const s0 = withBaselineAssistant(newGame('2015', 'branch'));
  const month = monthIndex(2017, 1);
  return {
    ...s0,
    month,
    cashCents: 3_000_000,
    stall: { ...s0.stall!, leaseEndMonth: month + 36 },
    crew: { ...s0.crew, assistant: { ...s0.crew.assistant!, trained: 1, loyalty: 70 } },
    profitStreak: 4,
    events: { ...s0.events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER },
  };
}

describe('second stall', () => {
  it('needs a trusted cook, steady profit and the set-up money', () => {
    expect(secondStallBlocker(ready())).toBeNull();
    const r = ready();
    expect(secondStallBlocker({ ...r, crew: { ...r.crew, assistant: { ...r.crew.assistant!, trained: 0 } } })).toBe('no-trusted-cook');
    expect(secondStallBlocker({ ...r, profitStreak: 1 })).toBe('not-steady');
    expect(secondStallBlocker({ ...r, cashCents: 100 })).toBe('not-enough-cash');
  });

  it('a fixed game opens a second stall, and the report splits by site', () => {
    const opened = applyAction(ready(), { type: 'openSecondStall', centre: 'cbdFoodCentre', dish: 'laksa' });
    if (!opened.ok) throw new Error(opened.error);
    expect(opened.state.branches).toHaveLength(1);
    expect(opened.state.crew.assistant).toBeNull();
    let s = opened.state;
    for (let i = 0; i < 3; i++) s = playMonth(s).state;
    const sites = s.lastReport!.sites!;
    expect(sites.map((x) => x.centre)).toEqual([s.stall!.centre, 'cbdFoodCentre']);
    expect(sites[1]!.plates).toBeGreaterThan(0);
    expect(applyAction(s, { type: 'openSecondStall', centre: 'quietNewTown', dish: 'laksa' }).ok).toBe(false);
  });

  it('quality slips at the stall you are not at, less with a better-trained cook', () => {
    const one = applyAction(ready(), { type: 'openSecondStall', centre: 'cbdFoodCentre', dish: 'laksa' });
    const r = ready();
    const two = applyAction({ ...r, crew: { ...r.crew, assistant: { ...r.crew.assistant!, trained: 2 } } }, { type: 'openSecondStall', centre: 'cbdFoodCentre', dish: 'laksa' });
    if (!one.ok || !two.ok) throw new Error('open');
    const a = playMonth(one.state).state.lastReport!.sites![1]!;
    const b = playMonth(two.state).state.lastReport!.sites![1]!;
    expect(b.plates).toBeGreaterThan(a.plates);
  });
});
