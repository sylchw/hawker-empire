import type { Action } from '../src/sim/actions';
import { Stream } from '../src/sim/rng';
import type { GameState } from '../src/sim/state';

export interface Bot {
  readonly name: string;
  /** Actions to take before the month ends. */
  decide(state: GameState, rng: Stream): Action[];
  choose(state: GameState, eventId: string, choiceIds: readonly string[], rng: Stream): string;
}

export const passiveBot: Bot = {
  name: 'passive',
  decide: () => [],
  choose: (_s, _e, ids) => ids[0]!,
};

export const randomBot: Bot = {
  name: 'random',
  decide: (state, rng) => {
    if (!rng.chance(30)) return [];
    const step = rng.between(-10, 10);
    const next = state.priceCents + (state.priceCents * step - ((state.priceCents * step) % 100)) / 100;
    return [{ type: 'setPrice', priceCents: next < 1 ? 1 : next }];
  },
  choose: (_s, _e, ids, rng) => ids[rng.below(ids.length)]!,
};

export const BOTS: Readonly<Record<string, Bot>> = {
  passive: passiveBot,
  random: randomBot,
};
