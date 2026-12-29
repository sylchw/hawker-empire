import { fameDemandPct, fameQualityPct } from './fame';
import { HALAL } from '../content/offer';
import { regularsDemandPct } from './regulars';
import { supplyQualityPct } from './supply';
import { hygieneAppealPct, openDaysPct } from './hygiene';
import { CENTRES } from '../content/centres';
import { DISHES } from '../content/dishes';
import { PRICE_LEVEL } from '../content/eras';
import { MARKET } from '../content/market';
import { yearOf } from './calendar';
import { demand, reputationPctFor, type DemandResult } from './demand';
import { clamp, divRound, lookup, mulPct } from './intmath';
import { crowdValuePct, ingredientQualityPct, portionValuePct, storageAppealPct } from './offer';
import { recipeQualityPct } from './recipe';
import { stallDemandPct } from './opening';
import { totalAppeal } from './rivals';
import { trickBonus, trickCapacityPct, trickDemandPct, trickQualityPct, trickQueueLimitPct } from './tricks';
import type { Stream } from './rng';
import { successionCapacityPct, successionDemandPct, successionQualityPct } from './succession';
import { crewCapacityPct, crewDemandPct, crewQualityPct } from './staff';
import type { GameState } from './state';

export function goingRateCents(month: number): number {
  return divRound(MARKET.basePlateCents * lookup(PRICE_LEVEL, yearOf(month)), 100);
}

/** The going rate for one dish: slow, skilled dishes command more. */
export function dishRateCents(month: number, dishId: string): number {
  const dish = DISHES.find((d) => d.id === dishId);
  return divRound(goingRateCents(month) * (dish ? dish.pricePct : 100), 100);
}

export function capacityFor(dishId: string): number {
  const dish = DISHES.find((d) => d.id === dishId);
  if (!dish) throw new Error(`unknown dish ${dishId}`);
  return MARKET.cookPlatesPerDay[dish.pace] * MARKET.openDays;
}

export const rivalAppealOf = (state: GameState) => totalAppeal(state.rivals, goingRateCents(state.month));

/** Old regulars soften how much a high price puts people off. */
const tolerated = (valuePct: number, tolerancePct: number): number => (valuePct >= 100 ? valuePct : 100 - divRound((100 - valuePct) * (100 - tolerancePct), 100));

export function monthDemand(state: GameState, customers: Stream, eventDemandPct = 100, rivalAppeal = rivalAppealOf(state), supplyPct = 100): DemandResult | null {
  if (!state.stall) return null;
  const centre = CENTRES.find((c) => c.id === state.stall?.centre);
  if (!centre) throw new Error(`unknown centre ${state.stall.centre}`);
  return demand({
    footfall: centre.footfall,
    appetitePct: 100,
    eventDemandPct: mulPct(mulPct(mulPct(mulPct(mulPct(eventDemandPct, successionDemandPct(state)), crewDemandPct(state.crew)), trickDemandPct(state, centre.crowd)), stallDemandPct(state)), mulPct(mulPct(openDaysPct(state.hygiene), supplyPct), mulPct(mulPct(fameDemandPct(state.fame, state.month), state.halal ? HALAL.demandPct : 100), regularsDemandPct(state)))),
    qualityPct: mulPct(successionQualityPct(state), mulPct(mulPct(mulPct(mulPct(ingredientQualityPct(centre.crowd, state.offer.quality), storageAppealPct(centre.crowd, state.offer.storage)), supplyQualityPct(state)), recipeQualityPct(state)), mulPct(mulPct(crewQualityPct(state.crew), trickQualityPct(state)), fameQualityPct(state.fame)))),
    reputationPct: reputationPctFor(state.reputation),
    valuePct: mulPct(tolerated(crowdValuePct(centre.crowd, state.priceCents, dishRateCents(state.month, state.stall.dish)), trickBonus(state, 'priceTolerancePct')), portionValuePct(centre.crowd, state.offer.portion)),
    hygienePct: hygieneAppealPct(state.hygiene, state.month),
    rivalAppeal: divRound(rivalAppeal * (100 - trickBonus(state, 'rivalPct')), 100),
    elsewhereAppeal: MARKET.elsewhereAppeal,
    capacityPlates: divRound(divRound(divRound(capacityFor(state.stall.dish) * crewCapacityPct(state.crew), 100) * trickCapacityPct(state), 100) * successionCapacityPct(state), 100),
    queueLimitPct: trickQueueLimitPct(state),
    noisePct: 100 + customers.between(-MARKET.customerNoisePct, MARKET.customerNoisePct),
  });
}

export function nextReputation(reputation: number, change: number): number {
  return clamp(reputation + change, 0, 100);
}
