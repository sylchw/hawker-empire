import type { Choice, Effect, EffectTarget, EventDef } from './types';

const BEFORE_2015 = ['1965', '1997'] as const;
/** Long enough to last to the end of a run. */
const REST = 240;

const fx = (target: EffectTarget, amount: number, months: number, startOffset = 0): Effect => ({ target, amount, startOffset, months });

interface ChoiceSpec {
  readonly id: string;
  readonly effects: readonly Effect[];
  readonly priceDeltaCents?: number;
}

interface Spec {
  readonly id: string;
  readonly ref: string;
  readonly date: readonly [number, number];
  readonly warningMonths: number;
  readonly status: 'sourced' | 'check';
  readonly source?: string;
  readonly dishes?: readonly string[];
  readonly minReputation?: number;
  readonly stallOnly?: true;
  readonly choices: readonly ChoiceSpec[];
}

function scheduled(s: Spec): EventDef {
  const k = `event.${s.id}`;
  const choices: Choice[] = s.choices.map((c) => ({
    id: c.id,
    text: `${k}.${c.id}`,
    result: `${k}.${c.id}.result`,
    effects: c.effects,
    ...(c.priceDeltaCents ? { priceDeltaCents: c.priceDeltaCents } : {}),
  }));
  return {
    id: s.id,
    ref: s.ref,
    kind: 'scheduled',
    title: `${k}.title`,
    date: { year: s.date[0], month: s.date[1] },
    situations: BEFORE_2015,
    warning: `${k}.warning`,
    warningMonths: s.warningMonths,
    texts: [`${k}.text`],
    status: s.status,
    ...(s.source ? { source: s.source } : {}),
    ...(s.status === 'sourced' ? { historyNote: `${k}.note` } : {}),
    ...(s.dishes ? { dishes: s.dishes } : {}),
    ...(s.minReputation !== undefined ? { minReputation: s.minReputation } : {}),
    ...(s.stallOnly ? { stages: ['stall'] as const } : {}),
    choices,
  };
}

