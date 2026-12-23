import { MONTH_MS, SPEED_FACTOR } from '../../content/timing';
import { text } from '../../content/strings';
import { BEST_REASONS, type MonthReport, type RewardMoment } from '../../sim';
import type { Speed } from '../clock';
import { formatDate } from '../format';
import type { FxItem } from './queue';

export const TICK_MIN_GAP_MS = 1000;
export const TICK_MAX_GAP_MS = 2000;

export function isBestReward(r: RewardMoment): boolean {
  return r.reason === BEST_REASONS.profit || r.reason === BEST_REASONS.plates;
}

export function rewardItems(rewards: readonly RewardMoment[]): FxItem[] {
  return rewards.map((r) => (r.amountCents === undefined ? { kind: r.size, reason: r.reason } : { kind: r.size, reason: r.reason, amountCents: r.amountCents }));
}

/** The month-end tally from the ledger; a banner at 2× and 4×. */
export function tallyItem(report: MonthReport, rewards: readonly RewardMoment[], speed: Speed): FxItem {
  const l = report.ledger;
  return {
    kind: speed === 2 || speed === 4 ? 'banner' : 'tally',
    tally: {
      plates: l.plates,
      takingsCents: l.revenueCents,
      costsCents: l.revenueCents - l.profitCents,
      profitCents: l.profitCents,
      best: rewards.some(isBestReward),
      label: formatDate(report.month),
    },
  };
}

/** Real-time gap between cosmetic coin pops, one per customer served, or null when there are none to show. */
export function tickGapMs(plates: number, speed: Speed): number | null {
  if (speed === 'paused' || speed === 4 || plates <= 0) return null;
  const monthMs = MONTH_MS / SPEED_FACTOR[speed];
  return Math.min(TICK_MAX_GAP_MS, Math.max(TICK_MIN_GAP_MS, Math.round(monthMs / plates)));
}

export const rewardText = (r: FxItem): string => (r.reason ? text(r.reason) : '');
