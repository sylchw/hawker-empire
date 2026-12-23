export interface Note {
  readonly freq: number;
  readonly at: number;
  readonly dur: number;
}

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

const PENTATONIC = [0, 2, 4, 7, 9];

/** Coin note: climbs a pentatonic scale with each step, two octaves at most. */
export function coinFreq(step: number): number {
  const s = Math.min(Math.max(0, Math.floor(step)), 9);
  return hz(79 + 12 * Math.floor(s / 5) + PENTATONIC[s % 5]!);
}

export const STAMP_CHIME: readonly Note[] = [
  { freq: hz(84), at: 0.08, dur: 0.12 },
  { freq: hz(91), at: 0.18, dur: 0.2 },
];

export const TUNE_MEDIUM: readonly Note[] = [72, 76, 79, 84].map((m, i) => ({ freq: hz(m), at: i * 0.14, dur: 0.18 }));

export const TUNE_BIG: readonly Note[] = [72, 72, 76, 79, 84, 83, 84, 88, 91, 96].map((m, i) => ({ freq: hz(m), at: i * 0.16 + (i > 6 ? 0.1 : 0), dur: i === 9 ? 0.7 : 0.2 }));

export const ROLL_HITS = 14;

/** Automated browsers must stay silent. */
export function audioAllowed(nav: { readonly webdriver?: boolean } | undefined = globalThis.navigator): boolean {
  return nav?.webdriver !== true;
}

export interface Sound {
  unlock(): void;
  coin(step: number): void;
  stamp(): void;
  tune(kind: 'medium' | 'big', rollMs: number): void;
  wrong(): void;
  bell(): void;
  stop(): void;
  suspend(hidden: boolean): void;
}

type Ctx = AudioContext;

export function createSound(isOn: () => boolean): Sound {
  let ctx: Ctx | null = null;
  let master: GainNode | null = null;
  let unlocked = false;

  const open = (): Ctx | null => {
    if (!unlocked || !audioAllowed()) return null;
    if (ctx) return ctx;
    const Ctor = globalThis.AudioContext ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0.25;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  };

  const tone = (c: Ctx, freq: number, start: number, dur: number, type: OscillatorType, vol: number) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g);
    g.connect(master ?? c.destination);
    o.start(start);
    o.stop(start + dur + 0.02);
  };

  const thud = (c: Ctx, start: number, pitch: number, vol: number) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(pitch, start);
    o.frequency.exponentialRampToValueAtTime(pitch / 3, start + 0.12);
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
    o.connect(g);
    g.connect(master ?? c.destination);
    o.start(start);
    o.stop(start + 0.16);
  };

  const play = (fn: (c: Ctx, t: number) => void) => {
    if (!isOn() || !audioAllowed()) return;
    const c = open();
    if (!c) return;
    if (c.state === 'suspended') void c.resume();
    try {
      fn(c, c.currentTime + 0.01);
    } catch {
      /* audio is optional */
    }
  };

  return {
    unlock() {
      unlocked = audioAllowed();
    },
    coin: (step) =>
      play((c, t) => {
        tone(c, coinFreq(step), t, 0.09, 'square', 0.3);
        tone(c, coinFreq(step) * 1.5, t + 0.07, 0.16, 'square', 0.3);
      }),
    stamp: () =>
      play((c, t) => {
        thud(c, t, 150, 0.9);
        for (const n of STAMP_CHIME) tone(c, n.freq, t + n.at, n.dur, 'triangle', 0.4);
      }),
    tune: (kind, rollMs) =>
      play((c, t) => {
        const roll = rollMs / 1000;
        for (let i = 0; i < ROLL_HITS; i++) {
          const f = i / ROLL_HITS;
          thud(c, t + roll * (f * (0.6 + 0.4 * f)), 110 + 30 * f, 0.25 + 0.3 * f);
        }
        for (const n of kind === 'big' ? TUNE_BIG : TUNE_MEDIUM) tone(c, n.freq, t + roll + n.at, n.dur, 'square', 0.28);
      }),
    wrong: () =>
      play((c, t) => {
        tone(c, hz(52), t, 0.12, 'sawtooth', 0.22);
        tone(c, hz(49), t + 0.1, 0.16, 'sawtooth', 0.22);
      }),
    bell: () =>
      play((c, t) => {
        for (const [i, m] of [88, 84, 88].entries()) tone(c, hz(m), t + i * 0.12, 0.35, 'triangle', 0.4);
      }),
    stop() {
      if (!ctx || !master) return;
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      const old = master;
      const c = ctx;
      setTimeout(() => {
        old.disconnect();
        if (master === old) {
          master = c.createGain();
          master.gain.value = 0.25;
          master.connect(c.destination);
        }
      }, 150);
    },
    suspend(hidden) {
      if (!ctx) return;
      void (hidden ? ctx.suspend() : ctx.resume());
    },
  };
}
