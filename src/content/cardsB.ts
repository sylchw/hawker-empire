import { card, fx } from './randomCards';
import type { EventDef } from './types';

/** Random cards R13 to R22. R12, the surprise inspection, arrives with hygiene in T2.6. */
export const CARDS_B: readonly EventDef[] = [
  card({ id: 'pestSighting', ref: 'R13', years: [1971, 2026], stages: ['stall'], choices: [
    { id: 'deepClean', effects: [fx('cashCents', -20_000, 1), fx('demandPct', -5, 1), fx('reputation', 1, 2, 1)] },
    { id: 'carryOn', effects: [fx('reputation', -1, 3, 1)] },
  ] }),
  card({ id: 'springClean', ref: 'R14', years: [1990, 2026], stages: ['stall'], choices: [
    { id: 'rest', effects: [fx('demandPct', -20, 1), fx('utilityCostPct', -20, 1)] },
    { id: 'train', effects: [fx('demandPct', -20, 1), fx('cashCents', -10_000, 1), fx('demandPct', 3, 6, 1)] },
    { id: 'catering', effects: [fx('demandPct', -20, 1), fx('cashCents', 60_000, 1), fx('reputation', -1, 1)] },
  ] }),
  card({ id: 'officeOrder', ref: 'R15', years: [1985, 2026], stages: ['stall'], choices: [
    { id: 'accept', effects: [fx('cashCents', 50_000, 1), fx('reputation', -1, 1)] },
    { id: 'decline', effects: [fx('reputation', 1, 1)] },
  ] }),
  card({ id: 'filmCrew', ref: 'R16', years: [1990, 2026], stages: ['stall'], choices: [
    { id: 'welcome', effects: [fx('demandPct', -10, 1), fx('fame', 2, 3, 1)] },
    { id: 'decline', effects: [fx('demandPct', 2, 1)] },
  ] }),
  card({ id: 'floods', ref: 'R18', years: [1965, 2026], stages: ['stall'], warningMonths: 1, choices: [
    { id: 'pay', effects: [fx('ingredientCostPct', 12, 2)] },
    { id: 'substitute', effects: [fx('ingredientCostPct', 3, 2), fx('reputation', -1, 2)] },
    { id: 'dropDish', effects: [fx('demandPct', -10, 2)] },
  ] }),
  card({ id: 'seventhMonth', ref: 'R20', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'bulk', effects: [fx('cashCents', 40_000, 1), fx('demandPct', -6, 1)] },
    { id: 'regulars', effects: [fx('reputation', 1, 2)] },
  ] }),
  card({ id: 'missingRegular', ref: 'R21', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'visit', effects: [fx('demandPct', -3, 1), fx('reputation', 1, 3)] },
    { id: 'wait', effects: [fx('demandPct', 1, 1)] },
  ] }),
  card({ id: 'hungryStudent', ref: 'R22', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'feed', effects: [fx('cashCents', -500, 6)] },
    { id: 'charge', effects: [fx('demandPct', 1, 1)] },
  ] }),
];
