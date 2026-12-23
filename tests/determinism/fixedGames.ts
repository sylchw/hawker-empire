import type { SituationId } from '../../src/content/situations';
import type { Action } from '../../src/sim/actions';
import { FINAL_MONTH, monthIndex } from '../../src/sim/calendar';
import { replay, stateHash, type Run } from '../../src/sim/run';
import { RULES_VERSION } from '../../src/sim/state';

export interface FixedResult {
  readonly name: string;
  readonly hash: string;
  readonly month: number;
  readonly cashCents: number;
  readonly rewards: number;
}

function months(n: number, every = 0, price = (i: number) => 300 + i): Action[] {
  const out: Action[] = [];
  for (let i = 0; i < n; i++) {
    if (every > 0 && i % every === 0) out.push({ type: 'setPrice', priceCents: price(i) });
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
  game('2015-passive-24', '2015', 'fixed-1', months(24)),
  game('2015-pricing-24', '2015', 'fixed-2', months(24, 3, (i) => 340 + i * 7)),
  game('2015-full', '2015', 'fixed-3', months(full('2015'), 12, (i) => 360 + i)),
  game('1997-passive-24', '1997', 'fixed-4', months(24)),
  game('1997-full', '1997', 'fixed-5', months(full('1997'), 5, (i) => 240 + (i % 37))),
  game('1965-passive-120', '1965', 'fixed-6', months(120)),
  game('1965-full', '1965', 'fixed-7', months(full('1965'), 9, (i) => 40 + (i % 23))),
  game('2015-unicode-seed', '2015', '汤圆-🍜-seed', months(36, 2)),
  game('2015-cheap', '2015', 'fixed-9', months(24, 1, () => 1)),
  game('1997-empty-seed', '1997', '', months(48, 4, (i) => 9_999 - i)),
] as const;

export function runFixedGames(): FixedResult[] {
  return FIXED_GAMES.map(({ name, run }) => {
    const { state, rewards } = replay(run);
    return { name, hash: stateHash(state), month: state.month, cashCents: state.cashCents, rewards: rewards.length };
  });
}
