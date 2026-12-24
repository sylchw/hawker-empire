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
  maxSites: 6,
} as const;
