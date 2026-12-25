/** Overseas cities, docs/game_design.md section 15. Order and lessons follow the design; numbers are estimates. */
export interface City {
  readonly id: string;
  readonly name: string;
  /** The site's centre id, in CENTRES. */
  readonly centre: string;
  readonly fromYear: number;
  readonly setupCents: number;
  /** Local menu price against home, and local supplier cost against home. */
  readonly pricePct: number;
  readonly supplierPct: number;
  /** Quality that survives the distance from the central kitchen. */
  readonly distancePct: number;
  /** How far the local currency swings against the dollar, in percent either way. */
  readonly swingPct: number;
  /** How the city takes each dish, 100 = as at home; dishes not listed are 95. */
  readonly tastes: Readonly<Record<string, number>>;
  /** The long shot. */
  readonly longShot?: true;
}

export const CITIES: readonly City[] = [
  { id: 'johorBahru', name: 'Johor Bahru', centre: 'jbSite', fromYear: 2005, setupCents: 5_000_000, pricePct: 80, supplierPct: 85, distancePct: 97, swingPct: 8, tastes: { laksa: 110, nasiLemak: 110, satay: 110, charKwayTeow: 105, chickenRice: 100, meeRebus: 108, rotiPrata: 105 } },
  { id: 'kualaLumpur', name: 'Kuala Lumpur', centre: 'klSite', fromYear: 2005, setupCents: 6_000_000, pricePct: 85, supplierPct: 85, distancePct: 94, swingPct: 8, tastes: { nasiLemak: 112, nasiBiryani: 108, rotiPrata: 108, chickenRice: 102, hokkienMee: 100, wantonMee: 104 } },
  { id: 'perth', name: 'Perth', centre: 'perthSite', fromYear: 2008, setupCents: 9_000_000, pricePct: 160, supplierPct: 120, distancePct: 90, swingPct: 10, tastes: { chickenRice: 108, satay: 110, laksa: 106, nasiLemak: 100, kopiToast: 88 } },
  { id: 'melbourne', name: 'Melbourne', centre: 'melbourneSite', fromYear: 2008, setupCents: 11_000_000, pricePct: 170, supplierPct: 120, distancePct: 90, swingPct: 10, tastes: { laksa: 112, chickenRice: 106, rotiPrata: 105, charKwayTeow: 102 } },
  { id: 'newYork', name: 'New York', centre: 'newYorkSite', fromYear: 2012, setupCents: 20_000_000, pricePct: 230, supplierPct: 140, distancePct: 82, swingPct: 6, tastes: { chickenRice: 105, laksa: 100 }, longShot: true },
];

export const OVERSEAS = {
  minReputation: 75,
  /** A new city does not know you: its own reputation starts here and grows toward your brand name. */
  startReputation: 35,
  reputationStep: 2,
  /** Shipping only part of the spice mix lets the taste drift abroad. */
  partialMixPct: 92,
  /** The R28 trap: a quiet suburban mall that fails even with a good brand. */
  trap: { centre: 'suburbMall', city: 'melbourne', setupCents: 6_000_000 },
} as const;
