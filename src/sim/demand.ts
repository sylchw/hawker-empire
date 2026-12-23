import { MARKET } from '../content/market';
import { divRound, lookup } from './intmath';

export interface DemandInput {
  readonly footfall: number;
  readonly appetitePct: number;
  readonly eventDemandPct: number;
  readonly qualityPct: number;
  readonly reputationPct: number;
  readonly valuePct: number;
  readonly hygienePct: number;
  readonly rivalAppeal: number;
  readonly elsewhereAppeal: number;
  readonly capacityPlates: number;
  readonly queueLimitPct: number;
  /** Customer noise, 100 = none. */
  readonly noisePct: number;
}

export interface DemandResult {
  readonly interested: number;
  readonly appeal: number;
  readonly attracted: number;
  readonly capacity: number;
  readonly sold: number;
  /** Attracted customers who did not get a plate. */
  readonly unserved: number;
  /** Unserved customers who left because the queue was too long. */
  readonly walkedAway: number;
  /** Overflow past capacity as a percentage of capacity. */
  readonly queueOverPct: number;
  readonly reputationChange: number;
}

const pct = (value: number, p: number) => divRound(value * p, 100);

export function appealOf(qualityPct: number, reputationPct: number, valuePct: number, hygienePct: number): number {
  return divRound(divRound(qualityPct * reputationPct, 100) * divRound(valuePct * hygienePct, 100), 100);
}

export function demand(i: DemandInput): DemandResult {
  const interested = pct(pct(pct(i.footfall, i.appetitePct), i.eventDemandPct), i.noisePct);
  const appeal = appealOf(i.qualityPct, i.reputationPct, i.valuePct, i.hygienePct);
  const pool = appeal + i.rivalAppeal + i.elsewhereAppeal;
  const attracted = pool > 0 ? divRound(interested * appeal, pool) : 0;
  const capacity = i.capacityPlates;
  const sold = attracted < capacity ? attracted : capacity;
  const unserved = attracted - sold;
  const queueMax = capacity + pct(capacity, i.queueLimitPct);
  const walkedAway = attracted > queueMax ? attracted - queueMax : 0;
  const queueOverPct = capacity > 0 ? divRound(unserved * 100, capacity) : unserved > 0 ? 1000 : 0;
  const fill = i.queueLimitPct > 0 ? divRound(queueOverPct * 100, i.queueLimitPct) : queueOverPct > 0 ? 1000 : 0;
  const reputationChange = unserved > 0 ? lookup(MARKET.queueReputation, fill) : 0;
  return { interested, appeal, attracted, capacity, sold, unserved, walkedAway, queueOverPct, reputationChange };
}

export function valuePctFor(priceCents: number, goingRateCents: number): number {
  return lookup(MARKET.valueForMoney, divRound(priceCents * 100, goingRateCents));
}

export function reputationPctFor(reputation: number): number {
  return lookup(MARKET.reputationAppeal, reputation);
}
