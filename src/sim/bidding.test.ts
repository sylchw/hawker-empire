import { describe, expect, it } from 'vitest';
import { BIDDING } from '../content/bidding';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { breakEvenPlates, centreOffers, renewalRentCents, resolveBid } from './bidding';
import { monthIndex } from './calendar';
import { seedStream, Stream } from './rng';
import { withBaselineAssistant } from './staff';
import { newGame as freshGame, type GameState } from './state';

const newGame = (...a: Parameters<typeof freshGame>): GameState => withBaselineAssistant(freshGame(...a));

const noStall = (seed: string): GameState => ({ ...newGame('2015', seed), stall: null });
const cushioned = (s: GameState): GameState => ({ ...s, cashCents: s.cashCents + 3_000_000 });
const ok = (s: GameState, a: Parameters<typeof applyAction>[1]) => {
  const r = applyAction(s, a);
  if (!r.ok) throw new Error(r.error);
  return r;
};

describe('stall bidding', () => {
  it('shows three centres with assessed rent, footfall and last winning bid', () => {
    const offers = centreOffers(monthIndex(2015, 1));
    expect(offers).toHaveLength(3);
    for (const o of offers) {
      expect(o.assessedRentCents).toBeGreaterThan(0);
      expect(o.footfall).toBeGreaterThan(0);
      expect(o.lastWinningBidCents).toBeGreaterThan(0);
    }
    expect(offers.find((o) => o.centre === 'estateMarket')?.assessedRentCents).toBe(125_000);
  });

  it('opens envelopes from lowest to highest and the highest bid wins', () => {
    const offer = centreOffers(monthIndex(2015, 1))[0]!;
    for (let i = 0; i < 200; i++) {
      const r = resolveBid(offer, 0, offer.assessedRentCents, new Stream(seedStream(`env-${i}`, 'rivals')));
      const cents = r.envelopes.map((e) => e.cents);
      expect([...cents].sort((a, b) => a - b)).toEqual(cents);
      const top = r.envelopes[r.envelopes.length - 1]!;
      expect(r.won).toBe(top.bidder === 'player');
      expect(r.marginCents).toBeGreaterThanOrEqual(0);
    }
  });

  it('lets the player try again at another centre after losing', () => {
    let s = ok(noStall('again'), { type: 'openTender' }).state;
    const low = s.tender!.centres[0]!;
    s = ok(s, { type: 'placeBid', centre: low.centre, bidCents: low.assessedRentCents * BIDDING.minBidPct / 100 }).state;
    expect(s.lastBid?.won).toBe(false);
    expect(s.stall).toBeNull();
    expect(applyAction(s, { type: 'placeBid', centre: low.centre, bidCents: low.assessedRentCents }).ok).toBe(false);
    const other = s.tender!.centres[1]!;
    s = ok(s, { type: 'placeBid', centre: other.centre, bidCents: other.lastWinningBidCents * 3 }).state;
    expect(s.lastBid?.won).toBe(true);
    expect(s.stall?.centre).toBe(other.centre);
    expect(s.tender).toBeNull();
  });

  it('allows overbidding, charges the bid as rent and pays set-up once', () => {
    const start = noStall('over');
    const offer = centreOffers(start.month).find((o) => o.centre === 'estateMarket')!;
    const bid = offer.assessedRentCents * 4;
    const r = ok(ok(start, { type: 'openTender' }).state, { type: 'placeBid', centre: 'estateMarket', bidCents: bid });
    expect(r.rewards.map((x) => x.size)).toEqual(['big']);
    expect(r.state.stall?.rentCents).toBe(bid);
    expect(r.state.cashCents).toBeLessThan(start.cashCents);
    const after = playMonth(r.state).state;
    expect(after.lastReport?.ledger.rentCents).toBe(bid);
  });

  it('keeps an overbid for the whole three-year term, then renews by the rule of the day', () => {
    const start = { ...{ ...newGame('2015', 'term'), cashCents: 100_000_000 }, events: { ...newGame('2015', 'term').events, deck: [], nextRandomMonth: 1_000_000 } };
    let s = ok(ok({ ...start, stall: null }, { type: 'openTender' }).state, { type: 'placeBid', centre: 'estateMarket', bidCents: 400_000 }).state;
    const won = s.month;
    const rents: number[] = [];
    for (let i = 0; i < 40; i++) {
      s = playMonth(s).state;
      rents.push(s.lastReport!.ledger.rentCents);
    }
    expect(rents.slice(0, 36).every((r) => r === 400_000)).toBe(true);
    expect(rents[36]).toBe(125_000);
    expect(s.stall?.leaseEndMonth).toBe(won + 72);
    expect(s.events.news.some((n) => n.text === 'news.leaseRenewedLower')).toBe(true);
  });

  it('applies the half-gap renewal rule from November 2024', () => {
    expect(renewalRentCents(400_000, 125_000, monthIndex(2024, 10))).toBe(125_000);
    expect(renewalRentCents(400_000, 125_000, monthIndex(2024, 11))).toBe(262_500);
    expect(renewalRentCents(100_000, 125_000, monthIndex(2025, 1))).toBe(125_000);
  });

  it('makes the risk visible as a break-even plate count', () => {
    const m = monthIndex(2015, 1);
    const fair = breakEvenPlates(125_000, 360, m);
    const high = breakEvenPlates(400_000, 360, m);
    expect(high).toBeGreaterThan(fair + 1_000);
  });

  it('refuses bids outside the limits or without money for set-up', () => {
    const s = ok(noStall('limits'), { type: 'openTender' }).state;
    expect(applyAction(s, { type: 'placeBid', centre: 'estateMarket', bidCents: 1 }).ok).toBe(false);
    expect(applyAction({ ...s, cashCents: 100 }, { type: 'placeBid', centre: 'estateMarket', bidCents: 200_000 })).toEqual({ ok: false, error: 'cannot-afford-setup' });
    expect(applyAction(s, { type: 'placeBid', centre: 'nowhere', bidCents: 200_000 }).ok).toBe(false);
  });

  it('makes overbidding costly over the term', () => {
    const play = (bidPct: number) => {
      const results: number[] = [];
      for (let i = 0; i < 100; i++) {
        let s = ok(cushioned(noStall(`risk-${i}`)), { type: 'openTender' }).state;
        const offer = s.tender!.centres.find((o) => o.centre === 'estateMarket')!;
        s = ok(s, { type: 'placeBid', centre: 'estateMarket', bidCents: Math.round((offer.lastWinningBidCents * bidPct) / 10_000) * 100 }).state;
        if (!s.stall) continue;
        for (let m = 0; m < 24 && !s.finished; m++) s = playMonth(s).state;
        results.push(s.closed ? -1 : s.cashCents);
      }
      return results;
    };
    const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
    const fair = play(130);
    const wild = play(300);
    expect(median(wild)).toBeLessThan(median(fair) - 1_000_000);
    const p10 = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 10)]!;
    expect(p10(wild)).toBeLessThan(p10(fair) - 1_000_000);
  });
});
