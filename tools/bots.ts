import type { IngredientQuality, Portion } from '../src/content/offer';
import type { Action } from '../src/sim/actions';
import { Stream } from '../src/sim/rng';
import { goingRateCents } from '../src/sim/month';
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

/** Holds one price (as a percentage of the going rate), portion and ingredient quality. */
export function fixedOfferBot(pricePct: number, portion: Portion, quality: IngredientQuality): Bot {
  return {
    name: `offer-${pricePct}-${portion}-${quality}`,
    decide: (state) => {
      const actions: Action[] = [];
      const price = Math.max(1, Math.round((goingRateCents(state.month) * pricePct) / 100));
      if (state.priceCents !== price) actions.push({ type: 'setPrice', priceCents: price });
      if (state.offer.portion !== portion) actions.push({ type: 'setPortion', portion });
      if (state.offer.quality !== quality) actions.push({ type: 'setQuality', quality });
      return actions;
    },
    choose: (_s, _e, ids) => ids[0]!,
  };
}
