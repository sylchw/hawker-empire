import { addPairing, deleteGame, loadGame, loadScrapbook, localStorageStore, saveScrapbook, resumeLine, saveAfterMonth, type KeyValueStore } from '../platform';
import { decisionsFromQuery } from './demoDecisions';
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
    return { model: fromRun(loaded.state, loaded.save.run.actions), resume: resumeLine({ state: loaded.state }) };
  }
  const fresh = enqueue(newModel(), decisionsFromQuery(search));
  if (params.has('bid')) return { model: dispatch(fresh, { type: 'openTender' }), resume: null };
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
  recordPairings(store, next.state.recipe.pairingsFound);
}

/** Adds pairings found in this run to the scrapbook, which outlives runs. */
export function recordPairings(store: KeyValueStore, found: readonly string[]): void {
  if (found.length === 0) return;
  const loaded = loadScrapbook(store);
  if (!loaded.ok) return;
  const book = found.reduce(addPairing, loaded.book);
  if (book !== loaded.book) saveScrapbook(store, book);
}
