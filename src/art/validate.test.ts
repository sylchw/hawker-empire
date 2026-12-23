import { describe, expect, it } from 'vitest';
import { SPRITES } from './registry';
import type { SpriteDef } from './types';
import { validateSprite, validateSprites } from './validate';

const good: SpriteDef = { name: 'good', width: 2, height: 2, rows: ['a.', '.k'] };

describe('validateSprite', () => {
  it('accepts a well-formed sprite', () => {
    expect(validateSprite(good)).toEqual([]);
  });

  it('fails a wrong row count and names the sprite', () => {
    const errors = validateSprite({ ...good, name: 'tall', rows: ['a.', '.k', '..'] });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('"tall"');
    expect(errors[0]).toContain('rows');
  });

  it('fails a wrong row width and names the sprite and row', () => {
    const errors = validateSprite({ ...good, name: 'wide', rows: ['a..', '.k'] });
    expect(errors[0]).toContain('"wide"');
    expect(errors[0]).toContain('row 0');
  });

  it('fails an unknown colour key, naming sprite, char, row and column', () => {
    const errors = validateSprite({ ...good, name: 'odd', rows: ['a.', '.Z'] });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('"odd"');
    expect(errors[0]).toContain('"Z"');
    expect(errors[0]).toContain('row 1');
    expect(errors[0]).toContain('column 1');
  });

  it('fails duplicate names', () => {
    expect(validateSprites([good, good])[0]).toContain('duplicate');
  });
});

describe('registry', () => {
  it('has one person, one stall and one dish at the guide sizes', () => {
    const size = (n: string) => {
      const s = SPRITES.find((x) => x.name === n);
      return s && `${s.width}x${s.height}`;
    };
    expect(size('hawker-cook')).toBe('16x24');
    expect(size('chicken-rice-stall')).toBe('64x64');
    expect(size('chicken-rice')).toBe('16x16');
  });

  it('every registered sprite is valid', () => {
    expect(validateSprites(SPRITES)).toEqual([]);
  });
});
