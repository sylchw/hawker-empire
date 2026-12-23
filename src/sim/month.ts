import { CENTRES, RIVALS } from '../content/centres';
import { DISHES } from '../content/dishes';
import { PRICE_LEVEL } from '../content/eras';
import { MARKET } from '../content/market';
import { yearOf } from './calendar';
import { demand, reputationPctFor, type DemandResult } from './demand';
import { clamp, divRound, lookup, mulPct } from './intmath';
import { crowdValuePct, ingredientQualityPct, portionValuePct } from './offer';
import { recipeQualityPct } from './recipe';
import type { Stream } from './rng';
import type { GameState } from './state';

export function goingRateCents(month: number): number {
  return divRound(MARKET.basePlateCents * lookup(PRICE_LEVEL, yearOf(month)), 100);
}

export function capacityFor(dishId: string): number {
  const dish = DISHES.find((d) => d.id === dishId);
  if (!dish) throw new Error(`unknown dish ${dishId}`);
  return MARKET.cookPlatesPerDay[dish.pace] * MARKET.openDays;
}

export function rivalAppealAt(month: number): number {
  const year = yearOf(month);
  return RIVALS.filter((r) => r.fromYear <= year).reduce((sum, r) => sum + r.appeal, 0);
}

export function monthDemand(state: GameState, customers: Stream, eventDemandPct = 100): DemandResult | null {
  if (!state.stall) return null;
  const centre = CENTRES.find((c) => c.id === state.stall?.centre);
  if (!centre) throw new Error(`unknown centre ${state.stall.centre}`);
  return demand({
    footfall: centre.footfall,
    appetitePct: 100,
    eventDemandPct,
    qualityPct: mulPct(ingredientQualityPct(centre.crowd, state.offer.quality), recipeQualityPct(state)),
    reputationPct: reputationPctFor(state.reputation),
    valuePct: mulPct(crowdValuePct(centre.crowd, state.priceCents, goingRateCents(state.month)), portionValuePct(centre.crowd, state.offer.portion)),
    hygienePct: 100,
    rivalAppeal: rivalAppealAt(state.month),
    elsewhereAppeal: MARKET.elsewhereAppeal,
    capacityPlates: capacityFor(state.stall.dish),
    queueLimitPct: MARKET.queueLimitPct,
    noisePct: 100 + customers.between(-MARKET.customerNoisePct, MARKET.customerNoisePct),
  });
}

export function nextReputation(reputation: number, change: number): number {
  return clamp(reputation + change, 0, 100);
}
