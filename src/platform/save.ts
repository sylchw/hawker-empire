import { SAVE_TEXT } from '../content/saveText';
import { replay, stateHash, type Run } from '../sim/run';
import { migrateState } from '../sim/migrate';
import { RULES_VERSION, type GameState } from '../sim/state';
import { migrateEnvelope, SAVE_VERSION } from './migrations';
import type { KeyValueStore } from './store';

export type Slot = 1 | 2 | 3;
export const SLOTS: readonly Slot[] = [1, 2, 3];
export const slotKey = (slot: Slot): string => `he.slot.${slot}`;
export const isSlot = (v: unknown): v is Slot => v === 1 || v === 2 || v === 3;

export interface SaveSummary {
  readonly month: number;
  readonly cashCents: number;
}

export interface SaveEnvelope {
  readonly saveVersion: number;
  readonly savedAt: number;
  readonly slot: Slot;
  readonly run: Run;
  readonly state: GameState;
  readonly summary: SaveSummary;
}

type Fail = { readonly ok: false; readonly kind: 'missing' | 'corrupt' | 'future' | 'storage' | 'slot'; readonly error: string };

export type ParseResult = { readonly ok: true; readonly save: SaveEnvelope } | Fail;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function validShape(raw: Record<string, unknown>): boolean {
  const { run, state, summary } = raw;
  if (!isSlot(raw['slot']) || !Number.isFinite(raw['savedAt'])) return false;
  if (!isObj(run) || typeof run['situation'] !== 'string' || typeof run['seed'] !== 'string' || !Number.isInteger(run['rulesVersion']) || !Array.isArray(run['actions'])) return false;
  if (!run['actions'].every((a) => isObj(a) && typeof a['type'] === 'string')) return false;
  if (!isObj(state) || !Number.isInteger(state['month']) || !Number.isInteger(state['cashCents']) || !Number.isInteger(state['rulesVersion'])) return false;
  return isObj(summary) && Number.isInteger(summary['month']) && Number.isInteger(summary['cashCents']);
}

/** Migrates and checks an envelope that came from storage or an import code. */
export function parseEnvelope(input: unknown): ParseResult {
  const m = migrateEnvelope(input);
  if (!m.ok) return m;
  if (!validShape(m.raw)) return { ok: false, kind: 'corrupt', error: SAVE_TEXT.errors.corrupt };
  return { ok: true, save: m.raw as unknown as SaveEnvelope };
}

export function makeEnvelope(slot: Slot, run: Run, state: GameState, savedAt: number): SaveEnvelope {
  return { saveVersion: SAVE_VERSION, savedAt, slot, run, state, summary: { month: state.month, cashCents: state.cashCents } };
}

type Raw = { readonly ok: true; readonly value: unknown } | Fail;

function readSlot(store: KeyValueStore, slot: Slot): Raw {
  if (!isSlot(slot)) return { ok: false, kind: 'slot', error: SAVE_TEXT.errors.badSlot };
  const read = store.get(slotKey(slot));
  if (!read.ok) return { ok: false, kind: 'storage', error: SAVE_TEXT.errors.storageUnavailable };
  if (read.value === null) return { ok: false, kind: 'missing', error: SAVE_TEXT.errors.missing };
  try {
    return { ok: true, value: JSON.parse(read.value) };
  } catch {
    return { ok: false, kind: 'corrupt', error: SAVE_TEXT.errors.corrupt };
  }
}

export type SaveResult = { readonly ok: true } | { readonly ok: false; readonly error: string };

/** Writes a slot. A save from a newer game version is never overwritten. */
export function saveGame(store: KeyValueStore, slot: Slot, run: Run, state: GameState, savedAt: number): SaveResult {
  const existing = readSlot(store, slot);
  if (!existing.ok && (existing.kind === 'slot' || existing.kind === 'storage')) return existing;
  if (existing.ok && isObj(existing.value) && Number(existing.value['saveVersion']) > SAVE_VERSION) return { ok: false, error: SAVE_TEXT.errors.future };
  const r = store.set(slotKey(slot), JSON.stringify(makeEnvelope(slot, run, state, savedAt)));
  return r.ok ? r : { ok: false, error: SAVE_TEXT.errors.storageFull };
}

/** Called by the UI after every month end and every decision. */
export const saveAfterMonth = saveGame;
export const saveAfterDecision = saveGame;

export type LoadStatus = 'ok' | 'snapshot-mismatch' | 'replay-failed' | 'needs-migration' | 'migrated';

export type LoadResult =
  | { readonly ok: true; readonly save: SaveEnvelope; readonly state: GameState; readonly status: LoadStatus; readonly note: string | null }
  | Fail;

/** Prefers the snapshot, checked against a replay of the run when rules versions match. */
export function loadGame(store: KeyValueStore, slot: Slot): LoadResult {
  const raw = readSlot(store, slot);
  if (!raw.ok) return raw;
  const parsed = parseEnvelope(raw.value);
  if (!parsed.ok) return parsed;
  const { save } = parsed;
  if (save.run.rulesVersion < RULES_VERSION) {
    const state = migrateState(save.state);
    const run = { situation: save.run.situation, seed: save.run.seed, rulesVersion: RULES_VERSION, actions: [], base: state };
    return { ok: true, save: { ...save, run, state }, state, status: 'migrated', note: SAVE_TEXT.notes.migrated };
  }
  if (save.run.rulesVersion !== RULES_VERSION) {
    return { ok: true, save, state: save.state, status: 'needs-migration', note: SAVE_TEXT.notes.needsMigration };
  }
  try {
    const replayed = replay(save.run).state;
    if (stateHash(replayed) !== stateHash(save.state)) {
      return { ok: true, save, state: replayed, status: 'snapshot-mismatch', note: SAVE_TEXT.notes.replayMismatch };
    }
    return { ok: true, save, state: save.state, status: 'ok', note: null };
  } catch {
    return { ok: true, save, state: save.state, status: 'replay-failed', note: SAVE_TEXT.notes.replayFailed };
  }
}

export function deleteGame(store: KeyValueStore, slot: Slot): SaveResult {
  if (!isSlot(slot)) return { ok: false, error: SAVE_TEXT.errors.badSlot };
  const r = store.remove(slotKey(slot));
  return r.ok ? r : { ok: false, error: SAVE_TEXT.errors.storageUnavailable };
}

export type SlotInfo =
  | { readonly slot: Slot; readonly kind: 'empty' }
  | { readonly slot: Slot; readonly kind: 'ok'; readonly savedAt: number; readonly summary: SaveSummary }
  | { readonly slot: Slot; readonly kind: 'future' | 'corrupt' | 'storage'; readonly error: string };

export function listSlots(store: KeyValueStore): SlotInfo[] {
  return SLOTS.map((slot): SlotInfo => {
    const raw = readSlot(store, slot);
    if (!raw.ok) return raw.kind === 'missing' ? { slot, kind: 'empty' } : { slot, kind: raw.kind === 'storage' ? 'storage' : 'corrupt', error: raw.error };
    const parsed = parseEnvelope(raw.value);
    if (!parsed.ok) return { slot, kind: parsed.kind === 'future' ? 'future' : 'corrupt', error: parsed.error };
    return { slot, kind: 'ok', savedAt: parsed.save.savedAt, summary: parsed.save.summary };
  });
}
