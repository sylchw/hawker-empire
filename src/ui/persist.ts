import type { SituationId } from '../content/situations';
import { addPairing, deleteGame, loadGame, loadScrapbook, localStorageStore, saveScrapbook, resumeLine, saveAfterMonth, type KeyValueStore } from '../platform';
import { FINAL_MONTH } from '../sim/calendar';
import { withBaselineAssistant } from '../sim/staff';
import { decisionsFromQuery } from './demoDecisions';
import { recordRun } from './scrapbookRecord';
import { dispatch, enqueue, fromRun, newModel, runOf, type GameModel } from './game';

const SLOT = 1;

export interface Start {
  readonly model: GameModel;
  readonly resume: string | null;
}

export function startGame(search: string, store: KeyValueStore = localStorageStore()): Start {
  const params = new URLSearchParams(search);
  if (params.has('new')) deleteGame(store, SLOT);
  const loaded = params.has('new') ? null : loadGame(store, SLOT);
  if (loaded?.ok && !loaded.state.finished) {
    return { model: fromRun(loaded.state, loaded.save.run.actions, loaded.save.run.base), resume: resumeLine({ state: loaded.state }) };
  }
  // `?y1997` starts the test links in a 1997 run.
  const fresh = enqueue(newModel(undefined, params.has('y1997') ? '1997' : '2015'), decisionsFromQuery(search));
  if (params.has('broke')) return { model: { ...fresh, state: { ...fresh.state, cashCents: -500_000 } }, resume: null };
  if (params.has('fairbid')) return { model: dispatch(dispatch(fresh, { type: 'openRun', dish: 'chickenRice' }), { type: 'openTender' }), resume: null };
  if (params.has('bid')) return { model: dispatch(fresh, { type: 'openTender' }), resume: null };
  const at = Number(params.get('at'));
  if (at > 0) {
    const opened = dispatch(fresh, { type: 'openRun', dish: 'chickenRice' });
    const month = Math.min(opened.state.month + at, FINAL_MONTH);
    const { fair: _fair, ...stall } = opened.state.stall!;
    const base = { ...opened.state, month, stall: { ...stall, leaseEndMonth: month + 36, rentCents: 125_000 } };
    // `&wave` starts with a regular waving, for testing.
    const grown = params.has('branch') ? { ...base, reputation: params.has('famous') ? 80 : base.reputation, cashCents: params.has('rich') ? 10_000_000 : 3_000_000, profitStreak: 4, crew: { ...withBaselineAssistant(base).crew, assistant: { ...withBaselineAssistant(base).crew.assistant!, trained: 1, loyalty: 70 } } } : base;
    // `&handed` starts with an apprentice who took over five years ago.
    const handed = params.has('handed') ? { ...grown, succession: { since: month - 60, successor: 'apprentice' as const, preparing: null, handovers: 1 } } : grown;
    const state = params.has('wave') ? { ...handed, regulars: { ...grown.regulars, since: month, list: [{ id: 'mdmTan', heart: 40, told: 0, wavingSince: month, gifted: false }] } } : handed;
    return { model: fromRun(state, [], state), resume: null };
  }
  const rush = params.get('rush');
  if (rush === 'normal' || rush === 'relaxed') {
    const state = { ...fresh.state, rush: { ...fresh.state.rush, offer: { month: fresh.state.month } } };
    return { model: { ...fresh, state, playing: rush }, resume: null };
  }
  return { model: fresh, resume: null };
}

/** Saves the run whenever an action was applied. */
export function autosave(prev: GameModel, next: GameModel, store: KeyValueStore = localStorageStore()): void {
  if (next.actions.length === prev.actions.length) return;
  saveAfterMonth(store, SLOT, runOf(next), next.state, Date.now());
  recordRun(store, prev.state, next.state);
}

/** Adds pairings found in this run to the scrapbook, which outlives runs. */
export function recordPairings(store: KeyValueStore, found: readonly string[]): void {
  if (found.length === 0) return;
  const loaded = loadScrapbook(store);
  if (!loaded.ok) return;
  const book = found.reduce(addPairing, loaded.book);
  if (book !== loaded.book) saveScrapbook(store, book);
}

const DEV_PARAMS = ['at', 'new', 'broke', 'bid', 'fairbid', 'rush', 'sheet', 'scene'];

/** Dev and test links skip the title screen. */
export const skipsTitle = (search: string): boolean => DEV_PARAMS.some((k) => new URLSearchParams(search).has(k));

export function savedRun(store: KeyValueStore = localStorageStore()): Start | null {
  const loaded = loadGame(store, SLOT);
  if (!loaded.ok || loaded.state.finished) return null;
  return { model: fromRun(loaded.state, loaded.save.run.actions, loaded.save.run.base), resume: resumeLine({ state: loaded.state }) };
}

export function pairingCount(store: KeyValueStore = localStorageStore()): number {
  const book = loadScrapbook(store);
  return book.ok ? book.book.pairingsFound.length : 0;
}

/** A fresh run at the fair with the chosen dish, paused until the player presses 1x. */
export function startOpening(dish: string, seed: string, twist?: string, situation: SituationId = '2015', store: KeyValueStore = localStorageStore()): Start {
  deleteGame(store, SLOT);
  const opened = dispatch(newModel(seed, situation), { type: 'openRun', dish, ...(twist ? { twist } : {}) });
  return { model: { ...opened, speed: 'paused', lastRun: 1 }, resume: null };
}
