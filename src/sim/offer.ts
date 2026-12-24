import { CENTRES } from '../content/centres';
import { DISHES } from '../content/dishes';
import { PRICE_LEVEL } from '../content/eras';
import { HALAL, OFFER, type IngredientQuality, type Offer, type Portion, type Storage } from '../content/offer';
import type { Crowd } from '../content/offer';
import { clamp, divRound, lookup, mulPct } from './intmath';
import { valuePctFor } from './demand';

export function crowdOf(centreId: string): Crowd {
  const centre = CENTRES.find((c) => c.id === centreId);
  if (!centre) throw new Error(`unknown centre ${centreId}`);
  return centre.crowd;
}

export const portionCostPct = (portion: Portion): number => OFFER.portionCostPct[portion];
export const qualityCostPct = (quality: IngredientQuality): number => OFFER.qualityCostPct[quality];
export const storageCostPct = (storage: Storage = 'fresh'): number => OFFER.storageCostPct[storage];
export const offerCostPct = (offer: Offer): number => mulPct(mulPct(portionCostPct(offer.portion), qualityCostPct(offer.quality)), storageCostPct(offer.storage));
export const storageAppealPct = (crowd: Crowd, storage: Storage = 'fresh'): number => OFFER.storageAppealPct[crowd][storage];

export const portionValuePct = (crowd: Crowd, portion: Portion): number => OFFER.portionValuePct[crowd][portion];
export const ingredientQualityPct = (crowd: Crowd, quality: IngredientQuality): number => OFFER.qualityAppealPct[crowd][quality];

/** Value for money for the price, stretched or softened by how price-sensitive the crowd is. */
export function crowdValuePct(crowd: Crowd, priceCents: number, goingRateCents: number): number {
  const base = valuePctFor(priceCents, goingRateCents);
  return Math.max(OFFER.minValuePct, 100 + divRound((base - 100) * OFFER.priceSensitivityPct[crowd], 100));
}

export const clampPrice = (priceCents: number): number => clamp(priceCents, 1, 100_000);

/** Monthly share of the halal certificate at this year's price level. */
export const halalMonthlyCents = (year: number): number => divRound(divRound(HALAL.yearlyCents * lookup(PRICE_LEVEL, year), 100), 12);

export function canBeHalal(dishId: string): boolean {
  return DISHES.find((d) => d.id === dishId)?.canBeHalal ?? false;
}
