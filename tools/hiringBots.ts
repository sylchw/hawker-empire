import { candidateById } from '../src/sim/staff';
import type { Action } from '../src/sim/actions';
import { monthIndex } from '../src/sim/calendar';
import type { GameState } from '../src/sim/state';
import type { Bot } from './bots.ts';

const START = monthIndex(2015, 1);

function bestOffered(state: GameState): string | null {
  const score = (id: string) => {
    const c = candidateById(id);
    return c.speed * 2 + c.skill + c.stamina;
  };
  const sorted = [...state.crew.offer].sort((a, b) => score(b) - score(a));
  return sorted[0] ?? null;
}

function hireBot(name: string, when: (state: GameState, monthNumber: number) => boolean): Bot {
  return {
    name,
    decide: (state): Action[] => {
      if (state.crew.assistant || !when(state, state.month - START + 1)) return [];
      const id = bestOffered(state);
      return id ? [{ type: 'hire', candidateId: id }] : [];
    },
    choose: (_s, _e, ids) => ids[0]!,
  };
}

/** The queue ran past capacity last month, or the owner is visibly tired. */
export const QUEUE_TRIGGER_PCT = 8;
export const TIRED_TRIGGER = 30;

export const hiringBots: readonly Bot[] = [
  hireBot('hire in month 1', (_s, m) => m === 1),
  hireBot('hire when queues pass capacity', (s) => (s.lastReport?.queueOverPct ?? 0) > QUEUE_TRIGGER_PCT || s.crew.ownerFatigue >= TIRED_TRIGGER),
  hireBot('hire in month 18', (_s, m) => m >= 18),
  hireBot('never hire', () => false),
];
