import { card, fx } from './randomCards';
import type { EventDef } from './types';

/** Random cards R29 to R40 that can happen from 2015. R23 to R28 need later stages and arrive with them. */
export const CARDS_C: readonly EventDef[] = [
  card({ id: 'childDeclines', ref: 'R29', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'persuade', effects: [fx('reputation', -1, 2)] },
    { id: 'accept', effects: [fx('reputation', 1, 2)] },
    { id: 'apprentice', effects: [fx('cashCents', -20_000, 6), fx('demandPct', 3, 12, 6)] },
  ] }),
  card({ id: 'association', ref: 'R30', years: [1971, 2026], stages: ['stall'], choices: [
    { id: 'join', effects: [fx('cashCents', -3_000, 12), fx('ingredientCostPct', -2, 12)] },
    { id: 'lead', effects: [fx('demandPct', -4, 3), fx('reputation', 1, 12)] },
    { id: 'stayOut', effects: [fx('demandPct', 1, 3)] },
  ] }),
  card({ id: 'tourBus', ref: 'R31', years: [1975, 2026], stages: ['stall'], choices: [
    { id: 'setMenu', effects: [fx('cashCents', 25_000, 1), fx('demandPct', -3, 1)] },
    { id: 'normal', effects: [fx('demandPct', 6, 1)] },
    { id: 'touristPrice', effects: [fx('cashCents', 40_000, 1), fx('reputation', -1, 2)] },
  ] }),
  card({ id: 'gasLate', ref: 'R32', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'borrow', effects: [fx('reputation', -1, 1), fx('cashCents', -2_000, 1)] },
    { id: 'premium', effects: [fx('cashCents', -12_000, 1)] },
    { id: 'cookLess', effects: [fx('demandPct', -10, 1)] },
  ] }),
  card({ id: 'heavyRain', ref: 'R33', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'shelter', effects: [fx('demandPct', -6, 1), fx('reputation', 1, 2)] },
    { id: 'hotSoup', effects: [fx('ingredientCostPct', 4, 1), fx('demandPct', 2, 1)] },
    { id: 'packUp', effects: [fx('demandPct', -12, 1), fx('utilityCostPct', -10, 1)] },
  ] }),
  card({ id: 'stallCat', ref: 'R37', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'feed', effects: [fx('cashCents', -500, 12), fx('demandPct', 1, 12)] },
    { id: 'name', effects: [fx('cashCents', -500, 12), fx('reputation', 1, 6)] },
    { id: 'shoo', effects: [fx('demandPct', 1, 1)] },
  ] }),
  card({ id: 'weddingCook', ref: 'R40', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'takeJob', effects: [fx('cashCents', 80_000, 1), fx('demandPct', -12, 1)] },
    { id: 'regulars', effects: [fx('reputation', 1, 2)] },
  ] }),
];
