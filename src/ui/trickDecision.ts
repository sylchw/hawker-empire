import { text } from '../content/strings';
import { TRICK_RULES } from '../content/tricks';
import { UI_TEXT } from '../content/text';
import { slotsFull, swapCandidate, trickById, trickLevel, type GameState } from '../sim';
import type { Decision } from './decision';

const T = UI_TEXT.tricks;

export const trickDecisionId = (offers: number) => `trick:${offers}`;

/** Text for a trick at a level, with its number filled in. */
export function trickText(id: string, level: number): string {
  const def = trickById(id);
  const n = def.values[Math.min(Math.max(level, 1), TRICK_RULES.maxLevel) - 1]!;
  return text(def.text).replace('{n}', String(n));
}

export const choiceId = (id: string, swap?: string) => (swap ? `${id}|${swap}` : id);

export function trickDecision(state: GameState): Decision {
  const swap = swapCandidate(state);
  const choices = (state.tricks.offer ?? []).map((id) => {
    const have = trickLevel(state, id);
    const needsSwap = have === 0 && slotsFull(state) && swap !== undefined;
    const next = have + 1;
    const tag = have > 0 ? T.levelUp(have, next) : T.newTrick;
    const note = needsSwap ? ` ${T.replaces(text(trickById(swap).name))}.` : '';
    return {
      id: choiceId(id, needsSwap ? swap : undefined),
      label: `${text(trickById(id).name)} · ${tag}`,
      detail: `${trickText(id, next)}${note}`,
    };
  });
  return {
    id: trickDecisionId(state.tricks.offers),
    trick: true,
    title: T.pickTitle,
    body: T.pickBody,
    choices: [...choices, { id: 'skip', label: T.skip }],
  };
}
