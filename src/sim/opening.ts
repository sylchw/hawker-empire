import { OFFER } from '../content/offer';
import { OPENING } from '../content/opening';
import { dishRateCents } from './month';
import { SITUATIONS } from '../content/situations';
import type { ActionResult } from './actions';
import { lookup } from './intmath';
import { openTender } from './bidding';
import { monthIndex } from './calendar';
import type { GameState } from './state';
import { applyTwist } from './twists';

export type OpeningAction = { readonly type: 'openRun'; readonly dish: string; readonly twist?: string };

export const startMonthOf = (state: GameState): number => monthIndex(SITUATIONS[state.situation].startYear, 1);

/** Starts the run at the fair with the chosen family dish. Only allowed before the first month ends. */
export function applyOpening(state: GameState, action: OpeningAction): ActionResult {
  if (state.month !== startMonthOf(state) || state.lastReport) return { ok: false, error: 'run-started' };
  if (!(OPENING.dishes as readonly string[]).includes(action.dish)) return { ok: false, error: 'bad-dish' };
  // A new stall opens at its own dish's going rate, rounded to the price step.
  const rate = dishRateCents(state.month, action.dish);
  const priceCents = Math.round(rate / OFFER.priceStepCents) * OFFER.priceStepCents;
  const opened: GameState = {
    ...state,
    priceCents,
    stall: { centre: OPENING.fairCentre, dish: action.dish, rentCents: 0, bidCents: 0, leaseEndMonth: state.month + OPENING.fairMonths, fair: true },
  };
  if (action.twist === undefined) return { ok: true, state: opened, rewards: [] };
  const t = applyTwist(opened, action.twist);
  return t.ok ? { ok: true, state: t.state, rewards: [] } : t;
}

/** At the start of a month: once the fair has run its course, a tender opens until a stall is won. */
export function fairTender(state: GameState): GameState {
  const s = state.stall;
  if (!s?.fair || state.month < s.leaseEndMonth || state.tender) return state;
  return { ...state, tender: openTender(state.month), lastBid: null };
}

/** The run is over when the business closes or December 2026 has ended. */
export const runOver = (state: GameState): boolean => state.closed || state.finished;

/** The month right after the first two years, when the two-years-in card shows once. */
export const twoYearsIn = (state: GameState): boolean => !runOver(state) && state.month - startMonthOf(state) === OPENING.runMonths;

/** Demand factor for the fair, the weeks after it, and a stall still building its name. */
export function stallDemandPct(state: GameState): number {
  const s = state.stall;
  if (!s) return 100;
  if (s.fair) return state.month < s.leaseEndMonth ? OPENING.fairDemandPct : OPENING.afterFairDemandPct;
  return s.openedMonth === undefined ? 100 : lookup(OPENING.nameCurve, state.month - s.openedMonth);
}
