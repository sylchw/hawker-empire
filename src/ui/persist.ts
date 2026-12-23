import { deleteGame, loadGame, localStorageStore, resumeLine, saveAfterMonth, type KeyValueStore } from '../platform';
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
  return { model: fresh, resume: null };
}

/** Saves the run whenever an action was applied. */
export function autosave(prev: GameModel, next: GameModel, store: KeyValueStore = localStorageStore()): void {
  if (next.actions.length === prev.actions.length) return;
  saveAfterMonth(store, SLOT, runOf(next), next.state, Date.now());
}
