import { expect, it } from 'vitest';
import { nearMiss } from './Summary';

it('names a true near miss: the next round $10,000', () => {
  expect(nearMiss(3_136_500)).toEqual({ gapCents: 863_500, goalCents: 4_000_000 });
  expect(nearMiss(4_000_000)).toEqual({ gapCents: 1_000_000, goalCents: 5_000_000 });
});
