/** Growth from one stall to two, docs/game_design.md section 15. Design estimates; the two-stall limit is real. */
export const SECOND_STALL = {
  /** A trusted cook: an assistant trained at least once, with loyalty this high. */
  trustedTrained: 1,
  trustedLoyalty: 60,
  /** Steady profit: this many months in a row above zero. */
  steadyMonths: 3,
  /** Hawker centres allow two stalls per person. */
  maxStalls: 2,
  /** Quality at the stall you are not at, before the cook's skill. */
  awayQualityPct: 90,
  /** Each training level of the cook in charge wins back this much quality. */
  qualityPerTraining: 3,
  leaseMonths: 36,
} as const;

/** Stage 4: coffee shops and food courts, open once both hawker stalls are taken. Design estimates. */
export const UNITS = {
  /** A unit is run by a hired manager, paid this much a month at price level 100. */
  managerWageCents: 420_000,
  /** Work permit holders may work in coffee shops and food courts, so helpers there cost less. */
  helperWagePct: 80,
  /** A manager keeps quality closer to the owner's than a cook alone. */
  managerQualityPct: 94,
  /** Most sites, counting both hawker stalls. */
  maxSites: 12,
} as const;

/** Stage 6: branded outlets, company-run or franchised. Design estimates. */
export const OUTLETS = {
  minReputation: 70,
  minManagedUnits: 2,
  /** A company-run outlet costs more to set up than a stall and needs a manager. */
  setupCents: 4_000_000,
  /** A franchisee pays a fee to sign, then a royalty on takings, and runs it at their own cost. */
  franchiseFeeCents: 2_000_000,
  royaltyPct: 6,
  /** Franchisees keep less of the standard than your own managers. */
  franchiseQualityPct: 88,
  maxOutlets: 6,
} as const;

/** Stage 5: a central kitchen at four or more sites. Design estimates. */
export const KITCHEN = {
  minSites: 4,
  setupCents: 3_000_000,
  /** Running cost a month at price level 100. */
  monthlyCents: 500_000,
  /** At a full share cooked centrally: cheaper ingredients and steadier quality at the other sites. */
  ingredientCutPct: 15,
  qualityLiftPct: 6,
  shares: [0, 50, 100] as readonly number[],
  /** "It tastes different now": each month the gap grows by share/50 points, and shrinks by 1 with no central cooking. */
  tasteGapMax: 15,
} as const;
