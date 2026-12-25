import type { Centre, Rival } from './types';

export const CENTRES: readonly Centre[] = [
  { id: 'cbdFoodCentre', name: 'centre.cbdFoodCentre', crowd: 'office', footfall: 15_000, assessedRentCents: 220_000, lastWinningBidCents: 260_000, fromYear: 1980 },
  { id: 'estateMarket', name: 'centre.estateMarket', crowd: 'estate', footfall: 12_000, assessedRentCents: 145_000, lastWinningBidCents: 150_000, fromYear: 1975 },
  { id: 'quietNewTown', name: 'centre.quietNewTown', crowd: 'mixed', footfall: 8_000, assessedRentCents: 60_000, lastWinningBidCents: 50_000, fromYear: 1985 },
  { id: 'estateCoffeeShop', name: 'centre.estateCoffeeShop', crowd: 'estate', footfall: 12_000, assessedRentCents: 160_000, lastWinningBidCents: 160_000, fromYear: 1970, kind: 'coffeeShop' },
  { id: 'heartlandMall', name: 'centre.heartlandMall', crowd: 'estate', footfall: 16_000, assessedRentCents: 450_000, lastWinningBidCents: 450_000, fromYear: 1990, kind: 'outlet' },
  { id: 'cityMall', name: 'centre.cityMall', crowd: 'office', footfall: 20_000, assessedRentCents: 650_000, lastWinningBidCents: 650_000, fromYear: 1990, kind: 'outlet' },
  { id: 'airportOutlet', name: 'centre.airportOutlet', crowd: 'tourist', footfall: 18_000, assessedRentCents: 700_000, lastWinningBidCents: 700_000, fromYear: 1990, kind: 'outlet' },
  { id: 'jbSite', name: 'centre.jbSite', crowd: 'mixed', footfall: 14_000, assessedRentCents: 250_000, lastWinningBidCents: 250_000, fromYear: 2005, kind: 'overseas' },
  { id: 'klSite', name: 'centre.klSite', crowd: 'office', footfall: 16_000, assessedRentCents: 280_000, lastWinningBidCents: 280_000, fromYear: 2005, kind: 'overseas' },
  { id: 'perthSite', name: 'centre.perthSite', crowd: 'mixed', footfall: 11_000, assessedRentCents: 800_000, lastWinningBidCents: 800_000, fromYear: 2008, kind: 'overseas' },
  { id: 'melbourneSite', name: 'centre.melbourneSite', crowd: 'office', footfall: 15_000, assessedRentCents: 1_000_000, lastWinningBidCents: 1_000_000, fromYear: 2008, kind: 'overseas' },
  { id: 'newYorkSite', name: 'centre.newYorkSite', crowd: 'tourist', footfall: 24_000, assessedRentCents: 2_400_000, lastWinningBidCents: 2_400_000, fromYear: 2012, kind: 'overseas' },
  { id: 'suburbMall', name: 'centre.suburbMall', crowd: 'estate', footfall: 3_000, assessedRentCents: 600_000, lastWinningBidCents: 600_000, fromYear: 2008, kind: 'overseas' },
  { id: 'mallFoodCourt', name: 'centre.mallFoodCourt', crowd: 'office', footfall: 17_000, assessedRentCents: 220_000, lastWinningBidCents: 220_000, fromYear: 1985, kind: 'foodCourt', commissionPct: 25 },
];

/** Hawker centres only: the places that hold tenders. */
export const HAWKER_CENTRES: readonly Centre[] = CENTRES.filter((c) => !c.kind);

export const RIVALS: readonly Rival[] = [
  { id: 'priceFighter', name: 'rival.priceFighter', type: 'priceFighter', appeal: 80, pricePct: 85, fromYear: 1965 },
  { id: 'oldMaster', name: 'rival.oldMaster', type: 'oldMaster', appeal: 60, pricePct: 110, fromYear: 1965 },
  { id: 'formerAssistant', name: 'rival.formerAssistant', type: 'priceFighter', appeal: 70, pricePct: 95, fromYear: 1965, later: true },
];
