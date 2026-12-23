import { UI_TEXT } from '../content/text';
import type { Decision } from './decision';

function fromText(id: string, t: { title: string; body: string; choices: readonly string[] }): Decision {
  return { id, title: t.title, body: t.body, choices: t.choices.map((label, i) => ({ id: `${id}-${i}`, label })) };
}

let counter = 0;

export function demoDecision(): Decision {
  counter += 1;
  return fromText(`demo-${counter}`, UI_TEXT.demoSheet);
}

export function demoDecisionTwo(): Decision {
  counter += 1;
  return fromText(`demo-${counter}`, UI_TEXT.demoSheetTwo);
}

/** Dev trigger: ?sheet=demo queues one decision, ?sheet=demo2 queues two. */
export function decisionsFromQuery(search: string): Decision[] {
  const sheet = new URLSearchParams(search).get('sheet');
  if (sheet === 'demo') return [demoDecision()];
  if (sheet === 'demo2') return [demoDecision(), demoDecisionTwo()];
  return [];
}
