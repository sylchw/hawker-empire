import type { Supplier } from './types';

export const SUPPLIERS: readonly Supplier[] = [
  { id: 'wetMarket', name: 'supplier.wetMarket', kind: 'wetMarket', pricePct: 115, qualityPct: 115, reliabilityPct: 80, crisisReliabilityPct: 60 },
  { id: 'wholesaler', name: 'supplier.wholesaler', kind: 'wholesaler', pricePct: 100, qualityPct: 100, reliabilityPct: 95, crisisReliabilityPct: 75 },
  { id: 'importer', name: 'supplier.importer', kind: 'importer', pricePct: 85, qualityPct: 90, reliabilityPct: 90, crisisReliabilityPct: 35 },
];

/** Supply rules. Design estimates. */
export const SUPPLY = {
  startMain: 'wholesaler',
  /** Monthly cost of keeping a second supplier on standby. */
  backupCents: 4_000,
  /** Share of a month's ingredients missing when a delivery falls short. */
  shortPct: 20,
  /** A backup fills the gap at its own price plus this premium. */
  backupPremiumPct: 15,
  /** Relationship with the main supplier grows each month, others fade. */
  relationshipGain: 2,
  relationshipFade: 1,
  /** The wet market uncle gets more reliable with friendship: reliability points per 10 relationship. */
  friendshipPer10: 2,
  /** Loyal buyers, at this relationship or more, are served first in a shortage. */
  loyalAt: 60,
  loyalBonus: 20,
  /** Events that squeeze supply while their effects run. */
  shortageEvents: ['chickenBan2022', 'seafoodCut2021', 'floods', 'oilSpike', 'covid2020'],
} as const;
