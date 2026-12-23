import { RUSH } from '../content/lunchRush';
import { UI_TEXT } from '../content/text';
import type { Decision } from './decision';

const T = UI_TEXT.rush;
const TOP_PCT = RUSH.payCurveHalves[RUSH.payCurveHalves.length - 1]![1];

export const rushDecisionId = (month: number) => `rush:${month}`;

export function rushDecision(month: number): Decision {
  return {
    id: rushDecisionId(month),
    rush: true,
    title: T.offerTitle,
    body: T.offerBody.replace('{top}', `${TOP_PCT}%`),
    choices: [
      { id: 'delegate', label: T.staff },
      { id: 'normal', label: T.play },
      { id: 'relaxed', label: T.relaxed },
    ],
  };
}
