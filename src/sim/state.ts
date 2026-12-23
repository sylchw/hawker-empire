import { MARKET } from '../content/market';
import { SITUATIONS, type SituationId } from '../content/situations';
import { monthIndex } from './calendar';
import { seedRng, type RngState } from './rng';

export const RULES_VERSION = 1;

export interface Stall {
  readonly centre: string;
  readonly dish: string;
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
  readonly lastReport: MonthReport | null;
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
    stall: { centre: s.startCentre, dish: s.startDish },
    lastReport: null,
    finished: false,
    rng: seedRng(seed),
  };
}
