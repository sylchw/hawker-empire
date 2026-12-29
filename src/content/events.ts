import { CARDS_A } from './cardsA';
import { CARDS_B } from './cardsB';
import { CARDS_C } from './cardsC';
import { CARDS_D } from './cardsD';
import { CARDS_EMPIRE } from './cardsEmpire';
import { EVENTS_2015 } from './events2015';
import { EVENTS_1997 } from './events1997';
import { linkReturns, RETURN_EVENTS } from './returns';
import type { EventDef } from './types';

const BASE: readonly EventDef[] = [
  {
    id: 'haze2015', ref: '37', kind: 'scheduled', title: 'event.haze2015.title', date: { year: 2015, month: 9 }, situations: ['1965', '1997', '2015'],
    warning: 'event.haze2015.warning', warningMonths: 1, texts: ['event.haze2015.text'], status: 'sourced', source: 'F', historyNote: 'event.haze2015.note',
    choices: [
      { id: 'masks', text: 'event.haze2015.masks', result: 'event.haze2015.masks.result', effects: [{ target: 'cashCents', amount: -20_000, startOffset: 0, months: 1 }, { target: 'demandPct', amount: -25, startOffset: 0, months: 2 }] },
      { id: 'carryOn', text: 'event.haze2015.carryOn', result: 'event.haze2015.carryOn.result', effects: [{ target: 'demandPct', amount: -30, startOffset: 0, months: 2 }] },
    ],
  },
  {
    id: 'starGuide2016', ref: '38', kind: 'scheduled', title: 'event.starGuide2016.title', date: { year: 2016, month: 7 }, situations: ['1965', '1997', '2015'],
    warning: 'event.starGuide2016.warning', warningMonths: 2, texts: ['event.starGuide2016.text'], status: 'sourced', source: 'R', historyNote: 'event.starGuide2016.note',
    choices: [
      { id: 'polish', text: 'event.starGuide2016.polish', result: 'event.starGuide2016.polish.result', effects: [{ target: 'ingredientCostPct', amount: 10, startOffset: 0, months: 3 }, { target: 'reputation', amount: 1, startOffset: 1, months: 6 }] },
      { id: 'asUsual', text: 'event.starGuide2016.asUsual', result: 'event.starGuide2016.asUsual.result', effects: [{ target: 'fame', amount: 1, startOffset: 0, months: 1 }] },
    ],
  },
  {
    id: 'waitArgument', ref: 'R5', kind: 'random', title: 'event.waitArgument.title', years: { from: 1965, to: 2026 }, situations: ['1965', '1997', '2015'],
    warning: 'event.waitArgument.warning', warningMonths: 0, texts: ['event.waitArgument.text1', 'event.waitArgument.text2'], status: 'check',
    choices: [
      { id: 'apologise', text: 'event.waitArgument.apologise', result: 'event.waitArgument.apologise.result', effects: [{ target: 'cashCents', amount: -1_500, startOffset: 0, months: 1 }, { target: 'reputation', amount: 1, startOffset: 0, months: 2 }] },
      { id: 'joke', text: 'event.waitArgument.joke', result: 'event.waitArgument.joke.result', effects: [{ target: 'reputation', amount: 2, startOffset: 0, months: 1 }, { target: 'reputation', amount: -1, startOffset: 1, months: 2 }] },
      { id: 'standFirm', text: 'event.waitArgument.standFirm', result: 'event.waitArgument.standFirm.result', effects: [{ target: 'demandPct', amount: -4, startOffset: 0, months: 2 }] },
    ],
  },
  {
    id: 'cookSick', ref: 'R6', kind: 'random', title: 'event.cookSick.title', years: { from: 1965, to: 2026 }, situations: ['1965', '1997', '2015'],
    warning: 'event.cookSick.warning', warningMonths: 0, texts: ['event.cookSick.text1', 'event.cookSick.text2'], status: 'check',
    choices: [
      { id: 'close', text: 'event.cookSick.close', result: 'event.cookSick.close.result', effects: [{ target: 'demandPct', amount: -12, startOffset: 0, months: 1 }] },
      { id: 'struggleOn', text: 'event.cookSick.struggleOn', result: 'event.cookSick.struggleOn.result', effects: [{ target: 'demandPct', amount: -5, startOffset: 0, months: 1 }, { target: 'reputation', amount: -2, startOffset: 0, months: 1 }] },
      { id: 'callFamily', text: 'event.cookSick.callFamily', result: 'event.cookSick.callFamily.result', effects: [{ target: 'cashCents', amount: -20_000, startOffset: 0, months: 1 }] },
    ],
  },
  {
    id: 'oilSpike', ref: 'R17', kind: 'random', title: 'event.oilSpike.title', years: { from: 1965, to: 2026 }, situations: ['1965', '1997', '2015'],
    warning: 'event.oilSpike.warning', warningMonths: 1, texts: ['event.oilSpike.text1', 'event.oilSpike.text2'], status: 'check',
    choices: [
      { id: 'lockIn', text: 'event.oilSpike.lockIn', result: 'event.oilSpike.lockIn.result', effects: [{ target: 'cashCents', amount: -30_000, startOffset: 0, months: 1 }, { target: 'ingredientCostPct', amount: 2, startOffset: 0, months: 4 }] },
      { id: 'rideItOut', text: 'event.oilSpike.rideItOut', result: 'event.oilSpike.rideItOut.result', effects: [{ target: 'ingredientCostPct', amount: 12, startOffset: 0, months: 3 }] },
    ],
  },
  {
    id: 'festiveRush', ref: 'R19', kind: 'random', title: 'event.festiveRush.title', years: { from: 1965, to: 2026 }, situations: ['1965', '1997', '2015'],
    warning: 'event.festiveRush.warning', warningMonths: 1, texts: ['event.festiveRush.text1', 'event.festiveRush.text2'], status: 'check',
    choices: [
      { id: 'extraHours', text: 'event.festiveRush.extraHours', result: 'event.festiveRush.extraHours.result', effects: [{ target: 'demandPct', amount: 15, startOffset: 0, months: 1 }, { target: 'reputation', amount: -1, startOffset: 1, months: 1 }] },
      { id: 'extraPay', text: 'event.festiveRush.extraPay', result: 'event.festiveRush.extraPay.result', effects: [{ target: 'demandPct', amount: 12, startOffset: 0, months: 1 }, { target: 'cashCents', amount: -25_000, startOffset: 0, months: 1 }] },
      { id: 'holiday', text: 'event.festiveRush.holiday', result: 'event.festiveRush.holiday.result', effects: [{ target: 'demandPct', amount: -20, startOffset: 0, months: 1 }, { target: 'reputation', amount: 2, startOffset: 1, months: 2 }] },
    ],
  },
  ...EVENTS_1997,
  ...EVENTS_2015,
  ...CARDS_A,
  ...CARDS_B,
  ...CARDS_C,
  ...CARDS_D,
  ...CARDS_EMPIRE,
  ...RETURN_EVENTS,
];

export const EVENTS: readonly EventDef[] = linkReturns(BASE);
