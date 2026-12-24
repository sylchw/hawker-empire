import { card, fx } from './randomCards';
import type { EventDef } from './types';

/** Random cards R41 to R48. */
export const CARDS_D: readonly EventDef[] = [
  card({ id: 'soldiers', ref: 'R41', years: [1968, 2026], stages: ['stall'], choices: [
    { id: 'cookAll', effects: [fx('cashCents', 30_000, 1), fx('reputation', -1, 1)] },
    { id: 'limit', effects: [fx('cashCents', 10_000, 1)] },
  ] }),
  card({ id: 'luckyCustomer', ref: 'R42', years: [1971, 2026], stages: ['stall'], choices: [
    { id: 'serveAll', effects: [fx('cashCents', 35_000, 1), fx('reputation', -1, 1)] },
    { id: 'callHelp', effects: [fx('cashCents', 20_000, 1), fx('reputation', 1, 1)] },
  ] }),
  card({ id: 'lostBag', ref: 'R43', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'runAfter', effects: [fx('demandPct', -2, 1), fx('reputation', 1, 2)] },
    { id: 'keepSafe', effects: [fx('reputation', 1, 1)] },
    { id: 'handIn', effects: [fx('demandPct', -1, 1), fx('reputation', 1, 1)] },
  ] }),
  card({ id: 'grandmaChilli', ref: 'R44', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'change', effects: [fx('ingredientCostPct', 2, 12), fx('reputation', 1, 6, 1)] },
    { id: 'defend', effects: [fx('demandPct', 2, 6)] },
  ] }),
  card({ id: 'footballNights', ref: 'R45', years: [1974, 2026], stages: ['stall'], choices: [
    { id: 'openLate', effects: [fx('demandPct', 10, 1), fx('utilityCostPct', 8, 1), fx('reputation', -1, 1, 1)] },
    { id: 'sleep', effects: [fx('reputation', 1, 1)] },
  ] }),
  card({ id: 'examSeason', ref: 'R46', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'studentPrice', effects: [fx('demandPct', 8, 1), fx('cashCents', -10_000, 1), fx('reputation', 1, 3)] },
    { id: 'normalPrice', effects: [fx('demandPct', 3, 1)] },
  ] }),
  card({ id: 'proposal', ref: 'R47', years: [1971, 2026], stages: ['stall'], choices: [
    { id: 'help', effects: [fx('cashCents', -3_000, 1), fx('reputation', 1, 3), fx('fame', 1, 1)] },
    { id: 'stayOut', effects: [fx('demandPct', 1, 1)] },
  ] }),
  card({ id: 'photographer', ref: 'R48', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'pose', effects: [fx('demandPct', -3, 1), fx('reputation', 1, 2)] },
    { id: 'keepCooking', effects: [fx('demandPct', 1, 1)] },
    { id: 'refuse', effects: [fx('demandPct', 2, 1), fx('reputation', -1, 1)] },
  ] }),
];
