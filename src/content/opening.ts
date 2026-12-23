export const OPENING = {
  dishes: ['chickenRice', 'charKwayTeow'] as const,
  /** The weekend community fair, before the player has a stall. */
  fairCentre: 'quietNewTown',
  fairMonths: 2,
  /** Demand at the fair, and at weekend markets after it ends while still without a stall. */
  fairDemandPct: 70,
  afterFairDemandPct: 35,
  /** A new stall has no name yet: demand by months since it opened. */
  nameCurve: [[0, 40], [3, 55], [6, 70], [12, 88], [18, 100]] as readonly (readonly [number, number])[],
  /** Months the M1 run lasts before the summary. */
  runMonths: 24,
  /** Guided hints by months since the start; the tab each one points to. */
  guide: [
    { month: 0, tab: 'menu', text: 'Your stall is open at the community fair. Set your price on the Menu tab, then press 1× to start the day.' },
    { month: 1, tab: 'menu', text: 'Time for the tasters. On the Menu tab, split your effort and taste your dish.' },
    { month: 2, tab: 'stall', text: 'The fair is ending. Bid for a stall of your own, and watch your three order tickets.' },
  ],
} as const;
