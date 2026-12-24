import { MILESTONES } from '../content/milestones';
import { clamp } from './intmath';
import { startMonthOf } from './opening';
import type { RewardMoment } from './rewards';
import type { GameState } from './state';

/** Month the first real stall opened, or null at the fair. */
const openedAt = (s: GameState): number | null => (s.stall && !s.stall.fair ? (s.stall.openedMonth ?? startMonthOf(s) + 2) : null);

/** After a month ends: a stall anniversary, a plate milestone, or a star from the guide. Returns the state with buzz and the plate count updated. */
export function stepMilestones(prev: GameState, next: GameState, platesThisMonth: number): { state: GameState; rewards: RewardMoment[] } {
  const rewards: RewardMoment[] = [];
  let state: GameState = { ...next, platesServed: (prev.platesServed ?? 0) + platesThisMonth };
  const opened = openedAt(next);
  if (opened !== null && !next.closed) {
    const years = Math.floor((next.month - opened) / 12);
    if (years >= 1 && (next.month - opened) % 12 === 0) {
      rewards.push({ size: 'big', reason: 'reward.anniversary' });
      state = { ...state, fame: { ...state.fame, buzz: clamp(state.fame.buzz + MILESTONES.anniversaryBuzz, 0, 100) } };
    }
  }
  const crossed = MILESTONES.plates.find((p) => (prev.platesServed ?? 0) < p && state.platesServed >= p);
  if (crossed) rewards.push({ size: 'big', reason: 'reward.platesMilestone' });
  if (next.fame.star && !prev.fame.star) rewards.push({ size: 'big', reason: 'reward.star' });
  return { state, rewards };
}
