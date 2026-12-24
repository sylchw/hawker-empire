import { OFFER, OFFER_TEXT, type Crowd, type IngredientQuality, type Portion, type Storage } from '../content/offer';
import { ingredientPerPlateCents, ingredientQualityPct, portionCostPct, portionValuePct, qualityCostPct, storageAppealPct, storageCostPct, yearOf } from '../sim';

const verdict = (appealPct: number) => OFFER.reactions.find((r) => appealPct >= r.min)!.word;

function costWords(year: number, pct: number): string {
  const delta = ingredientPerPlateCents(year, pct) - ingredientPerPlateCents(year, 100);
  return delta === 0 ? OFFER_TEXT.same : `${delta > 0 ? '+' : '-'}${Math.abs(delta)}c a plate`;
}

const line = (label: string, cost: string, crowd: Crowd, appealPct: number) => `${label}: ${cost}, ${OFFER_TEXT.crowd[crowd]} customers ${verdict(appealPct)}`;

export const portionLine = (month: number, crowd: Crowd, portion: Portion): string =>
  line(OFFER_TEXT.portion[portion], costWords(yearOf(month), portionCostPct(portion)), crowd, portionValuePct(crowd, portion));

export const qualityLine = (month: number, crowd: Crowd, quality: IngredientQuality): string =>
  line(OFFER_TEXT.quality[quality], costWords(yearOf(month), qualityCostPct(quality)), crowd, ingredientQualityPct(crowd, quality));

export const storageLine = (month: number, crowd: Crowd, storage: Storage): string =>
  line(OFFER_TEXT.storage[storage], costWords(yearOf(month), storageCostPct(storage)), crowd, storageAppealPct(crowd, storage));

export const dollarsOf = (cents: number): string => `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
