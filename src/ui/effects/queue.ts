export type FxKind = 'tick' | 'small' | 'medium' | 'big' | 'tally' | 'banner';

export interface TallyData {
  readonly plates: number;
  readonly takingsCents: number;
  readonly costsCents: number;
  readonly profitCents: number;
  readonly best: boolean;
  readonly label: string;
}

export interface FxItem {
  readonly kind: FxKind;
  readonly reason?: string;
  readonly amountCents?: number;
  readonly tally?: TallyData;
  /** Extra time the finished card stays on screen; Infinity waits for a tap. */
  readonly holdMs?: number;
  /** Lines under the tally that explain each figure, for a first look. */
  readonly explain?: boolean;
}

export interface Playing {
  readonly item: FxItem;
  readonly startedMs: number;
  readonly durationMs: number;
  /** Animation plus hold; the item ends after this. */
  readonly totalMs: number;
}

export const DURATION_MS: Readonly<Record<FxKind, number>> = { tick: 350, small: 600, medium: 3000, big: 5000, tally: 2000, banner: 1200 };

export const MAX_WAITING = 6;
export const MAX_WAITING_TICKS = 2;

const RANK: Readonly<Record<FxKind, number>> = { tick: 1, small: 2, banner: 5, tally: 5, medium: 3, big: 4 };

const isHeavy = (k: FxKind): boolean => k === 'medium' || k === 'big';

/** Plays one effect at a time. Ticks give way to anything bigger; the month result goes first, then big before small. */
export class FxQueue {
  active: Playing | null = null;
  waiting: FxItem[] = [];

  push(item: FxItem): boolean {
    if (item.kind === 'tick') {
      if (this.active && this.active.item.kind !== 'tick') return false;
      if (this.waiting.some((w) => w.kind !== 'tick')) return false;
      if (this.waiting.length >= MAX_WAITING_TICKS) return false;
      this.waiting.push(item);
      return true;
    }
    this.waiting = this.waiting.filter((w) => w.kind !== 'tick');
    if (item.kind === 'tally' || item.kind === 'banner') {
      const old = this.waiting.find((w) => w.kind === 'tally' || w.kind === 'banner');
      if (old) {
        const best = Boolean(old.tally?.best || item.tally?.best);
        this.waiting = this.waiting.filter((w) => w !== old);
        item = item.tally ? { ...item, tally: { ...item.tally, best } } : item;
      }
    } else if (item.reason !== undefined) {
      const twin = this.waiting.find((w) => w.reason === item.reason);
      if (twin) {
        if (RANK[twin.kind] >= RANK[item.kind]) return false;
        this.waiting = this.waiting.filter((w) => w !== twin);
      }
    }
    this.waiting.push(item);
    this.waiting = this.waiting
      .map((w, i) => ({ w, i }))
      .sort((a, b) => RANK[b.w.kind] - RANK[a.w.kind] || a.i - b.i)
      .map((x) => x.w);
    while (this.waiting.length > MAX_WAITING) {
      let drop = -1;
      for (let i = this.waiting.length - 1; i >= 0; i--) {
        const w = this.waiting[i]!;
        if (!isHeavy(w.kind) && (drop < 0 || RANK[w.kind] < RANK[this.waiting[drop]!.kind])) drop = i;
      }
      if (drop < 0) break;
      this.waiting.splice(drop, 1);
    }
    return true;
  }

  /** Call every frame. Returns what started and what ended on this call. */
  update(now: number): { started: Playing | null; ended: Playing | null } {
    let ended: Playing | null = null;
    const a = this.active;
    if (a && (now - a.startedMs >= a.totalMs || (a.item.kind === 'tick' && this.waiting.length > 0))) {
      ended = a;
      this.active = null;
    }
    let started: Playing | null = null;
    const next = this.active ? undefined : this.waiting.shift();
    if (next) {
      started = { item: next, startedMs: now, durationMs: DURATION_MS[next.kind], totalMs: DURATION_MS[next.kind] + (next.holdMs ?? 0) };
      this.active = started;
    }
    return { started, ended };
  }

  hasTally(): boolean {
    return this.waiting.some((w) => w.kind === 'tally' || w.kind === 'banner');
  }

  skip(): Playing | null {
    const a = this.active;
    this.active = null;
    return a;
  }

  clear(): void {
    this.active = null;
    this.waiting = [];
  }
}

export function progress(p: Playing, now: number): number {
  return Math.min(1, Math.max(0, (now - p.startedMs) / p.durationMs));
}

/** Allows at most `max` flashes in any rolling second. */
export class FlashLimiter {
  private times: number[] = [];
  peak = 0;

  constructor(private readonly max = 3) {}

  allow(now: number): boolean {
    this.times = this.times.filter((t) => now - t < 1000);
    if (this.times.length >= this.max) return false;
    this.times.push(now);
    this.peak = Math.max(this.peak, this.times.length);
    return true;
  }
}
