import { expect, it } from 'vitest';
import { playMonth } from './autoplay';
import { HISTORY_MONTHS, newGame } from './state';

it('keeps the last three years of month ends in the books, matching each report', () => {
  let s = { ...newGame('2015', 'books'), cashCents: 100_000_000 };
  for (let i = 0; i < 40; i++) {
    s = playMonth(s).state;
    const last = s.history[s.history.length - 1]!;
    expect(last.month).toBe(s.lastReport!.month);
    expect(last.profitCents).toBe(s.lastReport!.profitCents);
    expect(last.cashCents).toBe(s.cashCents);
  }
  expect(s.history).toHaveLength(HISTORY_MONTHS);
});
