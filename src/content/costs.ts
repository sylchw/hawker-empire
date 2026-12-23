/** Monthly running costs at price level 100 (2025). */
export const COSTS = {
  ingredientPerPlateCents: 224,
  utilityFixedCents: 56_000,
  utilityPerPlateCents: 14,
  serviceCents: 72_000,
  otherCents: 55_000,
  familyLivingCents: 250_000,
  /** One full-time assistant at price level 100. */
  assistantWageCents: 320_000,
  /** Months cash may stay below zero before the business closes. */
  cashWarningMonths: 3,
  /** One family loan per run, repaid monthly after a grace period. */
  familyLoanCents: 500_000,
  familyLoanGraceMonths: 6,
  familyLoanRepayCents: 25_000,
} as const;

/** Baseline stall rent by year, in cents. Rent follows its own curve, not the price level. */
export const RENT_CURVE: readonly (readonly [year: number, cents: number])[] = [
  [1965, 20_000],
  [1997, 90_000],
  [2015, 125_000],
  [2023, 125_000],
  [2025, 145_000],
  [2026, 145_000],
];

export const RENT_BASE_YEAR = 2025;
