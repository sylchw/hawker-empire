import { applyAction, newGame, type Action, type GameState } from '../sim';
import type { RunSpeed, Speed } from './clock';
import type { Decision } from './decision';

export interface GameModel {
  readonly state: GameState;
  readonly actions: readonly Action[];
  readonly pending: readonly Decision[];
  readonly speed: Speed;
  /** Speed to return to when pausing with the toggle. */
  readonly lastRun: RunSpeed;
  /** Speed to return to once every pending decision is answered. */
  readonly resumeSpeed: Speed;
}

export const START_SEED = 'hawker-1';

export function newModel(): GameModel {
  return {
    state: newGame('2015', START_SEED),
    actions: [],
    pending: [],
    speed: 'paused',
    lastRun: 1,
    resumeSpeed: 'paused',
  };
}

export function dispatch(model: GameModel, action: Action): GameModel {
  const result = applyAction(model.state, action);
  if (!result.ok) return model;
  return { ...model, state: result.state, actions: [...model.actions, action] };
}

export function endMonth(model: GameModel): GameModel {
  const next = dispatch(model, { type: 'endMonth' });
  return next.state.finished ? { ...next, speed: 'paused' } : next;
}

export function setSpeed(model: GameModel, speed: Speed): GameModel {
  if (model.pending.length > 0 || model.speed === speed) return model;
  return { ...model, speed, lastRun: speed === 'paused' ? model.lastRun : speed };
}

export function toggleSpeed(model: GameModel): GameModel {
  return setSpeed(model, model.speed === 'paused' ? model.lastRun : 'paused');
}

/** Queues decisions; the first one pauses the clock. */
export function enqueue(model: GameModel, decisions: readonly Decision[]): GameModel {
  if (decisions.length === 0) return model;
  const first = model.pending.length === 0;
  return {
    ...model,
    pending: [...model.pending, ...decisions],
    speed: 'paused',
    resumeSpeed: first ? model.speed : model.resumeSpeed,
  };
}

/** Answers the decision on screen; the clock resumes when the queue empties. */
export function answer(model: GameModel): GameModel {
  if (model.pending.length === 0) return model;
  const pending = model.pending.slice(1);
  return pending.length > 0 ? { ...model, pending } : { ...model, pending, speed: model.resumeSpeed };
}
