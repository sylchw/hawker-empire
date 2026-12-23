import { describe, expect, it } from 'vitest';
import { seedRng, seedStream, Stream } from './rng';

const draw = (s: Stream, n: number) => Array.from({ length: n }, () => s.u32());

describe('rng', () => {
  it('repeats for the same seed', () => {
    expect(draw(new Stream(seedStream('abc', 'events')), 50)).toEqual(draw(new Stream(seedStream('abc', 'events')), 50));
  });

  it('differs between seeds and between streams', () => {
    const a = draw(new Stream(seedStream('abc', 'events')), 5);
    expect(draw(new Stream(seedStream('abd', 'events')), 5)).not.toEqual(a);
    expect(draw(new Stream(seedStream('abc', 'customers')), 5)).not.toEqual(a);
  });

  it('keeps streams independent', () => {
    const rng = seedRng('seed');
    const before = draw(new Stream(rng.customers), 10);
    const events = new Stream(rng.events);
    draw(events, 1000);
    const after = draw(new Stream({ ...rng, events: events.state() }.customers), 10);
    expect(after).toEqual(before);
  });

  it('resumes from a saved state', () => {
    const s = new Stream(seedStream('x', 'rushes'));
    draw(s, 7);
    const saved = s.state();
    expect(draw(new Stream(saved), 5)).toEqual(draw(s, 5));
  });

  it('gives unsigned 32-bit integers and bounded draws', () => {
    const s = new Stream(seedStream('bounds', 'staff'));
    for (let i = 0; i < 2000; i++) {
      const u = s.u32();
      expect(Number.isInteger(u) && u >= 0 && u < 4294967296).toBe(true);
      const b = s.below(7);
      expect(b >= 0 && b < 7).toBe(true);
      const c = s.between(-3, 3);
      expect(c >= -3 && c <= 3).toBe(true);
    }
  });

  it('is roughly uniform', () => {
    const s = new Stream(seedStream('uniform', 'tricks'));
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 40_000; i++) counts[s.below(4)]!++;
    for (const c of counts) expect(Math.abs(c - 10_000)).toBeLessThan(400);
  });

  it('shuffles without losing items', () => {
    const s = new Stream(seedStream('deck', 'events'));
    const deck = Array.from({ length: 48 }, (_, i) => i);
    const shuffled = s.shuffle(deck);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(deck);
    expect(shuffled).not.toEqual(deck);
  });

  it('matches a fixed sequence', () => {
    expect(draw(new Stream(seedStream('hawker', 'events')), 3)).toMatchSnapshot();
  });
});
