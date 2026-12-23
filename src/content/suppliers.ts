import type { Supplier } from './types';

export const SUPPLIERS: readonly Supplier[] = [
  { id: 'wetMarket', name: 'supplier.wetMarket', kind: 'wetMarket', pricePct: 115, qualityPct: 115, reliabilityPct: 80, crisisReliabilityPct: 60 },
  { id: 'wholesaler', name: 'supplier.wholesaler', kind: 'wholesaler', pricePct: 100, qualityPct: 100, reliabilityPct: 95, crisisReliabilityPct: 75 },
  { id: 'importer', name: 'supplier.importer', kind: 'importer', pricePct: 85, qualityPct: 90, reliabilityPct: 90, crisisReliabilityPct: 35 },
];
