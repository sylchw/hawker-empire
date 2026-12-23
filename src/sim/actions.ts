import { FINAL_MONTH } from './calendar';
import { monthDemand, monthlyCostCents, nextReputation } from './month';
import type { RewardMoment } from './rewards';
import { Stream } from './rng';
import type { GameState, MonthReport } from './state';

export type Action =
  | { readonly type: 'endMonth' }
  | { readonly type: 'setPrice'; readonly priceCents: number };

export type ActionResult =
  | { readonly ok: true; readonly state: GameState; readonly rewards: readonly RewardMoment[] }
  | { readonly ok: false; readonly error: string };

const MAX_PRICE_CENTS = 100_000;

export function applyAction(state: GameState, action: Action): ActionResult {
  if (state.finished) return { ok: false, error: 'run-finished' };
  switch (action.type) {
    case 'setPrice': {
      const p = action.priceCents;
      if (!Number.isSafeInteger(p) || p < 1 || p > MAX_PRICE_CENTS) return { ok: false, error: 'bad-price' };
      return { ok: true, state: { ...state, priceCents: p }, rewards: [] };
    }
    case 'endMonth':
      return endMonth(state);
  }
}

function endMonth(state: GameState): ActionResult {
  const customers = new Stream(state.rng.customers);
  const d = monthDemand(state, customers);
  const plates = d ? d.sold : 0;
  const revenueCents = plates * state.priceCents;
  const costCents = monthlyCostCents(state);
  const report: MonthReport = {
    month: state.month,
    plates,
    interested: d ? d.interested : 0,
    attracted: d ? d.attracted : 0,
    capacity: d ? d.capacity : 0,
    unserved: d ? d.unserved : 0,
    walkedAway: d ? d.walkedAway : 0,
    queueOverPct: d ? d.queueOverPct : 0,
    reputationChange: d ? d.reputationChange : 0,
    revenueCents,
    costCents,
    profitCents: revenueCents - costCents,
  };
  const next: GameState = {
    ...state,
    month: state.month + 1,
    cashCents: state.cashCents + report.profitCents,
    reputation: nextReputation(state.reputation, report.reputationChange),
    lastReport: report,
    finished: state.month >= FINAL_MONTH,
    rng: { ...state.rng, customers: customers.state() },
  };
  const rewards: RewardMoment[] = report.profitCents > 0 ? [{ size: 'small', reason: 'reward.profitableMonth', amountCents: report.profitCents }] : [];
  return { ok: true, state: next, rewards };
}
