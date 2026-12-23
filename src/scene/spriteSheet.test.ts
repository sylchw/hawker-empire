import { describe, expect, it } from 'vitest';
import { SPRITES } from '../art/registry';
import type { SpriteDef } from '../art/types';
import { buildSheetPixels, layoutSheet } from './spriteSheet';

describe('spriteSheet', () => {
  it('packs every sprite without overlap', () => {
    const l = layoutSheet(SPRITES);
    const rs = [...l.rects.values()];
    expect(rs).toHaveLength(SPRITES.length);
    for (const [i, a] of rs.entries()) {
      expect(a.x + a.w).toBeLessThanOrEqual(l.width);
      expect(a.y + a.h).toBeLessThanOrEqual(l.height);
      for (const b of rs.slice(i + 1)) {
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(apart).toBe(true);
      }
    }
  });

  it('maps keys to palette rgba and transparent to alpha 0', () => {
    const s: SpriteDef = { name: 't', width: 2, height: 1, rows: ['k.'] };
    const p = buildSheetPixels([s]);
    expect([...p.data]).toEqual([0xc7, 0x35, 0x2e, 255, 0, 0, 0, 0]);
  });

  it('refuses to build an invalid sprite', () => {
    const bad: SpriteDef = { name: 'bad', width: 1, height: 1, rows: ['Z'] };
    expect(() => buildSheetPixels([bad])).toThrow(/"bad".*"Z"/);
  });

  it('draws opaque pixels for every registered sprite', () => {
    const p = buildSheetPixels(SPRITES);
    for (const r of p.rects.values()) {
      let opaque = 0;
      for (let y = r.y; y < r.y + r.h; y++)
        for (let x = r.x; x < r.x + r.w; x++) if (p.data[(y * p.width + x) * 4 + 3] === 255) opaque++;
      expect(opaque).toBeGreaterThan(0);
    }
  });
});
