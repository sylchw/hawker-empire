import { describe, expect, it } from 'vitest';
import { applyAction } from './actions';
import { BEST_REASONS, NO_BESTS, updateBests } from './bests';
import { newGame } from './state';

describe('personal bests', () => {
  it('sets the mark in the first month without a reward', () => {
    const r = updateBests(NO_BESTS, { profitCents: 50_000, plates: 400 });
    expect(r.rewards).toEqual([]);
    expect(r.bests).toEqual({ profitCents: 50_000, plates: 400 });
  });

  it('rewards only a month that beats the mark, with the reason and amount', () => {
    const prev = { profitCents: 50_000, plates: 400 };
    expect(updateBests(prev, { profitCents: 50_000, plates: 400 }).rewards).toEqual([]);
    expect(updateBests(prev, { profitCents: 20_000, plates: 100 }).rewards).toEqual([]);
    expect(updateBests(prev, { profitCents: 60_000, plates: 300 }).rewards).toEqual([
      { size: 'small', reason: BEST_REASONS.profit, amountCents: 60_000 },
    ]);
    expect(updateBests(prev, { profitCents: 10_000, plates: 500 }).rewards).toEqual([{ size: 'small', reason: BEST_REASONS.plates }]);
    expect(updateBests(prev, { profitCents: 60_000, plates: 500 }).rewards).toHaveLength(2);
  });

  it('never lowers a mark and ignores losses', () => {
    const r = updateBests({ profitCents: 50_000, plates: 400 }, { profitCents: -9_000, plates: 10 });
    expect(r.bests).toEqual({ profitCents: 50_000, plates: 400 });
    expect(updateBests(NO_BESTS, { profitCents: -9_000, plates: 0 }).bests).toEqual(NO_BESTS);
  });

  it('rewards through endMonth only when a stored best is beaten', () => {
    const s = newGame('2015', 'bests');
    const first = applyAction(s, { type: 'endMonth' });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.rewards.some((r) => r.reason.startsWith('reward.best'))).toBe(false);
    const raised = { ...first.state, bests: { profitCents: first.state.bests.profitCents + 1_000_000, plates: first.state.bests.plates + 100_000 } };
    const second = applyAction(raised, { type: 'endMonth' });
    expect(second.ok && second.rewards.some((r) => r.reason.startsWith('reward.best'))).toBe(false);
    const low = { ...first.state, bests: { profitCents: 1, plates: 1 } };
    const third = applyAction(low, { type: 'endMonth' });
    if (third.ok && (third.state.lastReport?.ledger.profitCents ?? 0) > 1) {
      expect(third.rewards.some((r) => r.reason === BEST_REASONS.profit)).toBe(true);
    }
  });
});
