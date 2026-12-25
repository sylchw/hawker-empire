import { expect, it } from 'vitest';
import { acrossDishes, dishTable } from './dishBalance';

it('over 1,000 Balanced runs no dish earns more than 1.5 times the median across dishes', () => {
  const rows = dishTable(1000);
  const all = acrossDishes(rows);
  const over = rows.filter((r) => r.medianCashCents > all * 1.5).map((r) => r.dish);
  expect(over).toEqual([]);
}, 360_000);
