import { describe, expect, it } from 'vitest';
import { divRound, lookup, mulPct } from './intmath';

describe('intmath', () => {
  it('rounds half away from zero', () => {
    expect(divRound(5, 2)).toBe(3);
    expect(divRound(-5, 2)).toBe(-3);
    expect(divRound(4, 3)).toBe(1);
    expect(divRound(-4, 3)).toBe(-1);
    expect(divRound(7, -2)).toBe(-4);
    expect(divRound(6, 3)).toBe(2);
  });

  it('rejects non-integers and zero divisors', () => {
    expect(() => divRound(1.5, 2)).toThrow();
    expect(() => divRound(1, 0)).toThrow();
  });

  it('applies percentages in whole cents', () => {
    expect(mulPct(1_000, 15)).toBe(150);
    expect(mulPct(333, 50)).toBe(167);
  });

  it('interpolates lookup tables and clamps', () => {
    const curve = [[0, 0], [10, 100], [20, 50]] as const;
    expect(lookup(curve, -5)).toBe(0);
    expect(lookup(curve, 5)).toBe(50);
    expect(lookup(curve, 15)).toBe(75);
    expect(lookup(curve, 99)).toBe(50);
  });
});
