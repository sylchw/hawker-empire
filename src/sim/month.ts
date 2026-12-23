import { CENTRES, RIVALS } from '../content/centres';
import { DISHES } from '../content/dishes';
import { PRICE_LEVEL } from '../content/eras';
import { MARKET } from '../content/market';
import { yearOf } from './calendar';
import { demand, reputationPctFor, valuePctFor, type DemandResult } from './demand';
import { clamp, divRound, lookup } from './intmath';
import type { Stream } from './rng';
import { crewCapacityPct, crewDemandPct, crewQualityPct } from './staff';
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
    eventDemandPct: divRound(eventDemandPct * crewDemandPct(state.crew), 100),
    qualityPct: crewQualityPct(state.crew),
    reputationPct: reputationPctFor(state.reputation),
    valuePct: valuePctFor(state.priceCents, goingRateCents(state.month)),
    hygienePct: 100,
    rivalAppeal: rivalAppealAt(state.month),
    elsewhereAppeal: MARKET.elsewhereAppeal,
    capacityPlates: divRound(capacityFor(state.stall.dish) * crewCapacityPct(state.crew), 100),
    queueLimitPct: MARKET.queueLimitPct,
    noisePct: 100 + customers.between(-MARKET.customerNoisePct, MARKET.customerNoisePct),
  });
}

export function nextReputation(reputation: number, change: number): number {
  return clamp(reputation + change, 0, 100);
}
