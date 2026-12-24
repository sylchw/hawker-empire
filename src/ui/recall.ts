import { text } from '../content/strings';
import { UI_TEXT } from '../content/text';
import { eventById } from '../sim/events';
import type { GameState, MonthReport } from '../sim/state';
import { formatDate } from './format';

/** Report lines naming the earlier choice behind each returning event this month. */
export function recallLines(state: GameState, report: MonthReport): string[] {
  return [...new Set(report.effects.map((e) => e.eventId))].flatMap((id) => {
    const from = eventById(id).recalls;
    const then = from && state.events.history.find((o) => o.eventId === from.event && o.choiceId === from.choice);
    if (!from || !then) return [];
    const choice = eventById(from.event).choices.find((c) => c.id === from.choice)!;
    return [UI_TEXT.report.recall.replace('{date}', formatDate(then.month)).replace('{choice}', text(choice.text))];
  });
}
