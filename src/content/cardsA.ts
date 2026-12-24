import { card, fx } from './randomCards';
import type { EventDef } from './types';

/** Random cards R1 to R11. Effects are design estimates. */
export const CARDS_A: readonly EventDef[] = [
  card({ id: 'blogger', ref: 'R1', years: [2006, 2026], stages: ['stall'], choices: [
    { id: 'normal', effects: [fx('fame', 1, 2)] },
    { id: 'extra', effects: [fx('cashCents', -2_000, 1), fx('fame', 2, 3)] },
    { id: 'comp', effects: [fx('cashCents', -1_000, 1), fx('fame', 1, 2), fx('reputation', -1, 1, 2)] },
  ] }),
  card({ id: 'fakeReviewers', ref: 'R2', years: [2015, 2026], stages: ['stall'], choices: [
    { id: 'refuse', effects: [fx('reputation', -1, 2)] },
    { id: 'giveIn', effects: [fx('cashCents', -15_000, 1), fx('demandPct', 3, 2)] },
    { id: 'post', effects: [fx('reputation', 1, 3), fx('demandPct', -4, 1)] },
  ] }),
  card({ id: 'viral', ref: 'R3', years: [2016, 2026], stages: ['stall'], choices: [
    { id: 'cap', effects: [fx('demandPct', 25, 2)] },
    { id: 'hireFast', effects: [fx('cashCents', -80_000, 2), fx('demandPct', 45, 2)] },
    { id: 'raisePrices', effects: [fx('demandPct', 30, 2), fx('reputation', -1, 3, 1)] },
  ] }),
  card({ id: 'closingRumour', ref: 'R4', years: [2015, 2026], stages: ['stall'], choices: [
    { id: 'correct', effects: [fx('reputation', 1, 2), fx('demandPct', 5, 1)] },
    { id: 'enjoy', effects: [fx('demandPct', 25, 1), fx('reputation', -2, 2, 1)] },
  ] }),
  card({ id: 'assistantLeaves', ref: 'R7', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'invest', effects: [fx('cashCents', -200_000, 1), fx('reputation', 1, 12, 1)] },
    { id: 'matchPay', effects: [fx('cashCents', -40_000, 12)] },
    { id: 'partWays', effects: [fx('demandPct', -8, 3)] },
  ] }),
  card({ id: 'copycat', ref: 'R8', years: [1965, 2026], stages: ['stall'], choices: [
    { id: 'improve', effects: [fx('ingredientCostPct', 6, 6), fx('reputation', 1, 3, 1)] },
    { id: 'undercut', effects: [fx('demandPct', 4, 4), fx('cashCents', -15_000, 4)] },
    { id: 'ignore', effects: [fx('demandPct', -6, 4)] },
  ] }),
  card({ id: 'oldMasterRetires', ref: 'R9', years: [1990, 2026], stages: ['stall'], choices: [
    { id: 'buyRecipe', effects: [fx('cashCents', -250_000, 1), fx('demandPct', 6, 24, 1)] },
    { id: 'apprentice', effects: [fx('demandPct', -10, 2), fx('reputation', 1, 12, 2)] },
    { id: 'decline', effects: [fx('demandPct', -2, 3)] },
  ] }),
  card({ id: 'freezerFails', ref: 'R10', years: [1975, 2026], stages: ['stall'], choices: [
    { id: 'repair', effects: [fx('cashCents', -30_000, 1), fx('ingredientCostPct', 5, 2)] },
    { id: 'replace', effects: [fx('cashCents', -90_000, 1), fx('utilityCostPct', -5, 24)] },
    { id: 'sellToday', effects: [fx('demandPct', -15, 1), fx('ingredientCostPct', 8, 1)] },
  ] }),
  card({ id: 'burstPipe', ref: 'R11', years: [1971, 2026], stages: ['stall'], choices: [
    { id: 'quickFix', effects: [fx('cashCents', -25_000, 1)] },
    { id: 'wait', effects: [fx('demandPct', -12, 1)] },
  ] }),
];
