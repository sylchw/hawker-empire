import type { SituationId } from '../content/situations';
import { specialFor } from '../sim/lunchRush';
import { applyAction, newGame, RULES_VERSION, type Action, type GameState, type RewardMoment, type Run, type RushTap } from '../sim';
import { rushDecision, rushDecisionId } from './rushDecision';
import { trickDecision, trickDecisionId } from './trickDecision';
import { eventDecision, eventDecisionId, outcomeDecision } from './eventDecisions';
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
  /** Rewards from applied actions, waiting for the effects layer. */
  readonly rewards: readonly RewardMoment[];
  /** A Lunch Rush being played; the clock is held. */
  readonly playing: 'normal' | 'relaxed' | null;
  /** Starting state of a run migrated from older rules. */
  readonly base?: GameState;
}

export const START_SEED = 'hawker-1';

export function newModel(seed = START_SEED, situation: SituationId = '2015'): GameModel {
  return fromRun(newGame(situation, seed), []);
}

export function fromRun(state: GameState, actions: readonly Action[], base?: GameState): GameModel {
  return syncEvents({ ...(base ? { base } : {}), state, actions, pending: [], speed: 'paused', lastRun: 1, resumeSpeed: 'paused', rewards: [], playing: null });
}

export function runOf(model: GameModel): Run {
  return { situation: model.state.situation, seed: model.state.seed, rulesVersion: RULES_VERSION, actions: model.actions, ...(model.base ? { base: model.base } : {}) };
}

/** Puts every simulation decision that is not on screen yet into the queue. */
export function syncEvents(model: GameModel): GameModel {
  const shown = new Set(model.pending.map((d) => d.id));
  const fresh = model.state.events.pending.filter((p) => !shown.has(eventDecisionId(p))).map(eventDecision);
  const offer = model.state.rush.offer;
  const rush = offer && model.playing === null && !shown.has(rushDecisionId(offer.month)) ? [rushDecision(offer.month, model.state.crew.assistant !== null, specialFor(model.state).kind)] : [];
  const trick = model.state.tricks.offer && !shown.has(trickDecisionId(model.state.tricks.offers)) ? [trickDecision(model.state)] : [];
  return enqueue(model, [...fresh, ...rush, ...trick]);
}

export function dispatch(model: GameModel, action: Action): GameModel {
  const result = applyAction(model.state, action);
  if (!result.ok) return model;
  const rewards = result.rewards.length > 0 ? [...model.rewards, ...result.rewards] : model.rewards;
  return { ...model, state: result.state, actions: [...model.actions, action], rewards };
}

/** Hands the queued rewards to the effects layer; the game state is untouched. */
export function takeRewards(model: GameModel): { model: GameModel; rewards: readonly RewardMoment[] } {
  if (model.rewards.length === 0) return { model, rewards: [] };
  return { model: { ...model, rewards: [] }, rewards: model.rewards };
}

export function endMonth(model: GameModel): GameModel {
  const next = syncEvents(dispatch(model, { type: 'endMonth' }));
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
export function answer(model: GameModel, choiceId?: string): GameModel {
  const current = model.pending[0];
  if (!current) return model;
  let next = model;
  let follow: GameModel['pending'] = [];
  if (current.rush) {
    if (choiceId === 'delegate') {
      next = dispatch(model, { type: 'rush', mode: 'delegate', taps: [] });
      if (next === model) return model;
    } else if (choiceId === 'normal' || choiceId === 'relaxed') {
      return { ...model, pending: model.pending.slice(1), playing: choiceId };
    } else {
      return model;
    }
  } else if (current.trick) {
    if (choiceId === undefined) return model;
    const [id, swap] = choiceId.split('|');
    next = dispatch(model, { type: 'pickTrick', id: choiceId === 'skip' || id === undefined ? null : id, ...(swap ? { swap } : {}) });
    if (next === model) return model;
  } else if (current.eventId) {
    if (choiceId === undefined) return model;
    next = dispatch(model, { type: 'choose', eventId: current.eventId, choiceId });
    if (next === model) return model;
    const outcome = next.state.events.history[next.state.events.history.length - 1];
    if (outcome) follow = [outcomeDecision(outcome)];
  }
  const pending = [...follow, ...next.pending.slice(1)];
  return pending.length > 0 ? { ...next, pending } : { ...next, pending, speed: next.resumeSpeed };
}

/** Finishes a played rush with its taps; the clock resumes once nothing else is waiting. */
export function finishRush(model: GameModel, taps: readonly RushTap[]): GameModel {
  if (model.playing === null) return model;
  const next = dispatch(model, { type: 'rush', mode: model.playing, taps });
  if (next === model) return model;
  const done = { ...next, playing: null };
  return done.pending.length > 0 ? done : { ...done, speed: done.resumeSpeed };
}
