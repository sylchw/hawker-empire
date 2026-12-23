import { applyAction, type Action } from './actions';
import { eventById } from './events';
import { firstTrickAnswer, type TrickAction } from './tricks';
import type { GameState } from './state';

export type RushAnswer = (state: GameState) => Action;

export const delegateRush: RushAnswer = () => ({ type: 'rush', mode: 'delegate', taps: [] });

export type TrickAnswer = (state: GameState) => TrickAction;

export type Chooser = (state: GameState, eventId: string, choiceIds: readonly string[]) => string;

export const firstChoice: Chooser = (_s, _e, ids) => ids[0]!;

/** Answers every pending decision, then ends the month. Returns the actions taken. */
export function playMonth(
  state: GameState,
  chooser: Chooser = firstChoice,
  before: readonly Action[] = [],
  rush: RushAnswer = delegateRush,
  trick: TrickAnswer = firstTrickAnswer,
): { state: GameState; actions: Action[] } {
  let s = state;
  const actions: Action[] = [];
  const apply = (a: Action) => {
    const r = applyAction(s, a);
    if (!r.ok) throw new Error(`${a.type} rejected: ${r.error}`);
    s = r.state;
    actions.push(a);
  };
  const answer = () => {
    while (s.events.pending.length > 0) {
      const p = s.events.pending[0]!;
      const ids = eventById(p.eventId).choices.map((c) => c.id);
      apply({ type: 'choose', eventId: p.eventId, choiceId: chooser(s, p.eventId, ids) });
    }
  };
  answer();
  if (s.rush.offer) apply(rush(s));
  if (s.tricks.offer) apply(trick(s));
  for (const a of before) apply(a);
  apply({ type: 'endMonth' });
  return { state: s, actions };
}
