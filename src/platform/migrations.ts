import { SAVE_TEXT } from '../content/saveText';

export const SAVE_VERSION = 1;

type Raw = Record<string, unknown>;

/** MIGRATIONS[n] upgrades a version n envelope to version n + 1. */
export const MIGRATIONS: Readonly<Record<number, (raw: Raw) => Raw>> = {
  0: (raw) => {
    const state = raw['state'] as Raw | undefined;
    return { ...raw, saveVersion: 1, summary: { month: state?.['month'] ?? 0, cashCents: state?.['cashCents'] ?? 0 } };
  },
};

export type MigrateResult =
  | { readonly ok: true; readonly raw: Raw }
  | { readonly ok: false; readonly kind: 'future' | 'corrupt'; readonly error: string };

/** Steps an envelope up to SAVE_VERSION. A newer version is refused, never altered. */
export function migrateEnvelope(input: unknown): MigrateResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return { ok: false, kind: 'corrupt', error: SAVE_TEXT.errors.corrupt };
  let raw = input as Raw;
  const first = raw['saveVersion'];
  if (typeof first !== 'number' || !Number.isInteger(first) || first < 0) return { ok: false, kind: 'corrupt', error: SAVE_TEXT.errors.corrupt };
  let v: number = first;
  if (v > SAVE_VERSION) return { ok: false, kind: 'future', error: SAVE_TEXT.errors.future };
  while (v < SAVE_VERSION) {
    const step = MIGRATIONS[v];
    if (!step) return { ok: false, kind: 'corrupt', error: SAVE_TEXT.errors.corrupt };
    raw = step(raw);
    v = raw['saveVersion'] as number;
  }
  return { ok: true, raw };
}
