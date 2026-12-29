import { describe, expect, it } from 'vitest';
import { applyAction } from './actions';
import { setupCostCents } from './bidding';
import { monthIndex } from './calendar';
import { rentFor } from './ledger';
import { newGame, type GameState } from './state';

const ok = (s: GameState, a: Parameters<typeof applyAction>[1]): GameState => {
  const r = applyAction(s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
};

describe('the 1997 start', () => {
  it('starts in January 1997 with $10,000 at the fair, at 1997 prices', () => {
    const s = ok(newGame('1997', 'y97'), { type: 'openRun', dish: 'chickenRice' });
    expect(s.situation).toBe('1997');
    expect(s.month).toBe(monthIndex(1997, 1));
    expect(s.cashCents).toBe(1_000_000);
    expect(s.stall?.fair).toBe(true);
    expect(s.priceCents).toBe(250);
    expect(setupCostCents(monthIndex(1997, 3))).toBe(520_000);
    expect(rentFor('estateMarket', 1997)).toBe(90_000);
  });

});
