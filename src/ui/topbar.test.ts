import { expect, it } from 'vitest';
import { playMonth } from '../sim/autoplay';
import { newGame, type GameState } from '../sim/state';
import { closesIn } from './TopBar';

it('the closing count matches the month the run really closes, and clears once cash recovers', () => {
  let s: GameState = { ...newGame('2015', 'danger'), cashCents: -2_000_000, priceCents: 10 };
  const shown: number[] = [];
  while (!s.closed) {
    shown.push(closesIn(s));
    s = playMonth(s).state;
  }
  expect(shown).toEqual([4, 3, 2, 1]);
  const recovered = playMonth({ ...newGame('2015', 'ok'), cashCents: -100, negativeMonths: 2 }).state;
  expect(recovered.cashCents).toBeGreaterThan(0);
  expect(recovered.negativeMonths).toBe(0);
});
