import { BIDDING } from '../content/bidding';
import type { Action, ActionResult } from './actions';
import { bidLimits, openTender, renewalRentCents, resolveBid, setupCostCents } from './bidding';
import { yearOf } from './calendar';
import { rentFor } from './ledger';
import { Stream } from './rng';
import type { GameState, Stall } from './state';

type BidAction = Extract<Action, { type: 'openTender' | 'placeBid' | 'closeTender' }>;

const DEFAULT_DISH = 'chickenRice';

export function applyBidding(state: GameState, action: BidAction): ActionResult {
  switch (action.type) {
    case 'openTender':
      if (state.tender) return { ok: false, error: 'tender-open' };
      return { ok: true, state: { ...state, tender: openTender(state.month), lastBid: null }, rewards: [] };
    case 'closeTender':
      if (!state.tender) return { ok: false, error: 'no-tender' };
      return { ok: true, state: { ...state, tender: null }, rewards: [] };
    case 'placeBid': {
      const tender = state.tender;
      if (!tender) return { ok: false, error: 'no-tender' };
      const offer = tender.centres.find((c) => c.centre === action.centre);
      if (!offer) return { ok: false, error: 'unknown-centre' };
      if (tender.triedCentres.includes(offer.centre)) return { ok: false, error: 'already-bid' };
      const { min, max } = bidLimits(offer);
      const bid = action.bidCents;
      if (!Number.isSafeInteger(bid) || bid < min || bid > max) return { ok: false, error: 'bad-bid' };
      const setup = state.stall && !state.stall.fair ? 0 : setupCostCents(state.month);
      if (state.cashCents < setup) return { ok: false, error: 'cannot-afford-setup' };
      const rng = new Stream(state.rng.rivals);
      const result = resolveBid(offer, state.month, bid, rng);
      const base: GameState = { ...state, lastBid: result, rng: { ...state.rng, rivals: rng.state() } };
      if (!result.won) {
        return { ok: true, state: { ...base, tender: { ...tender, triedCentres: [...tender.triedCentres, offer.centre] } }, rewards: [] };
      }
      const stall: Stall = {
        centre: offer.centre,
        dish: state.stall ? state.stall.dish : DEFAULT_DISH,
        rentCents: bid,
        bidCents: bid,
        leaseEndMonth: state.month + BIDDING.leaseMonths,
        ...(state.stall?.fair ? { openedMonth: state.month } : {}),
      };
      return {
        ok: true,
        state: { ...base, stall, tender: null, cashCents: state.cashCents - setup },
        rewards: [{ size: 'big', reason: 'reward.wonStall' }],
      };
    }
  }
}

/** At the end of a three-year term the rent resets by the renewal rule in force that month. */
export function renewLease(stall: Stall | null, month: number): { stall: Stall | null; news: string | null } {
  if (!stall || stall.fair || month < stall.leaseEndMonth) return { stall, news: null };
  const assessed = rentFor(stall.centre, yearOf(month));
  const rentCents = renewalRentCents(stall.rentCents, assessed, month);
  return {
    stall: { ...stall, rentCents, bidCents: rentCents, leaseEndMonth: month + BIDDING.leaseMonths },
    news: rentCents < stall.rentCents ? 'news.leaseRenewedLower' : rentCents > stall.rentCents ? 'news.leaseRenewedHigher' : 'news.leaseRenewed',
  };
}
