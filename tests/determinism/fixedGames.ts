import type { SituationId } from '../../src/content/situations';
import type { Action } from '../../src/sim/actions';
import { FINAL_MONTH, monthIndex } from '../../src/sim/calendar';
import { applyAction } from '../../src/sim/actions';
import { replay, stateHash, type Run } from '../../src/sim/run';
import { newGame } from '../../src/sim/state';
import { RULES_VERSION } from '../../src/sim/state';

export interface FixedResult {
  readonly name: string;
  readonly hash: string;
  readonly month: number;
  readonly cashCents: number;
  readonly rewards: number;
}

/** Plays n months, setting a price every `every` months, and stops early if the run ends. */
function months(situation: SituationId, seed: string, n: number, every = 0, price = (i: number) => 300 + i): Action[] {
  let state = newGame(situation, seed);
  const out: Action[] = [];
  const apply = (a: Action) => {
    const r = applyAction(state, a);
    if (!r.ok) throw new Error(`fixed game ${seed}: ${r.error}`);
    state = r.state;
    out.push(a);
  };
  for (let i = 0; i < n && !state.finished; i++) {
    if (every > 0 && i % every === 0) apply({ type: 'setPrice', priceCents: price(i) });
    apply({ type: 'endMonth' });
  }
  return out;
}

/** Plays at one price until the business closes or the limit is reached. */
function untilClosed(situation: SituationId, seed: string, priceCents: number, limit: number): Action[] {
  let state = newGame(situation, seed);
  const out: Action[] = [{ type: 'setPrice', priceCents }];
  const first = applyAction(state, out[0]!);
  if (first.ok) state = first.state;
  while (!state.finished && out.length <= limit) {
    const r = applyAction(state, { type: 'endMonth' });
    if (!r.ok) break;
    state = r.state;
    out.push({ type: 'endMonth' });
  }
  return out;
}

const full = (s: SituationId) => FINAL_MONTH - monthIndex(Number(s), 1) + 1;

const game = (name: string, situation: SituationId, seed: string, actions: Action[]) => ({
  name,
  run: { situation, seed, rulesVersion: RULES_VERSION, actions } satisfies Run,
});

export const FIXED_GAMES = [
  game('2015-passive-24', '2015', 'fixed-1', months('2015', 'fixed-1', 24)),
  game('2015-pricing-24', '2015', 'fixed-2', months('2015', 'fixed-2', 24, 3, (i) => 340 + i * 7)),
  game('2015-full', '2015', 'fixed-3', months('2015', 'fixed-3', full('2015'), 12, (i) => 360 + i)),
  game('1997-passive-24', '1997', 'fixed-4', months('1997', 'fixed-4', 24)),
  game('1997-full', '1997', 'fixed-5', months('1997', 'fixed-5', full('1997'), 5, (i) => 240 + (i % 37))),
  game('1965-passive-120', '1965', 'fixed-6', months('1965', 'fixed-6', 120)),
  game('1965-full', '1965', 'fixed-7', months('1965', 'fixed-7', full('1965'), 9, (i) => 40 + (i % 23))),
  game('2015-unicode-seed', '2015', '汤圆-🍜-seed', months('2015', '汤圆-🍜-seed', 36, 2)),
  game('2015-closes', '2015', 'fixed-9', untilClosed('2015', 'fixed-9', 1, 24)),
  game('1997-empty-seed', '1997', '', months('1997', '', 48, 4, (i) => 9_999 - i)),
] as const;

export function runFixedGames(): FixedResult[] {
  return FIXED_GAMES.map(({ name, run }) => {
    const { state, rewards } = replay(run);
    return { name, hash: stateHash(state), month: state.month, cashCents: state.cashCents, rewards: rewards.length };
  });
}
