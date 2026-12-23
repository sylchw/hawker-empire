export const BIDDING = {
  leaseMonths: 36,
  /** First month the half-gap renewal rule applies. */
  halfGapFrom: { year: 2024, month: 11 },
  minRivalBidders: 2,
  maxRivalBidders: 5,
  /** Rival bids as a percentage of the centre's last winning bid. */
  rivalBidLowPct: 55,
  rivalBidHighPct: 125,
  /** Bids below this share of assessed rent are refused. */
  minBidPct: 20,
  maxBidPct: 1000,
  /** Fit-out and equipment for a new stall at price level 100. */
  setupCents: 1_040_000,
} as const;
