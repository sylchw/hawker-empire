import { assertInt } from './intmath';

export const STREAMS = ['events', 'customers', 'staff', 'rivals', 'rushes', 'tricks'] as const;
export type StreamName = (typeof STREAMS)[number];

/** sfc32 state: four unsigned 32-bit words. */
export type StreamState = readonly [number, number, number, number];
export type RngState = Readonly<Record<StreamName, StreamState>>;

const TWO_32 = 4294967296;

function hashWords(text: string): StreamState {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < text.length; i++) {
    const k = text.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

function step(s: [number, number, number, number]): number {
  const [a, b, c, d] = s;
  const t = (((a + b) >>> 0) + d) >>> 0;
  s[3] = (d + 1) >>> 0;
  s[0] = (b ^ (b >>> 9)) >>> 0;
  s[1] = (c + (c << 3)) >>> 0;
  const r = ((c << 21) | (c >>> 11)) >>> 0;
  s[2] = (r + t) >>> 0;
  return t;
}

export function seedStream(seed: string, name: StreamName): StreamState {
  const s = [...hashWords(`${seed}/${name}`)] as [number, number, number, number];
  for (let i = 0; i < 12; i++) step(s);
  return [s[0], s[1], s[2], s[3]];
}

export function seedRng(seed: string): RngState {
  const out = {} as Record<StreamName, StreamState>;
  for (const name of STREAMS) out[name] = seedStream(seed, name);
  return out;
}

/** A working copy of one stream. Read its final state back with `state()`. */
export class Stream {
  private readonly s: [number, number, number, number];

  constructor(initial: StreamState) {
    this.s = [initial[0], initial[1], initial[2], initial[3]];
  }

  u32(): number {
    return step(this.s);
  }

  /** Uniform integer in [0, n). */
  below(n: number): number {
    assertInt(n, 'n');
    if (n <= 0 || n > TWO_32) throw new RangeError(`n out of range: ${n}`);
    const limit = TWO_32 - (TWO_32 % n);
    let u = this.u32();
    while (u >= limit) u = this.u32();
    return u % n;
  }

  /** Uniform integer in [min, max]. */
  between(min: number, max: number): number {
    return min + this.below(max - min + 1);
  }

  /** True with probability pct / 100. */
  chance(pct: number): boolean {
    return this.below(100) < pct;
  }

  /** Fisher-Yates shuffle into a new array. */
  shuffle<T>(items: readonly T[]): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = this.below(i + 1);
      const tmp = out[i]!;
      out[i] = out[j]!;
      out[j] = tmp;
    }
    return out;
  }

  state(): StreamState {
    return [this.s[0], this.s[1], this.s[2], this.s[3]];
  }
}
