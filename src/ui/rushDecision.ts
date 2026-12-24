import { RUSH, type SpecialCustomer } from '../content/lunchRush';
import { UI_TEXT } from '../content/text';
import type { Decision } from './decision';

const T = UI_TEXT.rush;
const TOP_PCT = RUSH.payCurveHalves[RUSH.payCurveHalves.length - 1]![1];

export const rushDecisionId = (month: number) => `rush:${month}`;

export function rushDecision(month: number, hasStaff: boolean, special?: SpecialCustomer): Decision {
  return {
    id: rushDecisionId(month),
    rush: true,
    title: T.offerTitle,
    body: (hasStaff ? T.offerBody : T.offerBodySolo).replace('{top}', `${TOP_PCT}%`),
    ...(special ? { note: { heading: UI_TEXT.specials.names[special], text: UI_TEXT.specials.today[special] } } : {}),
    choices: [
      { id: 'normal', label: T.play },
      { id: 'relaxed', label: T.relaxed },
      { id: 'delegate', label: hasStaff ? T.staff : T.skipSolo },
    ],
  };
}
