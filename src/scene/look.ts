/** Tiny integer hash for cosmetic variation; never touches the game's rng. */
export function hash32(a: number, b: number): number {
  let h = (Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35)) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d) >>> 0;
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}

export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

export interface Look {
  readonly skin: number;
  readonly top: number;
  readonly hair: number;
  readonly bottom: number;
  readonly phase: number;
}

export function lookFor(seed: number, index: number): Look {
  const h = hash32(seed, index);
  return {
    skin: h % 3,
    top: (h >>> 3) % 4,
    hair: (h >>> 6) % 4,
    bottom: (h >>> 9) % 3,
    phase: (h >>> 12) % 24,
  };
}
