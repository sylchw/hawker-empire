import type { RewardMoment } from './rewards';

export interface Bests {
  readonly profitCents: number;
  readonly plates: number;
}

export const NO_BESTS: Bests = { profitCents: 0, plates: 0 };

export const BEST_REASONS = { profit: 'reward.bestProfit', plates: 'reward.bestPlates' } as const;

/** A best is only beaten once an earlier one exists; the first month just sets the mark. */
export function updateBests(prev: Bests, month: { readonly profitCents: number; readonly plates: number }): { bests: Bests; rewards: RewardMoment[] } {
  const rewards: RewardMoment[] = [];
  if (prev.profitCents > 0 && month.profitCents > prev.profitCents) {
    rewards.push({ size: 'small', reason: BEST_REASONS.profit, amountCents: month.profitCents });
  }
  if (prev.plates > 0 && month.plates > prev.plates) {
    rewards.push({ size: 'small', reason: BEST_REASONS.plates });
  }
  return {
    bests: { profitCents: Math.max(prev.profitCents, month.profitCents), plates: Math.max(prev.plates, month.plates) },
    rewards,
  };
}
