import { describe, expect, it } from 'vitest';
import { lookFor } from './look';
import { lightAt } from './stallScene';

describe('look', () => {
  it('is deterministic and varies across customers', () => {
    expect(lookFor(7, 3)).toEqual(lookFor(7, 3));
    const tops = new Set(Array.from({ length: 30 }, (_, i) => lookFor(7, i).top));
    const hairs = new Set(Array.from({ length: 30 }, (_, i) => lookFor(7, i).hair));
    expect(tops.size).toBeGreaterThanOrEqual(3);
    expect(hairs.size).toBeGreaterThanOrEqual(3);
  });
});

describe('lightAt', () => {
  it('is bright at lunch, warm at dinner and dark at night', () => {
    expect(lightAt(0.3).night).toBe(0);
    expect(lightAt(0.6).warm).toBeGreaterThan(0.9);
    expect(lightAt(0.8).night).toBeGreaterThan(0.9);
  });

  it('changes gradually', () => {
    let prev = lightAt(0).night;
    for (let i = 1; i <= 600; i++) {
      const n = lightAt(i / 600).night;
      expect(Math.abs(n - prev)).toBeLessThan(0.05);
      prev = n;
    }
  });
});
