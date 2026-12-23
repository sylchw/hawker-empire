import type { SpriteDef } from '../types';
import { hawkerCook } from './hawkerCook';

function frame(name: string, left: number, right: number, dy: number, sweat: boolean): SpriteDef {
  const m = hawkerCook.rows.map((r) => [...r]);
  const set = (x: number, y: number, c: string) => {
    const row = m[y];
    if (row && x >= 0 && x < 16) row[x] = c;
  };
  for (let y = 10; y <= 16; y++) for (const x of [0, 1, 2, 13, 14, 15]) set(x, y, '.');
  const arm = (x0: number, h: number) => {
    for (let y = 10; y <= h; y++) {
      set(x0, y, 'a');
      set(x0 + 1, y, y <= 11 ? 'e' : 'j');
      set(x0 + 2, y, 'a');
    }
    for (const x of [x0, x0 + 1, x0 + 2]) set(x, h + 1, 'a');
  };
  arm(0, left);
  arm(13, right);
  const rows = m.map((r) => r.join(''));
  const shifted = dy === 0 ? rows : ['.'.repeat(16), ...rows.slice(0, 23)];
  const out = shifted.map((r) => [...r]);
  if (sweat) {
    for (const [x, y] of [[3, 3], [12, 5]] as const) {
      const row = out[y];
      if (row) row[x] = 't';
    }
  }
  return { name, width: 16, height: 24, rows: out.map((r) => r.join('')) };
}

export const cookFrames: readonly SpriteDef[] = [
  frame('hawker-cook-idle-1', 14, 15, 1, false),
  frame('hawker-cook-cook-0', 12, 14, 0, false),
  frame('hawker-cook-cook-1', 14, 12, 0, false),
  frame('hawker-cook-cook-2', 13, 13, 1, false),
  frame('hawker-cook-cook-3', 14, 14, 0, false),
  frame('hawker-cook-tired-0', 15, 15, 1, true),
  frame('hawker-cook-tired-1', 15, 14, 1, false),
];
