/** Legacy score, docs/game_design.md section 17. Weights are from the design; the curves are estimates. */
export const LEGACY = {
  weights: { wealth: 40, name: 25, heritage: 20, people: 15 },
  /** Net worth in 2025 dollars (cents) to a wealth score out of 100. */
  wealthCurve: [[0, 0], [2_000_000, 30], [10_000_000, 55], [30_000_000, 75], [60_000_000, 90], [100_000_000, 100]] as readonly (readonly [number, number])[],
  /** Set-up money counted back as value for each site still trading. */
  siteValuePct: 50,
  starName: 10,
  heritage: { launched: 25, perPairing: 8, maxPairings: 4, masterRecipe: 25, story: 10, longYears: 8, longBonus: 10, handedOn: 15 },
  people: { trainedLevel: 15, loyaltyShare: 50, familyHelp: 10, perRegularGift: 5, maxGifts: 4 },
  /** Title thresholds. */
  heritageKeeper: 60,
  neighbourhoodLegend: 60,
  franchiseSites: 4,
} as const;

export type LegacyTitle = 'closedWithDignity' | 'starChaser' | 'franchiseKing' | 'passedItOn' | 'heritageKeeper' | 'neighbourhoodLegend' | 'steadyHand';

export const LEGACY_TEXT = {
  heading: 'Legacy',
  score: 'Legacy score: {score} of 1,000',
  parts: { wealth: 'Wealth', name: 'Name', heritage: 'Heritage', people: 'People' },
  part: '{label}: {n} of 100',
  titles: {
    closedWithDignity: 'Closed With Dignity',
    starChaser: 'Star Chaser',
    franchiseKing: 'Franchise King',
    passedItOn: 'Passed It On',
    heritageKeeper: 'Heritage Keeper',
    neighbourhoodLegend: 'Neighbourhood Legend',
    steadyHand: 'Steady Hand',
  } satisfies Record<LegacyTitle, string>,
  blurbs: {
    closedWithDignity: 'The shutters came down, but you paid your people and kept your name.',
    starChaser: 'The star guide knew your stall, and the queue knew it too.',
    franchiseKing: 'Your name is over the counter in places you seldom visit.',
    passedItOn: 'Someone you taught is at the wok now, and the regulars barely noticed the change.',
    heritageKeeper: 'A recipe that would have been lost is still being cooked.',
    neighbourhoodLegend: 'One stall, done well, for a neighbourhood that loves it.',
    steadyHand: 'Year after year, the wok stayed hot and the family was fed.',
  } satisfies Record<LegacyTitle, string>,
} as const;
