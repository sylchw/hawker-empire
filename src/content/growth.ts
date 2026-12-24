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
