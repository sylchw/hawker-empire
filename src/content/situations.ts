export type SituationId = '1965' | '1997' | '2015';

export interface Situation {
  readonly id: SituationId;
  readonly startYear: number;
  readonly startCashCents: number;
  readonly startPriceCents: number;
  /** Placeholder until bidding lands in T1.11. */
  readonly startCentre: string;
  readonly startDish: string;
}

export const FIRST_YEAR = 1965;
export const LAST_YEAR = 2026;

export const SITUATIONS: Readonly<Record<SituationId, Situation>> = {
  '1965': { id: '1965', startYear: 1965, startCashCents: 30_000, startPriceCents: 50, startCentre: 'estateMarket', startDish: 'chickenRice' },
  '1997': { id: '1997', startYear: 1997, startCashCents: 1_000_000, startPriceCents: 250, startCentre: 'estateMarket', startDish: 'chickenRice' },
  '2015': { id: '2015', startYear: 2015, startCashCents: 1_000_000, startPriceCents: 360, startCentre: 'estateMarket', startDish: 'chickenRice' },
};
