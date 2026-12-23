import type { Centre, Rival } from './types';

export const CENTRES: readonly Centre[] = [
  { id: 'cbdFoodCentre', name: 'centre.cbdFoodCentre', crowd: 'office', footfall: 15_000, assessedRentCents: 220_000, lastWinningBidCents: 260_000, fromYear: 1980 },
  { id: 'estateMarket', name: 'centre.estateMarket', crowd: 'estate', footfall: 12_000, assessedRentCents: 145_000, lastWinningBidCents: 150_000, fromYear: 1975 },
  { id: 'quietNewTown', name: 'centre.quietNewTown', crowd: 'estate', footfall: 8_000, assessedRentCents: 60_000, lastWinningBidCents: 50_000, fromYear: 1985 },
];

export const RIVALS: readonly Rival[] = [
  { id: 'priceFighter', name: 'rival.priceFighter', type: 'priceFighter', appeal: 80, pricePct: 85, fromYear: 1965 },
  { id: 'oldMaster', name: 'rival.oldMaster', type: 'oldMaster', appeal: 60, pricePct: 110, fromYear: 1965 },
];
