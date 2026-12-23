import type { SituationId } from '../../src/content/situations';
import type { Action } from '../../src/sim/actions';
import { FINAL_MONTH, monthIndex } from '../../src/sim/calendar';
import { delegateRush, playMonth, type RushAnswer } from '../../src/sim/autoplay';
import { rushOrders, rushPrep, setupFor } from '../../src/sim/lunchRush';
import { seedStream } from '../../src/sim/rng';
import { TAPPERS, tapRush, type TapperId } from '../../src/sim/rushPlayers';

/** Plays every rush with a recorded tap list from a simulated player. */
const tapped = (who: TapperId, mode: 'normal' | 'relaxed' = 'normal'): RushAnswer => (s) => {
  const setup = setupFor(mode, rushPrep(s));
  const taps = tapRush(TAPPERS[who], setup, rushOrders(s, mode).orders, seedStream(`${s.seed}/${s.month}`, 'rushes'));
  return { type: 'rush', mode, taps };
};
import { replay, stateHash, type Run } from '../../src/sim/run';
import { newGame, type GameState } from '../../src/sim/state';
import { RULES_VERSION } from '../../src/sim/state';

export interface FixedResult {
  readonly name: string;
  readonly hash: string;
  readonly month: number;
  readonly cashCents: number;
  readonly rewards: number;
}

const byIndex = (i: number) => (_s: unknown, _e: string, ids: readonly string[]) => ids[i % ids.length]!;

/** Plays n months, setting a price every `every` months, and stops early if the run ends. */
function months(situation: SituationId, seed: string, n: number, every = 0, price = (i: number) => 300 + i, staff?: (i: number, state: GameState) => Action[], rush: RushAnswer = delegateRush): Action[] {
  let state = newGame(situation, seed);
  const out: Action[] = [];
  for (let i = 0; i < n && !state.finished; i++) {
    const before: Action[] = [...(every > 0 && i % every === 0 ? [{ type: 'setPrice', priceCents: price(i) } as Action] : []), ...(staff ? staff(i, state) : [])];
    const r = playMonth(state, byIndex(i), before, rush);
    state = r.state;
    out.push(...r.actions);
  }
  return out;
}

/** Plays at one price until the business closes or the limit is reached. */
function untilClosed(situation: SituationId, seed: string, priceCents: number, limit: number): Action[] {
  let state = newGame(situation, seed);
  const out: Action[] = [];
  for (let i = 0; i < limit && !state.finished; i++) {
    const r = playMonth(state, byIndex(0), i === 0 ? [{ type: 'setPrice', priceCents }] : []);
    state = r.state;
    out.push(...r.actions);
  }
  return out;
}

/** Hires the first candidate in month 4 and lets them go in month 16. */
function hireThenLetGo(i: number, state: GameState): Action[] {
  if (i === 3 && state.crew.offer[0]) return [{ type: 'hire', candidateId: state.crew.offer[0] }];
  return i === 15 && state.crew.assistant ? [{ type: 'dismiss' }] : [];
}

const full = (s: SituationId) => FINAL_MONTH - monthIndex(Number(s), 1) + 1;

const game = (name: string, situation: SituationId, seed: string, actions: Action[]) => ({
  name,
  run: { situation, seed, rulesVersion: RULES_VERSION, actions } satisfies Run,
});

export const FIXED_GAMES = [
  game('2015-passive-24', '2015', 'fixed-1', months('2015', 'fixed-1', 24)),
  game('2015-pricing-24', '2015', 'fixed-2', months('2015', 'fixed-2', 24, 3, (i) => 340 + i * 7, hireThenLetGo, tapped('typical'))),
  game('2015-full', '2015', 'fixed-3', months('2015', 'fixed-3', full('2015'), 12, (i) => 360 + i)),
  game('1997-passive-24', '1997', 'fixed-4', months('1997', 'fixed-4', 24)),
  game('1997-full', '1997', 'fixed-5', months('1997', 'fixed-5', full('1997'), 5, (i) => 240 + (i % 37))),
  game('1965-passive-120', '1965', 'fixed-6', months('1965', 'fixed-6', 120)),
  game('1965-full', '1965', 'fixed-7', months('1965', 'fixed-7', full('1965'), 9, (i) => 40 + (i % 23))),
  game('2015-unicode-seed', '2015', '汤圆-🍜-seed', months('2015', '汤圆-🍜-seed', 36, 2, undefined, undefined, tapped('expert'))),
  game('2015-closes', '2015', 'fixed-9', untilClosed('2015', 'fixed-9', 1, 24)),
  game('1997-empty-seed', '1997', '', months('1997', '', 48, 4, (i) => 9_999 - i, undefined, tapped('beginner', 'relaxed'))),
] as const;

export function runFixedGames(): FixedResult[] {
  return FIXED_GAMES.map(({ name, run }) => {
    const { state, rewards } = replay(run);
    return { name, hash: stateHash(state), month: state.month, cashCents: state.cashCents, rewards: rewards.length };
  });
}
