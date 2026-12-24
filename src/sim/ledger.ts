import { CENTRES } from '../content/centres';
import { COSTS, RENT_BASE_YEAR, RENT_CURVE } from '../content/costs';
import { PRICE_LEVEL } from '../content/eras';
import { divRound, lookup } from './intmath';

export interface LedgerInput {
  readonly year: number;
  readonly plates: number;
  readonly priceCents: number;
  readonly rentCents: number;
  readonly staffWagesCents: number;
  /** Event and supplier adjustments, 100 = normal. */
  readonly ingredientCostPct: number;
  readonly utilityCostPct: number;
  /** Portion and ingredient quality, 100 = normal portion, standard ingredients. */
  readonly offerCostPct?: number;
  /** Extra cleaning and standby supplier spend, or savings from cutting back. */
  readonly cleaningCents?: number;
}

export interface Ledger {
  readonly plates: number;
  readonly priceCents: number;
  readonly ingredientPerPlateCents: number;
  readonly offerCostPct: number;
  readonly utilityPerPlateCents: number;
  readonly revenueCents: number;
  readonly ingredientsCents: number;
  readonly staffCents: number;
  readonly utilitiesCents: number;
  readonly rentCents: number;
  readonly serviceCents: number;
  readonly otherCents: number;
  readonly profitCents: number;
  readonly familyCents: number;
  readonly leftCents: number;
}

export type ReasonKey =
  | 'customers'
  | 'rivals'
  | 'price'
  | 'ingredients'
  | 'offer'
  | 'staff'
  | 'utilities'
  | 'rent'
  | 'service'
  | 'other'
  | 'everythingElse';

export interface Reason {
  readonly key: ReasonKey;
  readonly amountCents: number;
}

const level = (year: number) => lookup(PRICE_LEVEL, year);
const atLevel = (cents: number, year: number) => divRound(cents * level(year), 100);

export const ingredientPerPlateCents = (year: number, costPct: number): number => divRound(atLevel(COSTS.ingredientPerPlateCents, year) * costPct, 100);

export function rentFor(centreId: string, year: number): number {
  const centre = CENTRES.find((c) => c.id === centreId);
  if (!centre) throw new Error(`unknown centre ${centreId}`);
  return divRound(centre.assessedRentCents * lookup(RENT_CURVE, year), lookup(RENT_CURVE, RENT_BASE_YEAR));
}

export function staffWageFor(year: number): number {
  return atLevel(COSTS.assistantWageCents, year);
}

export function computeLedger(i: LedgerInput): Ledger {
  const offerCostPct = i.offerCostPct ?? 100;
  const ingredientPerPlate = ingredientPerPlateCents(i.year, divRound(i.ingredientCostPct * offerCostPct, 100));
  const utilityPerPlateCents = divRound(atLevel(COSTS.utilityPerPlateCents, i.year) * i.utilityCostPct, 100);
  const revenueCents = i.plates * i.priceCents;
  const ingredientsCents = i.plates * ingredientPerPlate;
  const utilitiesCents = divRound(atLevel(COSTS.utilityFixedCents, i.year) * i.utilityCostPct, 100) + i.plates * utilityPerPlateCents;
  const serviceCents = Math.max(0, atLevel(COSTS.serviceCents, i.year) + (i.cleaningCents ?? 0));
  const otherCents = atLevel(COSTS.otherCents, i.year);
  const profitCents = revenueCents - ingredientsCents - i.staffWagesCents - utilitiesCents - i.rentCents - serviceCents - otherCents;
  const familyCents = atLevel(COSTS.familyLivingCents, i.year);
  return {
    plates: i.plates,
    priceCents: i.priceCents,
    ingredientPerPlateCents: ingredientPerPlate,
    offerCostPct,
    utilityPerPlateCents,
    revenueCents,
    ingredientsCents,
    staffCents: i.staffWagesCents,
    utilitiesCents,
    rentCents: i.rentCents,
    serviceCents,
    otherCents,
    profitCents,
    familyCents,
    leftCents: profitCents - familyCents,
  };
}

/**
 * Splits the profit change into causes that add up exactly.
 * `rivalPlates` is the part of the plate change caused by rivals' appeal changing.
 * Volume is valued at last month's margin per plate; rate changes at this month's volume.
 */
export function profitReasons(prev: Ledger, next: Ledger, rivalPlates = 0): Reason[] {
  const dPlates = next.plates - prev.plates - rivalPlates;
  const oldMargin = prev.priceCents - prev.ingredientPerPlateCents - prev.utilityPerPlateCents;
  const fixedUtilityChange = next.utilitiesCents - next.plates * next.utilityPerPlateCents - (prev.utilitiesCents - prev.plates * prev.utilityPerPlateCents);
  const prevOffer = prev.offerCostPct ?? 100;
  const atPrevOffer = next.plates * divRound(next.ingredientPerPlateCents * prevOffer, next.offerCostPct);
  const all: Reason[] = [
    { key: 'customers', amountCents: dPlates * oldMargin },
    { key: 'rivals', amountCents: rivalPlates * oldMargin },
    { key: 'price', amountCents: next.plates * (next.priceCents - prev.priceCents) },
    { key: 'ingredients', amountCents: -(atPrevOffer - next.plates * prev.ingredientPerPlateCents) },
    { key: 'offer', amountCents: -(next.plates * next.ingredientPerPlateCents - atPrevOffer) },
    { key: 'utilities', amountCents: -(next.plates * (next.utilityPerPlateCents - prev.utilityPerPlateCents) + fixedUtilityChange) },
    { key: 'staff', amountCents: -(next.staffCents - prev.staffCents) },
    { key: 'rent', amountCents: -(next.rentCents - prev.rentCents) },
    { key: 'service', amountCents: -(next.serviceCents - prev.serviceCents) },
    { key: 'other', amountCents: -(next.otherCents - prev.otherCents) },
  ];
  return all.filter((r) => r.amountCents !== 0);
}

/** The three largest causes, plus one line for the rest so the total matches. */
export function topReasons(prev: Ledger, next: Ledger, count = 3, rivalPlates = 0): Reason[] {
  const order = ['customers', 'rivals', 'price', 'ingredients', 'offer', 'utilities', 'staff', 'rent', 'service', 'other'];
  const sorted = profitReasons(prev, next, rivalPlates).sort((a, b) => {
    const d = Math.abs(b.amountCents) - Math.abs(a.amountCents);
    return d !== 0 ? d : order.indexOf(a.key) - order.indexOf(b.key);
  });
  const top = sorted.slice(0, count);
  const rest = sorted.slice(count).reduce((sum, r) => sum + r.amountCents, 0);
  return rest !== 0 ? [...top, { key: 'everythingElse', amountCents: rest }] : top;
}
