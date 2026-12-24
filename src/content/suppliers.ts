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

/** Negotiation rules: a deterministic score decides accept, counter or walk away. Design estimates. */
export const NEGOTIATION = {
  lengths: [6, 12, 24] as const,
  lengthScore: { 6: 0, 12: 5, 24: 10 } as Readonly<Record<number, number>>,
  volumes: ['small', 'large'] as const,
  volumeScore: { small: 0, large: 15 },
  asks: ['price', 'quality', 'priority'] as const,
  /** What each ask costs the supplier, in score; priority costs more during a shortage. */
  askCost: { price: 20, quality: 15, priority: 10 },
  priorityShortageCost: 25,
  shortagePenalty: 25,
  /** Goodwill any supplier starts a talk with. */
  baseScore: 40,
  acceptAt: 40,
  counterAt: 20,
  walkRelationship: -5,
  /** What a deal gives: price cut, quality lift, and extra reliability in a shortage. Counters give half. */
  priceCutPct: 8,
  qualityLiftPct: 6,
  priorityBonus: 20,
  /** Leaving a contract early. */
  breakCents: 50_000,
  breakRelationship: -30,
} as const;
