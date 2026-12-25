import { card, fx } from './randomCards';
import type { EventDef } from './types';

/** Random cards for big businesses, docs/events.md R26 and R27. */
export const CARDS_EMPIRE: readonly EventDef[] = [
  { ...card({ id: 'investorHalf', ref: 'R26', years: [2005, 2026], choices: [
    { id: 'sell', effects: [fx('cashCents', 1_500_000, 1), fx('cashCents', -60_000, 36)] },
    { id: 'counter', effects: [fx('cashCents', 700_000, 1), fx('cashCents', -25_000, 36)] },
    { id: 'decline', effects: [fx('reputation', 1, 3)] },
  ] }), minStage: 6 },
  { ...card({ id: 'franchiseCorners', ref: 'R27', years: [2010, 2026], choices: [
    { id: 'warn', effects: [fx('reputation', -3, 3)] },
    { id: 'retrain', effects: [fx('cashCents', -300_000, 1), fx('reputation', -1, 2)] },
    { id: 'endContract', effects: [fx('reputation', -1, 1)] },
  ] }), minStage: 6, needsFranchise: true },
  { ...card({ id: 'overseasMall', ref: 'R28', years: [2012, 2026], choices: [
    { id: 'checkFootfall', effects: [fx('cashCents', -20_000, 1)] },
    { id: 'signQuickly', effects: [fx('reputation', 1, 1)] },
    { id: 'decline', effects: [fx('demandPct', 1, 1)] },
  ] }), minStage: 6 },
];
