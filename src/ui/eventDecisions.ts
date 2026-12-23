import { text } from '../content/strings';
import { UI_TEXT } from '../content/text';
import { eventById, type EventOutcome, type PendingEvent } from '../sim/events';
import type { Decision } from './decision';

export const eventDecisionId = (p: PendingEvent) => `event:${p.eventId}:${p.month}`;

export function eventDecision(p: PendingEvent): Decision {
  const e = eventById(p.eventId);
  const body = e.texts[p.textIndex] ?? e.texts[0] ?? e.warning;
  return {
    id: eventDecisionId(p),
    eventId: e.id,
    title: text(e.title),
    body: text(body),
    choices: e.choices.map((c) => ({ id: c.id, label: text(c.text) })),
  };
}

export function outcomeDecision(o: EventOutcome): Decision {
  const e = eventById(o.eventId);
  return {
    id: `outcome:${o.eventId}:${o.month}`,
    title: text(e.title),
    body: text(o.result),
    choices: [{ id: 'continue', label: UI_TEXT.eventOutcome.continue }],
    ...(o.historyNote ? { note: { heading: UI_TEXT.eventOutcome.historyHeading, text: text(o.historyNote) } } : {}),
  };
}
