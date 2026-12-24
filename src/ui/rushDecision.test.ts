import { expect, it } from 'vitest';
import { rushDecision } from './rushDecision';

it('lists playing first, with or without staff', () => {
  expect(rushDecision(1, true).choices.map((c) => c.label)).toEqual(['Serve them myself', 'Relaxed mode', 'Let the staff handle it']);
  expect(rushDecision(1, false).choices.map((c) => c.label)).toEqual(['Serve them myself', 'Relaxed mode', 'Skip this one']);
});
