import { PALETTE, TRANSPARENT } from './palette';
import type { SpriteDef } from './types';

export function validateSprite(sprite: SpriteDef): string[] {
  const errors: string[] = [];
  const at = `sprite "${sprite.name}"`;
  if (sprite.rows.length !== sprite.height) {
    errors.push(`${at}: expected ${sprite.height} rows, found ${sprite.rows.length}`);
  }
  sprite.rows.forEach((row, y) => {
    if (row.length !== sprite.width) {
      errors.push(`${at}: row ${y} expected width ${sprite.width}, found ${row.length}`);
    }
    [...row].forEach((ch, x) => {
      if (ch !== TRANSPARENT && !(ch in PALETTE)) {
        errors.push(`${at}: unknown colour key "${ch}" at row ${y}, column ${x}`);
      }
    });
  });
  return errors;
}

export function validateSprites(sprites: readonly SpriteDef[]): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const s of sprites) {
    if (seen.has(s.name)) errors.push(`sprite "${s.name}": duplicate name`);
    seen.add(s.name);
    errors.push(...validateSprite(s));
  }
  return errors;
}
