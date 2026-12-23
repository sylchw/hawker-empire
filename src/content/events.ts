import type { EventDef } from './types';

export const EVENTS: readonly EventDef[] = [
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
      { id: 'polish', text: 'event.starGuide2016.polish', result: 'event.starGuide2016.polish.result', effects: [{ target: 'ingredientCostPct', amount: 10, startOffset: 0, months: 3 }, { target: 'reputation', amount: 5, startOffset: 1, months: 6 }] },
      { id: 'asUsual', text: 'event.starGuide2016.asUsual', result: 'event.starGuide2016.asUsual.result', effects: [{ target: 'fame', amount: 1, startOffset: 0, months: 1 }] },
    ],
  },
];