/** Scheduled events 19 to 36 from docs/events.md. Effects are design estimates. */
export const EVENTS_1997: readonly EventDef[] = [
  scheduled({ id: 'haze1997', ref: '19', date: [1997, 9], warningMonths: 1, status: 'sourced', source: 'F', choices: [
    { id: 'masks', effects: [fx('cashCents', -5_000, 1), fx('demandPct', -15, 2), fx('reputation', 1, 1)] },
    { id: 'carryOn', effects: [fx('demandPct', -20, 2)] },
  ] }),
  scheduled({ id: 'crisis1997', ref: '20', date: [1997, 11], warningMonths: 3, status: 'check', choices: [
    { id: 'holdPrice', effects: [fx('demandPct', -12, 18), fx('reputation', 1, 3)] },
    { id: 'raise', priceDeltaCents: 20, effects: [fx('demandPct', -18, 18)] },
  ] }),
  scheduled({ id: 'grades1998', ref: '21', date: [1998, 4], warningMonths: 2, status: 'sourced', source: 'B', choices: [
    { id: 'deepClean', effects: [fx('cashCents', -20_000, 1), fx('reputation', 1, 6)] },
    { id: 'carryOn', effects: [fx('reputation', -1, 2, 1)] },
  ] }),
  scheduled({ id: 'nipah1999', ref: '22', date: [1999, 3], warningMonths: 1, status: 'sourced', source: 'G', dishes: ['hokkienMee', 'bakChorMee', 'wantonMee'], choices: [
    { id: 'payMore', effects: [fx('ingredientCostPct', 60, 4)] },
    { id: 'otherPork', effects: [fx('cashCents', -10_000, 1), fx('ingredientCostPct', 20, 4), fx('reputation', -1, 2)] },
    { id: 'shortMenu', effects: [fx('demandPct', -30, 4)] },
  ] }),
  scheduled({ id: 'upgrading2001', ref: '23', date: [2001, 2], warningMonths: 3, status: 'sourced', source: 'H', choices: [
    { id: 'welcome', effects: [fx('demandPct', 8, 36, 6)] },
    { id: 'object', effects: [fx('reputation', 1, 2), fx('demandPct', 4, 36, 6)] },
  ] }),
  // Your centre's turn in the upgrading programme: six months shut, then a brighter centre with higher rent.
  scheduled({ id: 'upgradeClosure2002', ref: '23b', date: [2002, 3], warningMonths: 3, status: 'sourced', source: 'H', stallOnly: true, choices: [
    { id: 'temporary', effects: [fx('cashCents', -30_000, 1), fx('demandPct', -40, 6), fx('demandPct', 10, REST, 6), fx('rentCents', 15_000, REST, 6)] },
    { id: 'rest', effects: [fx('demandPct', -100, 6), fx('rentCents', -1_000_000, 6), fx('utilityCostPct', -90, 6), fx('demandPct', 10, REST, 6), fx('rentCents', 15_000, REST, 6)] },
  ] }),
  scheduled({ id: 'gst2003', ref: '24', date: [2003, 1], warningMonths: 3, status: 'sourced', source: 'E', choices: [
    { id: 'absorb', effects: [fx('ingredientCostPct', 1, REST)] },
    { id: 'passOn', priceDeltaCents: 10, effects: [fx('ingredientCostPct', 1, REST), fx('demandPct', -2, 2)] },
  ] }),
  scheduled({ id: 'sars2003', ref: '25', date: [2003, 4], warningMonths: 1, status: 'sourced', source: 'I', choices: [
    { id: 'tempChecks', effects: [fx('cashCents', -8_000, 1), fx('demandPct', -30, 2), fx('reputation', 1, 3)] },
    { id: 'carryOn', effects: [fx('demandPct', -35, 2)] },
  ] }),
  scheduled({ id: 'gst2004', ref: '26', date: [2004, 1], warningMonths: 3, status: 'sourced', source: 'E', choices: [
    { id: 'absorb', effects: [fx('ingredientCostPct', 1, REST)] },
    { id: 'passOn', priceDeltaCents: 10, effects: [fx('ingredientCostPct', 1, REST), fx('demandPct', -2, 2)] },
  ] }),
  scheduled({ id: 'birdFlu2004', ref: '27', date: [2004, 8], warningMonths: 1, status: 'sourced', source: 'K', dishes: ['chickenRice', 'nasiLemak', 'satay'], choices: [
    { id: 'frozen', effects: [fx('ingredientCostPct', 5, 2), fx('reputation', -1, 2)] },
    { id: 'shortMenu', effects: [fx('demandPct', -25, 2)] },
    { id: 'close', effects: [fx('demandPct', -90, 1), fx('utilityCostPct', -50, 1)] },
  ] }),
  scheduled({ id: 'smokingBan2006', ref: '28', date: [2006, 7], warningMonths: 2, status: 'sourced', source: 'L', choices: [
    { id: 'families', effects: [fx('cashCents', -10_000, 1), fx('demandPct', 4, 24, 1)] },
    { id: 'carryOn', effects: [fx('demandPct', 2, 24, 1)] },
  ] }),
  scheduled({ id: 'foodBlog2006', ref: '29', date: [2006, 8], warningMonths: 1, status: 'sourced', source: 'M', choices: [
    { id: 'invite', effects: [fx('cashCents', -5_000, 1), fx('fame', 10, 1), fx('demandPct', 5, 6)] },
    { id: 'ignore', effects: [fx('fame', 3, 1)] },
  ] }),
  scheduled({ id: 'gst2007', ref: '30', date: [2007, 7], warningMonths: 3, status: 'sourced', source: 'E', choices: [
    { id: 'absorb', effects: [fx('ingredientCostPct', 2, REST)] },
    { id: 'passOn', priceDeltaCents: 10, effects: [fx('ingredientCostPct', 2, REST), fx('demandPct', -2, 2)] },
  ] }),
  scheduled({ id: 'rice2008', ref: '31', date: [2008, 2], warningMonths: 2, status: 'sourced', source: 'N', dishes: ['chickenRice', 'nasiLemak', 'nasiBiryani'], choices: [
    { id: 'payMore', effects: [fx('ingredientCostPct', 30, 6)] },
    { id: 'raise', priceDeltaCents: 20, effects: [fx('ingredientCostPct', 30, 6), fx('demandPct', -5, 6)] },
  ] }),
  scheduled({ id: 'recession2008', ref: '32', date: [2008, 11], warningMonths: 2, status: 'sourced', source: 'O', choices: [
    { id: 'holdPrice', effects: [fx('demandPct', -15, 12), fx('reputation', 1, 3)] },
    { id: 'raise', priceDeltaCents: 20, effects: [fx('demandPct', -20, 12), fx('reputation', -1, 3)] },
  ] }),
  scheduled({ id: 'poisoning2009', ref: '33', date: [2009, 4], warningMonths: 1, status: 'sourced', source: 'P', choices: [
    { id: 'strictChecks', effects: [fx('cashCents', -15_000, 1), fx('demandPct', -6, 3), fx('reputation', 1, 3)] },
    { id: 'carryOn', effects: [fx('demandPct', -10, 3)] },
  ] }),
  scheduled({ id: 'newCentres2011', ref: '34', date: [2011, 6], warningMonths: 3, status: 'check', choices: [
    { id: 'watch', effects: [fx('reputation', 1, 1)] },
    { id: 'carryOn', effects: [fx('demandPct', 1, 6)] },
  ] }),
  scheduled({ id: 'haze2013', ref: '35', date: [2013, 6], warningMonths: 1, status: 'sourced', source: 'F', choices: [
    { id: 'masks', effects: [fx('cashCents', -5_000, 1), fx('demandPct', -15, 1), fx('reputation', 1, 1)] },
    { id: 'carryOn', effects: [fx('demandPct', -20, 1)] },
  ] }),
  scheduled({ id: 'cookOff2013', ref: '36', date: [2013, 7], warningMonths: 1, status: 'sourced', source: 'Q', minReputation: 65, choices: [
    { id: 'enter', effects: [fx('cashCents', -10_000, 1), fx('fame', 15, 1), fx('reputation', 2, 1), fx('demandPct', 8, 6)] },
    { id: 'decline', effects: [fx('fame', 2, 1)] },
  ] }),
];
