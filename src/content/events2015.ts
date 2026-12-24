import type { Choice, Effect, EffectTarget, EventDef } from './types';

const ALL = ['1965', '1997', '2015'] as const;
/** Long enough to last to the end of a run. */
const REST = 60;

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
    situations: ALL,
    warning: `${k}.warning`,
    warningMonths: s.warningMonths,
    texts: [`${k}.text`],
    status: s.status,
    ...(s.source ? { source: s.source } : {}),
    ...(s.status === 'sourced' ? { historyNote: `${k}.note` } : {}),
    ...(s.dishes ? { dishes: s.dishes } : {}),
    choices,
  };
}

/** Scheduled events 39 to 59 from docs/events.md. Effects are design estimates. */
export const EVENTS_2015: readonly EventDef[] = [
  scheduled({ id: 'trayCharge2018', ref: '39', date: [2018, 8], warningMonths: 1, status: 'sourced', source: 'S', choices: [
    { id: 'petition', effects: [fx('reputation', 1, 3), fx('demandPct', -3, 1)] },
    { id: 'quiet', effects: [fx('utilityCostPct', 4, 6)] },
  ] }),
  scheduled({ id: 'hawkerTraining2020', ref: '40', date: [2020, 1], warningMonths: 2, status: 'sourced', source: 'T', choices: [
    { id: 'apprentice', effects: [fx('cashCents', -60_000, 6), fx('demandPct', 6, 12, 1)] },
    { id: 'notNow', effects: [fx('demandPct', -2, 6, 6)] },
  ] }),
  scheduled({ id: 'covid2020', ref: '41', date: [2020, 4], warningMonths: 2, status: 'sourced', source: 'U', choices: [
    { id: 'delivery', effects: [fx('rentCents', -1_000_000, 4), fx('demandPct', -45, 4), fx('cashCents', -30_000, 4)] },
    { id: 'cutHours', effects: [fx('rentCents', -1_000_000, 4), fx('demandPct', -60, 4), fx('utilityCostPct', -40, 4)] },
    { id: 'rest', effects: [fx('rentCents', -1_000_000, 4), fx('demandPct', -95, 4), fx('utilityCostPct', -80, 4), fx('reputation', -1, 2, 4)] },
  ] }),
  scheduled({ id: 'cashless2020', ref: '42', date: [2020, 6], warningMonths: 1, status: 'sourced', source: 'V', choices: [
    { id: 'accept', effects: [fx('cashCents', -15_000, 1), fx('demandPct', 3, 24, 1)] },
    { id: 'cashOnly', effects: [fx('demandPct', -2, 12, 6)] },
  ] }),
  scheduled({ id: 'unesco2020', ref: '43', date: [2020, 12], warningMonths: 3, status: 'sourced', source: 'W', choices: [
    { id: 'story', effects: [fx('cashCents', -8_000, 1), fx('reputation', 1, 6), fx('demandPct', 6, 18, 12)] },
    { id: 'carryOn', effects: [fx('demandPct', 3, 18, 12)] },
  ] }),
  scheduled({ id: 'covid2021', ref: '44', date: [2021, 5], warningMonths: 1, status: 'sourced', source: 'U', choices: [
    { id: 'delivery', effects: [fx('rentCents', -1_000_000, 2), fx('demandPct', -40, 2), fx('cashCents', -25_000, 2)] },
    { id: 'rest', effects: [fx('rentCents', -1_000_000, 2), fx('demandPct', -95, 2), fx('utilityCostPct', -80, 2)] },
  ] }),
  scheduled({ id: 'seafoodCut2021', ref: '45', date: [2021, 7], warningMonths: 1, status: 'sourced', source: 'U', choices: [
    { id: 'changeMenu', effects: [fx('cashCents', 50_000, 1), fx('demandPct', -35, 1), fx('ingredientCostPct', 6, 2), fx('reputation', -1, 1)] },
    { id: 'paySeafood', effects: [fx('cashCents', 50_000, 1), fx('demandPct', -35, 1), fx('ingredientCostPct', 20, 2)] },
  ] }),
  scheduled({ id: 'trayReturn2021', ref: '46', date: [2021, 9], warningMonths: 1, status: 'sourced', source: 'X', choices: [
    { id: 'fewerCleaners', effects: [fx('utilityCostPct', -10, REST), fx('reputation', -1, 2)] },
    { id: 'keepCleaners', effects: [fx('utilityCostPct', -3, REST), fx('demandPct', 3, 6)] },
  ] }),
  scheduled({ id: 'succession2022', ref: '47', date: [2022, 1], warningMonths: 2, status: 'sourced', source: 'T', choices: [
    { id: 'learn', effects: [fx('cashCents', -300_000, 1), fx('reputation', 1, 12, 1), fx('demandPct', 8, 24, 1)] },
    { id: 'decline', effects: [fx('demandPct', -2, 6, 1)] },
  ] }),
  scheduled({ id: 'chickenBan2022', ref: '48', date: [2022, 6], warningMonths: 1, status: 'sourced', source: 'Y', dishes: ['chickenRice', 'nasiLemak', 'satay'], choices: [
    { id: 'payFresh', effects: [fx('ingredientCostPct', 30, 5)] },
    { id: 'frozen', effects: [fx('ingredientCostPct', 5, 5), fx('reputation', -1, 5)] },
    { id: 'shortMenu', effects: [fx('demandPct', -25, 5)] },
  ] }),
  scheduled({ id: 'prices2023', ref: '49', date: [2023, 3], warningMonths: 2, status: 'sourced', source: 'Z', choices: [
    { id: 'raise', priceDeltaCents: 30, effects: [fx('demandPct', -2, 2)] },
    { id: 'hold', effects: [fx('demandPct', 5, 6), fx('ingredientCostPct', 4, REST)] },
  ] }),
  scheduled({ id: 'gst2023', ref: '50', date: [2023, 1], warningMonths: 3, status: 'check', choices: [
    { id: 'absorb', effects: [fx('ingredientCostPct', 1, REST)] },
    { id: 'passOn', priceDeltaCents: 10, effects: [fx('ingredientCostPct', 1, REST), fx('demandPct', -2, 2)] },
  ] }),
  scheduled({ id: 'gst2024', ref: '51', date: [2024, 1], warningMonths: 3, status: 'sourced', source: 'E', choices: [
    { id: 'absorb', effects: [fx('ingredientCostPct', 1, REST)] },
    { id: 'passOn', priceDeltaCents: 10, effects: [fx('ingredientCostPct', 1, REST), fx('demandPct', -2, 2)] },
  ] }),
  scheduled({ id: 'recordBid2024', ref: '52', date: [2024, 8], warningMonths: 1, status: 'sourced', source: 'AA', choices: [
    { id: 'stayCalm', effects: [fx('reputation', 1, 1)] },
    { id: 'samePrice', effects: [fx('cashCents', -5_000, 1), fx('demandPct', 5, 3)] },
  ] }),
  scheduled({ id: 'bidRule2024', ref: '53', date: [2024, 11], warningMonths: 2, status: 'sourced', source: 'AB', choices: [
    { id: 'talk', effects: [fx('reputation', 1, 3), fx('demandPct', -2, 1)] },
    { id: 'keepCooking', effects: [fx('demandPct', 2, 1)] },
  ] }),
  scheduled({ id: 'ltvp2025', ref: '54', date: [2025, 1], warningMonths: 2, status: 'sourced', source: 'AC', choices: [
    { id: 'hireHelp', effects: [fx('cashCents', -120_000, 12), fx('demandPct', 7, 12)] },
    { id: 'notNow', effects: [fx('reputation', -1, 2, 6)] },
  ] }),
  scheduled({ id: 'hygiene2026', ref: '55', date: [2026, 1], warningMonths: 2, status: 'sourced', source: 'AD', choices: [
    { id: 'logbook', effects: [fx('cashCents', -40_000, 1), fx('reputation', 1, 6)] },
    { id: 'carryOn', effects: [fx('reputation', -1, 3, 3)] },
  ] }),
  scheduled({ id: 'energy2026', ref: '56', date: [2026, 3], warningMonths: 1, status: 'sourced', source: 'AE', choices: [
    { id: 'lockIn', effects: [fx('cashCents', -60_000, 1), fx('utilityCostPct', 10, REST), fx('ingredientCostPct', 2, REST, 2)] },
    { id: 'rideItOut', effects: [fx('utilityCostPct', 30, REST), fx('ingredientCostPct', 3, REST, 2)] },
  ] }),
  scheduled({ id: 'vouchers2026', ref: '57', date: [2026, 6], warningMonths: 2, status: 'sourced', source: 'AF', choices: [
    { id: 'signUp', effects: [fx('cashCents', -10_000, 1), fx('demandPct', 12, 6)] },
    { id: 'cashOnly', effects: [fx('demandPct', -3, 6)] },
  ] }),
  scheduled({ id: 'operator2026', ref: '58', date: [2026, 8], warningMonths: 1, status: 'sourced', source: 'AG', choices: [
    { id: 'speakUp', effects: [fx('reputation', 1, 3), fx('demandPct', -3, 1)] },
    { id: 'stayOut', effects: [fx('utilityCostPct', 3, REST)] },
  ] }),
  scheduled({ id: 'rentHelp2026', ref: '59', date: [2026, 9], warningMonths: 1, status: 'sourced', source: 'AH', choices: [
    { id: 'passOn', effects: [fx('rentCents', -20_000, 6), fx('demandPct', 4, 4)] },
    { id: 'keep', effects: [fx('rentCents', -20_000, 6)] },
  ] }),
];
