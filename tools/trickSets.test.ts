import { describe, expect, it } from 'vitest';
import { SET_A, SET_B } from './trickSets.ts';
import { compareTrickSets, formatTrickTable } from './trickSets.ts';

describe('trick sets', () => {
  it('two disjoint sets each beat having no tricks by a clear margin', () => {
    const rows = compareTrickSets(200, 24);
    console.log(`\n${formatTrickTable(rows)}\n`);
    const [none, a, b, greedy] = rows;
    expect(SET_A.filter((t) => (SET_B as readonly string[]).includes(t))).toEqual([]);
    expect(none!.games).toBeGreaterThanOrEqual(200);
    const margin = none!.medianCents * 0.05;
    expect(a!.medianCents - none!.medianCents).toBeGreaterThanOrEqual(margin);
    expect(b!.medianCents - none!.medianCents).toBeGreaterThanOrEqual(margin);
    expect(a!.medianCents).not.toBe(b!.medianCents);
    expect(greedy!.medianCents).toBeGreaterThan(none!.medianCents);
  }, 180_000);
});
