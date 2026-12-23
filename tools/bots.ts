import type { IngredientQuality, Portion } from '../src/content/offer';
import type { Action } from '../src/sim/actions';
import { goingRateCents } from '../src/sim/month';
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

/** Keeps the price at the going rate every month. */
export const holdBot: Bot = {
  name: 'hold',
  decide: (state) => {
    const going = goingRateCents(state.month);
    return going === state.priceCents ? [] : [{ type: 'setPrice', priceCents: going }];
  },
  choose: (_s, _e, ids) => ids[0]!,
};

/** Cuts to 78% of the going rate in the first month and holds it while Lucky Wok fights; gives up after eight months of war. */
export const priceWarBot: Bot = {
  name: 'priceWar',
  decide: (state) => {
    const going = goingRateCents(state.month);
    const fighter = state.rivals.list.find((r) => r.kind === 'priceFighter');
    const first = state.lastReport === null;
    const fighting = fighter !== undefined && fighter.war && fighter.warMonths < 8 && fighter.closedMonths === 0;
    const target = first ? Math.round((going * 78) / 100) : fighting ? state.priceCents : going;
    return target === state.priceCents ? [] : [{ type: 'setPrice', priceCents: target }];
  },
  choose: (_s, _e, ids) => ids[0]!,
};

export const BOTS: Readonly<Record<string, Bot>> = {
  passive: passiveBot,
  random: randomBot,
  hold: holdBot,
  priceWar: priceWarBot,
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
