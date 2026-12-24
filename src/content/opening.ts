export const OPENING = {
  dishes: ['chickenRice', 'charKwayTeow', 'hokkienMee', 'laksa', 'bakChorMee', 'rotiPrata', 'nasiLemak', 'satay', 'kopiToast', 'wantonMee', 'carrotCake', 'fishSoup', 'nasiBiryani', 'meeRebus', 'yongTauFoo'] as const,
  /** The weekend community fair, before the player has a stall. */
  fairCentre: 'quietNewTown',
  fairMonths: 2,
  /** Practice Lunch Rush at the end of the first month; pays nothing. */
  practiceMs: 10_000,
  /** Demand at the fair, and at weekend markets after it ends while still without a stall. */
  fairDemandPct: 60,
  afterFairDemandPct: 15,
  /** A new stall has no name yet: demand by months since it opened. */
  nameCurve: [[0, 35], [3, 50], [6, 66], [12, 86], [18, 100]] as readonly (readonly [number, number])[],
  /** Months before the two-years-in card; the M1 balance bands use this length. */
  runMonths: 24,
  /** Fair month in which the order tickets first show, matching the guide tip below. */
  ticketsFrom: 1,
  /** Guided hints by months since the start; the tab each one points to. */
  guide: [
    { month: 0, tab: 'menu', text: 'Your stall is open at the community fair. Set your price on the Menu tab, then press 1× to start the day.' },
    { month: 1, tab: 'menu', text: 'Your order tickets are up top, and the first is nearly done. Next, on the Menu tab, split your effort and tap Taste it.' },
    { month: 2, tab: 'stall', text: 'The fair is ending. Bid for a stall of your own.' },
  ],
} as const;
