import { COSTS } from '../content/costs';
import { PORTIONS, QUALITIES, type IngredientQuality, type Portion } from '../content/offer';
import { FINAL_MONTH, yearOf } from './calendar';
import { applyBidding, renewLease } from './biddingActions';
import { choose, modifiersAt, startMonth } from './events';
import { computeLedger, topReasons } from './ledger';
import { offerCostPct } from './offer';
import { monthDemand, nextReputation } from './month';
import { applyRecipeAction, type RecipeAction } from './recipe';
import type { RewardMoment } from './rewards';
import { Stream } from './rng';
import type { GameState, MonthReport } from './state';

export type Action =
  | { readonly type: 'endMonth' }
  | { readonly type: 'setPrice'; readonly priceCents: number }
  | { readonly type: 'setPortion'; readonly portion: Portion }
  | { readonly type: 'setQuality'; readonly quality: IngredientQuality }
  | { readonly type: 'choose'; readonly eventId: string; readonly choiceId: string }
  | { readonly type: 'openTender' }
  | { readonly type: 'placeBid'; readonly centre: string; readonly bidCents: number }
  | { readonly type: 'closeTender' }
  | RecipeAction;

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
    case 'setPortion':
      if (!PORTIONS.includes(action.portion)) return { ok: false, error: 'bad-portion' };
      return { ok: true, state: { ...state, offer: { ...state.offer, portion: action.portion } }, rewards: [] };
    case 'setQuality':
      if (!QUALITIES.includes(action.quality)) return { ok: false, error: 'bad-quality' };
      return { ok: true, state: { ...state, offer: { ...state.offer, quality: action.quality } }, rewards: [] };
    case 'choose': {
      const r = choose(state.events, state.month, action.eventId, action.choiceId);
      if (!r.ok) return r;
      return { ok: true, state: { ...state, events: r.events }, rewards: [{ size: 'medium', reason: 'reward.eventResult' }] };
    }
    case 'openTender':
    case 'placeBid':
    case 'closeTender':
      return applyBidding(state, action);
    case 'recipeStart':
    case 'recipeRefine':
    case 'recipeLaunch':
    case 'recipeDrop':
      return applyRecipeAction(state, action);
    case 'endMonth':
      if (state.events.pending.length > 0) return { ok: false, error: 'decision-pending' };
      return endMonth(state);
  }
}

function endMonth(state: GameState): ActionResult {
  const customers = new Stream(state.rng.customers);
  const mods = modifiersAt(state.events, state.month);
  const d = monthDemand(state, customers, mods.demandPct);
  const year = yearOf(state.month);
  const ledger = computeLedger({
    year,
    plates: d ? d.sold : 0,
    priceCents: state.priceCents,
    rentCents: state.stall ? Math.max(0, state.stall.rentCents + mods.rentCents) : 0,
    staffWagesCents: state.staffWagesCents,
    ingredientCostPct: mods.ingredientCostPct,
    offerCostPct: offerCostPct(state.offer),
    utilityCostPct: mods.utilityCostPct,
  });
  const cashAfterCents = state.cashCents + ledger.leftCents + mods.cashCents;
  const report: MonthReport = {
    month: state.month,
    plates: ledger.plates,
    interested: d ? d.interested : 0,
    attracted: d ? d.attracted : 0,
    capacity: d ? d.capacity : 0,
    unserved: d ? d.unserved : 0,
    walkedAway: d ? d.walkedAway : 0,
    queueOverPct: d ? d.queueOverPct : 0,
    reputationChange: (d ? d.reputationChange : 0) + mods.reputation,
    revenueCents: ledger.revenueCents,
    costCents: ledger.revenueCents - ledger.profitCents,
    profitCents: ledger.profitCents,
    ledger,
    reasons: state.lastReport ? topReasons(state.lastReport.ledger, ledger) : [],
    cashBeforeCents: state.cashCents,
    cashAfterCents,
    effects: mods.sources,
  };
  const negativeMonths = cashAfterCents < 0 ? state.negativeMonths + 1 : 0;
  const closed = negativeMonths > COSTS.cashWarningMonths;
  const nextMonth = state.month + 1;
  const lease = renewLease(state.stall, nextMonth);
  const finished = closed || state.month >= FINAL_MONTH;
  const eventRng = new Stream(state.rng.events);
  const started = finished ? state.events : startMonth(state.events, state.situation, nextMonth, eventRng);
  const events = lease.news ? { ...started, news: [...started.news, { month: nextMonth, text: lease.news }].slice(-5) } : started;
  const next: GameState = {
    ...state,
    month: nextMonth,
    cashCents: cashAfterCents,
    stall: lease.stall,
    tender: state.tender ? { ...state.tender, month: nextMonth, triedCentres: [] } : null,
    reputation: nextReputation(state.reputation, report.reputationChange),
    lastReport: report,
    negativeMonths,
    closed,
    finished,
    events,
    rng: { ...state.rng, customers: customers.state(), events: eventRng.state() },
  };
  const rewards: RewardMoment[] = report.profitCents > 0 ? [{ size: 'small', reason: 'reward.profitableMonth', amountCents: report.profitCents }] : [];
  return { ok: true, state: next, rewards };
}
