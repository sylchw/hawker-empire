export type SituationId = '1965' | '1997' | '2015';

export interface Situation {
  readonly id: SituationId;
  readonly startYear: number;
  readonly startCashCents: number;
  readonly startPriceCents: number;
  /** Placeholder until the full ledger lands in T1.2. */
  readonly monthlyCostCents: number;
  readonly basePlates: number;
  readonly platesSpread: number;
}

export const FIRST_YEAR = 1965;
export const LAST_YEAR = 2026;

export const SITUATIONS: Readonly<Record<SituationId, Situation>> = {
  '1965': { id: '1965', startYear: 1965, startCashCents: 30_000, startPriceCents: 50, monthlyCostCents: 67_800, basePlates: 1_400, platesSpread: 400 },
  '1997': { id: '1997', startYear: 1997, startCashCents: 1_000_000, startPriceCents: 250, monthlyCostCents: 942_500, basePlates: 3_600, platesSpread: 800 },
  '2015': { id: '2015', startYear: 2015, startCashCents: 1_000_000, startPriceCents: 360, monthlyCostCents: 1_352_500, basePlates: 3_600, platesSpread: 800 },
};
