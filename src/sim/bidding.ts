import { BIDDING } from '../content/bidding';
import { HAWKER_CENTRES as CENTRES } from '../content/centres';
import { COSTS } from '../content/costs';
import { PRICE_LEVEL } from '../content/eras';
import { monthIndex, yearOf } from './calendar';
import { divRound, lookup } from './intmath';
import { rentFor } from './ledger';
import type { Stream } from './rng';

export interface Envelope {
  /** 'player' or a rival bidder number. */
  readonly bidder: 'player' | number;
  readonly cents: number;
}

export interface BidResult {
  readonly centre: string;
  readonly month: number;
  readonly playerCents: number;
  /** Lowest first, so they can be opened in order. */
  readonly envelopes: readonly Envelope[];
  readonly won: boolean;
  /** Gap to the winning bid when the player lost; gap to the runner-up when the player won. */
  readonly marginCents: number;
}

export interface CentreOffer {
  readonly centre: string;
  readonly footfall: number;
  readonly assessedRentCents: number;
  readonly lastWinningBidCents: number;
}

export interface Tender {
  readonly month: number;
  readonly centres: readonly CentreOffer[];
  readonly triedCentres: readonly string[];
}

const ratio = (year: number) => lookup(PRICE_LEVEL, year);

/** Last winning bids are kept at 2025 level in content and moved with the rent curve. */
export function centreOffers(month: number): CentreOffer[] {
  const year = yearOf(month);
  return CENTRES.filter((c) => c.fromYear <= year).map((c) => {
    const assessed = rentFor(c.id, year);
    return {
      centre: c.id,
      footfall: c.footfall,
      assessedRentCents: assessed,
      lastWinningBidCents: divRound(c.lastWinningBidCents * assessed, c.assessedRentCents),
    };
  });
}

export function openTender(month: number): Tender {
  return { month, centres: centreOffers(month), triedCentres: [] };
}

export function bidLimits(offer: CentreOffer): { min: number; max: number } {
  return {
    min: divRound(offer.assessedRentCents * BIDDING.minBidPct, 100),
    max: divRound(offer.assessedRentCents * BIDDING.maxBidPct, 100),
  };
}

export function rivalBids(offer: CentreOffer, rng: Stream): number[] {
  const n = rng.between(BIDDING.minRivalBidders, BIDDING.maxRivalBidders);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const pct = rng.between(BIDDING.rivalBidLowPct, BIDDING.rivalBidHighPct);
    out.push(divRound(divRound(offer.lastWinningBidCents * pct, 100), 100) * 100);
  }
  return out;
}

/** Highest bid wins; a tie goes to the rival, since their envelope was in first. */
export function resolveBid(offer: CentreOffer, month: number, playerCents: number, rng: Stream): BidResult {
  const rivals = rivalBids(offer, rng);
  const envelopes: Envelope[] = [{ bidder: 'player' as const, cents: playerCents }, ...rivals.map((cents, i) => ({ bidder: i + 1, cents }))].sort(
    (a, b) => a.cents - b.cents || (a.bidder === 'player' ? 1 : 0) - (b.bidder === 'player' ? 1 : 0),
  );
  const best = rivals.length > 0 ? Math.max(...rivals) : 0;
  const won = playerCents > best;
  return { centre: offer.centre, month, playerCents, envelopes, won, marginCents: won ? playerCents - best : best - playerCents };
}

/** Set-up cost a winning bid would charge now: a new stall pays it, moving from the fair counts as new. */
export function setupDueCents(state: { readonly month: number; readonly stall: { readonly fair?: true } | null }): number {
  return state.stall && !state.stall.fair ? 0 : setupCostCents(state.month);
}

export function setupCostCents(month: number): number {
  return divRound(BIDDING.setupCents * ratio(yearOf(month)), 100);
}

/** Rent for the next term after a lease ends. */
export function renewalRentCents(bidCents: number, assessedCents: number, month: number): number {
  if (bidCents <= assessedCents) return assessedCents;
  const halfGap = month >= monthIndex(BIDDING.halfGapFrom.year, BIDDING.halfGapFrom.month);
  return halfGap ? assessedCents + divRound(bidCents - assessedCents, 2) : assessedCents;
}

/** Plates a month needed to cover costs and family living at the going price, with no staff. */
export function breakEvenPlates(rentCents: number, priceCents: number, month: number): number {
  const level = ratio(yearOf(month));
  const at = (c: number) => divRound(c * level, 100);
  const fixed = rentCents + at(COSTS.utilityFixedCents) + at(COSTS.serviceCents) + at(COSTS.otherCents) + at(COSTS.familyLivingCents);
  const margin = priceCents - at(COSTS.ingredientPerPlateCents) - at(COSTS.utilityPerPlateCents);
  return margin > 0 ? divRound(fixed, margin) : Number.MAX_SAFE_INTEGER;
}
