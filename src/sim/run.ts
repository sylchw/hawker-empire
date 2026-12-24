import type { SituationId } from '../content/situations';
import { applyAction, type Action } from './actions';
import type { RewardMoment } from './rewards';
import { newGame, RULES_VERSION, type GameState } from './state';

export interface Run {
  readonly situation: SituationId;
  readonly seed: string;
  readonly rulesVersion: number;
  readonly actions: readonly Action[];
  /** A save migrated from older rules replays from here instead of a new game. */
  readonly base?: GameState;
}

export interface ReplayResult {
  readonly state: GameState;
  readonly rewards: readonly RewardMoment[];
}

/** Replays a run from its first month. Throws on an illegal action or rules version. */
export function replay(run: Run): ReplayResult {
  if (run.rulesVersion !== RULES_VERSION) throw new Error(`rules version ${run.rulesVersion} is not ${RULES_VERSION}`);
  let state = run.base ?? newGame(run.situation, run.seed);
  const rewards: RewardMoment[] = [];
  run.actions.forEach((action, i) => {
    const result = applyAction(state, action);
    if (!result.ok) throw new Error(`action ${i} (${action.type}) rejected: ${result.error}`);
    state = result.state;
    rewards.push(...result.rewards);
  });
  return { state, rewards };
}

/** Key-sorted JSON, stable across engines. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const keys = Object.keys(value).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const obj = value as Record<string, unknown>;
  return `{${keys.filter((k) => obj[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(',')}}`;
}

/** FNV-1a 32-bit hash of the canonical state, as 8 hex digits. */
export function stateHash(state: GameState): string {
  const text = canonicalJson(state);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
