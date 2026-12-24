/** Delivery apps, cashless payment and community vouchers. Dates follow docs/events.md; sizes are design estimates. */
export const DELIVERY = {
  /** Delivery apps reach hawkers from this year. */
  fromYear: 2016,
  /** Extra orders through the apps in a normal month, and while dine-in is stopped. */
  normalBoostPct: 10,
  dineInStopBoostPct: 70,
  /** The app keeps about a quarter of delivery takings, but app prices run higher, so the net cost is this share. */
  commissionPct: 12,
  /** Events that stop dine-in. */
  dineInStopEvents: ['covid2020', 'covid2021', 'seafoodCut2021'],
  /** Cashless payment from June 2020: a set-up cost, then a little faster service. */
  cashlessFrom: { year: 2020, month: 6 },
  cashlessSetupCents: 15_000,
  cashlessDemandPct: 2,
  /** The June 2026 vouchers can only be spent at stalls that take cashless payment. */
  voucherEvent: 'vouchers2026',
} as const;
