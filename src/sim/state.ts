import { MARKET } from '../content/market';
import { SITUATIONS, type SituationId } from '../content/situations';
import { BIDDING } from '../content/bidding';
import type { BidResult, Tender } from './bidding';
import { monthIndex, yearOf } from './calendar';
import { rentFor, type Ledger, type Reason } from './ledger';
import { newEventState, startMonth, type ActiveEffect, type EventState } from './events';
import { seedRng, Stream, type RngState } from './rng';
import { newCrew, type Crew } from './staff';

export const RULES_VERSION = 1;

export interface Stall {
  readonly centre: string;
  readonly dish: string;
  readonly rentCents: number;
  /** The rent bid that won the stall, or the renewed rent. */
  readonly bidCents: number;
  readonly leaseEndMonth: number;
}

export interface MonthReport {
  readonly month: number;
  readonly plates: number;
  readonly interested: number;
  readonly attracted: number;
  readonly capacity: number;
  readonly unserved: number;
  readonly walkedAway: number;
  readonly queueOverPct: number;
  readonly reputationChange: number;
  readonly revenueCents: number;
  readonly costCents: number;
  readonly profitCents: number;
  readonly ledger: Ledger;
  /** Why profit changed since last month; adds up to the change. */
  readonly reasons: readonly Reason[];
  readonly cashBeforeCents: number;
  readonly cashAfterCents: number;
  /** Event effects that applied this month. */
  readonly effects: readonly ActiveEffect[];
}

export interface GameState {
  readonly rulesVersion: number;
  readonly situation: SituationId;
  readonly seed: string;
  readonly month: number;
  readonly cashCents: number;
  readonly priceCents: number;
  readonly reputation: number;
  readonly stall: Stall | null;
  readonly staffWagesCents: number;
  readonly crew: Crew;
  readonly lastReport: MonthReport | null;
  /** Month ends in a row with cash below zero. */
  readonly negativeMonths: number;
  readonly closed: boolean;
  readonly finished: boolean;
  readonly events: EventState;
  readonly tender: Tender | null;
  readonly lastBid: BidResult | null;
  readonly rng: RngState;
}

function startStall(centre: string, dish: string, month: number): Stall {
  const rentCents = rentFor(centre, yearOf(month));
  return { centre, dish, rentCents, bidCents: rentCents, leaseEndMonth: month + BIDDING.leaseMonths };
}

export function newGame(situation: SituationId, seed: string): GameState {
  const s = SITUATIONS[situation];
  const rng = seedRng(seed);
  const eventRng = new Stream(rng.events);
  const staffRng = new Stream(rng.staff);
  const month = monthIndex(s.startYear, 1);
  const events = startMonth(newEventState(situation, eventRng), situation, month, eventRng);
  return {
    rulesVersion: RULES_VERSION,
    situation,
    seed,
    month,
    cashCents: s.startCashCents,
    priceCents: s.startPriceCents,
    reputation: MARKET.startReputation,
    stall: startStall(s.startCentre, s.startDish, month),
    staffWagesCents: 0,
    crew: newCrew(staffRng),
    lastReport: null,
    negativeMonths: 0,
    closed: false,
    finished: false,
    events,
    tender: null,
    lastBid: null,
    rng: { ...rng, events: eventRng.state(), staff: staffRng.state() },
  };
}
