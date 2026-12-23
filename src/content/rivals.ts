type Curve = readonly (readonly [number, number])[];

/** Percentages are of the going plate rate; "plates" are going-rate plates, so money scales with the era. */
export const FIGHTER_RULES = {
  qualityPct: 90,
  standingPct: 80,
  unitCostPct: 58,
  fixedPlates: 750,
  startCashPlates: [100, 800],
  cashCapPlates: 1_000,
  reopenCashPlates: 300,
  warTriggerPct: 80,
  ceaseFirePct: 92,
  floorPct: 58,
  undercutStepPct: 3,
  recoverStepPct: 3,
  shareJumpPm: 30,
  /** A war mood turns "thin till" when cash falls below this many going-rate plates. */
  strainedPlates: 200,
  closedMonths: 3,
  reopenStandingLossPct: 10,
} as const;

export const MASTER_RULES = {
  qualityPct: 140,
  standingPct: 48,
  startStaminaPct: 100,
  staminaLossMax: 2,
  staminaQuality: [[0, 50], [60, 80], [85, 100], [100, 100]] as Curve,
  minPricePct: 100,
  shareJumpPm: 50,
  /** Stamina at or below this makes a recipe offer possible. */
  offerStaminaPct: 50,
  slowsAt: [85, 70],
} as const;

/** Price moves smaller than this stay out of the news. */
export const NEWS_MIN_CHANGE_PCT = 2;

export const RIVAL_TEXT_KEYS: readonly string[] = [
  'rival.mood.fighter.calm',
  'rival.mood.fighter.match',
  'rival.mood.fighter.strained',
  'rival.mood.fighter.undercut',
  'rival.mood.fighter.recover',
  'rival.mood.fighter.closed',
  'rival.mood.master.steady',
  'rival.mood.master.ease',
  'rival.mood.master.tired',
  'rival.news.match',
  'rival.news.undercut',
  'rival.news.raise',
  'rival.news.closed',
  'rival.news.reopen',
  'rival.news.masterSlows',
];
