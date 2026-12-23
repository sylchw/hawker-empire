import { MARKET } from '../content/market';
import { SITUATIONS, type SituationId } from '../content/situations';
import { monthIndex } from './calendar';
import { rentFor, type Ledger, type Reason } from './ledger';
import { seedRng, type RngState } from './rng';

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
  readonly rng: RngState;
}

export function newGame(situation: SituationId, seed: string): GameState {
  const s = SITUATIONS[situation];
  return {
    rulesVersion: RULES_VERSION,
    situation,
    seed,
    month: monthIndex(s.startYear, 1),
    cashCents: s.startCashCents,
    priceCents: s.startPriceCents,
    reputation: MARKET.startReputation,
    stall: { centre: s.startCentre, dish: s.startDish, rentCents: rentFor(s.startCentre, s.startYear) },
    staffWagesCents: 0,
    lastReport: null,
    negativeMonths: 0,
    closed: false,
    finished: false,
    rng: seedRng(seed),
  };
}
