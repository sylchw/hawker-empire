import { MARKET } from '../content/market';
import { SITUATIONS, type SituationId } from '../content/situations';
import { monthIndex } from './calendar';
import { rentFor, type Ledger, type Reason } from './ledger';
import { newEventState, startMonth, type ActiveEffect, type EventState } from './events';
import { goingRateCents } from './month';
import { newRivals, type RivalsState } from './rivals';
import { seedRng, Stream, type RngState } from './rng';

export const RULES_VERSION = 1;

export interface Stall {
  readonly centre: string;
  readonly dish: string;
  readonly rentCents: number;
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
  /** Rival moves that were in effect this month. */
  readonly rivalNotes: readonly string[];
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
  readonly lastReport: MonthReport | null;
  /** Month ends in a row with cash below zero. */
  readonly negativeMonths: number;
  readonly closed: boolean;
  readonly finished: boolean;
  readonly events: EventState;
  readonly rivals: RivalsState;
  readonly rng: RngState;
}

export function newGame(situation: SituationId, seed: string): GameState {
  const s = SITUATIONS[situation];
  const rng = seedRng(seed);
  const eventRng = new Stream(rng.events);
  const rivalRng = new Stream(rng.rivals);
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
    stall: { centre: s.startCentre, dish: s.startDish, rentCents: rentFor(s.startCentre, s.startYear) },
    staffWagesCents: 0,
    lastReport: null,
    negativeMonths: 0,
    closed: false,
    finished: false,
    events,
    rivals: newRivals(s.startYear, goingRateCents(month), rivalRng),
    rng: { ...rng, events: eventRng.state(), rivals: rivalRng.state() },
  };
}
