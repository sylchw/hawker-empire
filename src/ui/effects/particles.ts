export const MAX_PARTICLES = 60;
export const MAX_SHAKE_PX = 3;

export type ParticleKind = 'coin' | 'confetti' | 'spark';

export interface Particle {
  readonly kind: ParticleKind;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly lifeMs: number;
  readonly maxLifeMs: number;
  readonly color: number;
  readonly label?: string;
}

export function visualRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Keeps the newest particles, never more than the cap. */
export function addParticles(current: readonly Particle[], extra: readonly Particle[]): Particle[] {
  const all = [...current, ...extra];
  return all.length > MAX_PARTICLES ? all.slice(all.length - MAX_PARTICLES) : all;
}

const GRAVITY: Readonly<Record<ParticleKind, number>> = { coin: 0.0006, confetti: 0.00012, spark: 0.0003 };

export function stepParticles(ps: readonly Particle[], dtMs: number): Particle[] {
  const out: Particle[] = [];
  for (const p of ps) {
    const lifeMs = p.lifeMs + dtMs;
    if (lifeMs >= p.maxLifeMs) continue;
    out.push({ ...p, x: p.x + p.vx * dtMs, y: p.y + p.vy * dtMs, vy: p.vy + GRAVITY[p.kind] * dtMs, lifeMs });
  }
  return out;
}

/** After a skip: let what is left die out within 120 ms. */
export function fadeOut(ps: readonly Particle[]): Particle[] {
  return ps.map((p) => ({ ...p, maxLifeMs: Math.min(p.maxLifeMs, p.lifeMs + 120) }));
}

export function coinPop(x: number, y: number, label: string): Particle {
  return { kind: 'coin', x, y, vx: 0.01, vy: -0.16, lifeMs: 0, maxLifeMs: 340, color: 0, label };
}

export function confettiDrop(rng: () => number, left: number, width: number, top: number): Particle {
  return {
    kind: 'confetti',
    x: left + rng() * width,
    y: top - 6,
    vx: (rng() - 0.5) * 0.06,
    vy: 0.04 + rng() * 0.05,
    lifeMs: 0,
    maxLifeMs: 2200,
    color: Math.floor(rng() * 5),
  };
}

export function burst(rng: () => number, x: number, y: number, count: number): Particle[] {
  const out: Particle[] = [];
  const color = Math.floor(rng() * 5);
  for (let i = 0; i < count; i++) {
    const turn = (i / count) * 2;
    // Octagon-ish directions from a table keep this free of trig.
    const dir = DIRS[Math.floor(turn * 8) % 16]!;
    const speed = 0.05 + rng() * 0.04;
    out.push({ kind: 'spark', x, y, vx: dir[0] * speed, vy: dir[1] * speed, lifeMs: 0, maxLifeMs: 900 + rng() * 300, color });
  }
  return out;
}

const DIRS: readonly (readonly [number, number])[] = [
  [1, 0], [0.92, 0.38], [0.71, 0.71], [0.38, 0.92], [0, 1], [-0.38, 0.92], [-0.71, 0.71], [-0.92, 0.38],
  [-1, 0], [-0.92, -0.38], [-0.71, -0.71], [-0.38, -0.92], [0, -1], [0.38, -0.92], [0.71, -0.71], [0.92, -0.38],
];

/** Shake offset in whole pixels, at most 3, fading out. */
export function shakeOffset(t: number, reduced: boolean): { x: number; y: number } {
  if (reduced || t >= 1) return { x: 0, y: 0 };
  const amp = Math.round(MAX_SHAKE_PX * (1 - t * 4 > 0 ? 1 - t * 4 : 0));
  if (amp === 0) return { x: 0, y: 0 };
  const phase = Math.floor(t * 40);
  return { x: phase % 2 === 0 ? amp : -amp, y: phase % 3 === 0 ? 1 : 0 };
}
