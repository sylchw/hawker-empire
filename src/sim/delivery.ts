import { DELIVERY } from '../content/delivery';
import type { ActionResult } from './actions';
import { monthIndex, yearOf } from './calendar';
import { divRound } from './intmath';
import type { MonthModifiers } from './events';
import type { GameState } from './state';

const dineInStopped = (state: GameState): boolean =>
  state.events.active.some((a) => (DELIVERY.dineInStopEvents as readonly string[]).includes(a.eventId) && a.fromMonth <= state.month && state.month < a.toMonth);

/** Extra demand from the delivery apps this month, in points. */
export function deliveryPct(state: GameState): number {
  if (!state.delivery || yearOf(state.month) < DELIVERY.fromYear) return 0;
  return dineInStopped(state) ? DELIVERY.dineInStopBoostPct : DELIVERY.normalBoostPct;
}

/** Demand after delivery, cashless and the voucher rule: vouchers only count at a cashless stall. */
export function paymentDemandPct(state: GameState, mods: MonthModifiers): number {
  const vouchers = mods.sources.filter((a) => a.eventId === DELIVERY.voucherEvent && a.target === 'demandPct' && a.amount > 0).reduce((n, a) => n + a.amount, 0);
  const base = mods.demandPct - (state.cashless ? 0 : vouchers);
  return Math.max(0, base + deliveryPct(state) + (state.cashless ? DELIVERY.cashlessDemandPct : 0));
}

/** The app's commission on this month's takings. */
export function commissionCents(state: GameState, demandPct: number, revenueCents: number): number {
  const d = deliveryPct(state);
  if (d === 0 || demandPct <= 0) return 0;
  return divRound(divRound(revenueCents * d, demandPct) * DELIVERY.commissionPct, 100);
}

export type PaymentAction = { readonly type: 'setDelivery'; readonly on: boolean } | { readonly type: 'goCashless' };

export function applyPayment(state: GameState, action: PaymentAction): ActionResult {
  if (action.type === 'setDelivery') {
    if (action.on && yearOf(state.month) < DELIVERY.fromYear) return { ok: false, error: 'no-apps-yet' };
    return { ok: true, state: { ...state, delivery: action.on }, rewards: [] };
  }
  if (state.cashless) return { ok: false, error: 'already-cashless' };
  if (state.month < monthIndex(DELIVERY.cashlessFrom.year, DELIVERY.cashlessFrom.month)) return { ok: false, error: 'not-yet' };
  return { ok: true, state: { ...state, cashless: true, cashCents: state.cashCents - DELIVERY.cashlessSetupCents }, rewards: [{ size: 'small', reason: 'reward.cashless' }] };
}
