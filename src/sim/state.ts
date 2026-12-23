import { SITUATIONS, type SituationId } from '../content/situations';
import { monthIndex } from './calendar';
import { seedRng, type RngState } from './rng';

export const RULES_VERSION = 1;

export interface MonthReport {
  readonly month: number;
  readonly plates: number;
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
    lastReport: null,
    finished: false,
    rng: seedRng(seed),
  };
}
