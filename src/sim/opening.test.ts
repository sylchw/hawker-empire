import { describe, expect, it } from 'vitest';
import { OPENING } from '../content/opening';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { runOver, twoYearsIn, startMonthOf } from './opening';
import { newGame, type GameState } from './state';

const ok = (s: GameState, a: Parameters<typeof applyAction>[1]) => {
  const r = applyAction(s, a);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};

describe('opening at the fair', () => {
  it('starts at the fair with the chosen dish and sells from the first month', () => {
    const s = ok(newGame('2015', 'fair'), { type: 'openRun', dish: 'charKwayTeow' });
    expect(s.stall).toMatchObject({ centre: OPENING.fairCentre, dish: 'charKwayTeow', rentCents: 0, fair: true });
    const after = playMonth(s).state;
    expect(after.lastReport!.plates).toBeGreaterThan(0);
  });

  it('opens a tender when the fair ends, and a won bid replaces the fair pitch with setup paid', () => {
    let s = ok(newGame('2015', 'fair-bid'), { type: 'openRun', dish: 'chickenRice' });
    s = playMonth(s).state;
    expect(s.tender).toBeNull();
    s = playMonth(s).state;
    expect(s.tender).not.toBeNull();
    const cash = s.cashCents;
    s = ok(s, { type: 'placeBid', centre: 'estateMarket', bidCents: 600_000 });
    expect(s.stall).toMatchObject({ centre: 'estateMarket', dish: 'chickenRice', rentCents: 600_000 });
    expect(s.stall?.fair).toBeUndefined();
    expect(s.cashCents).toBeLessThan(cash);
  });

  it('reopens the tender each month until a stall is won', () => {
    let s = ok(newGame('2015', 'fair-retry'), { type: 'openRun', dish: 'chickenRice' });
    s = playMonth(playMonth(s).state).state;
    s = ok(s, { type: 'closeTender' });
    s = playMonth(s).state;
    expect(s.tender).not.toBeNull();
  });

  it('refuses a second opening and unknown dishes', () => {
    const s = ok(newGame('2015', 'twice'), { type: 'openRun', dish: 'chickenRice' });
    expect(applyAction(playMonth(s).state, { type: 'openRun', dish: 'chickenRice' }).ok).toBe(false);
    expect(applyAction(newGame('2015', 'x'), { type: 'openRun', dish: 'pizza' }).ok).toBe(false);
    expect(applyAction(newGame('2015', 'x'), { type: 'openRun', dish: 'laksa' }).ok).toBe(true);
  });

  it('marks two years in at 24 months and ends the run only when it finishes or closes', () => {
    const s = newGame('2015', 'end');
    expect(runOver(s)).toBe(false);
    expect(runOver({ ...s, month: startMonthOf(s) + 24 })).toBe(false);
    expect(twoYearsIn({ ...s, month: startMonthOf(s) + 24 })).toBe(true);
    expect(runOver({ ...s, finished: true })).toBe(true);
    expect(runOver({ ...s, closed: true })).toBe(true);
  });
});
