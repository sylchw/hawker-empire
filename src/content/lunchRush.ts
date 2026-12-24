/** Lunch Rush numbers. Marked est. in game_design.md unless noted. */
export const RUSH = {
  baseMs: 20_000,
  relaxedMs: 30_000,
  fastRecipeExtraMs: 3_000,
  lastOrdersMs: 5_000,
  lockMs: 400,
  quickHandsLockMs: 100,
  minTapGapMs: 80,
  platesNormal: 3,
  platesRelaxed: 2,
  bigOrderOneIn: 8,
  bigOrderTaps: 3,
  helperEvery: 10,
  fireStreak: 20,
  /** Orders drawn per rush: more than 30 s of taps 80 ms apart could use, plus helper serves. */
  orderCount: 480,
  maxTaps: 400,
  /** Points per right tap, in halves, from this streak upwards. */
  streakHalves: [
    [0, 2],
    [5, 3],
    [10, 4],
    [20, 6],
  ],
  /** Stars from points, in halves. */
  oneStarHalves: 40,
  twoStarHalves: 120,
  threeStarHalves: 220,
  perfectMinServed: 20,
  perfectBonusPct: 10,
  /** Share of usual pay by points, in halves. Straight lines between; flat from 250 points. */
  payCurveHalves: [
    [0, 0],
    [40, 50],
    [80, 70],
    [150, 100],
    [220, 125],
    [340, 155],
    [500, 175],
  ],
  delegatePct: 50,
  relaxedCapPct: 100,
  /** Usual pay is 12% of a normal month's profit for the whole business, in tenths of a percent, plus 2.5 points per upgrade. */
  usualPayTenths: 120,
  upgradeTenths: 25,
  /** A month's profit below this counts as this much when working out usual pay. */
  minBasisCents: 20_000,
  /** Months between offers by run age in years: every 3 to 5 for three years, 5 to 7 until ten, then 7 to 11. */
  cadence: [
    { untilYear: 3, min: 3, max: 5 },
    { untilYear: 10, min: 5, max: 7 },
    { untilYear: 1000, min: 7, max: 11 },
  ],
  /** Events that stop an offer while pending or active: the sick cook, and the quiet months of docs/events.md. */
  blockedEvents: ['cookSick', 'covid2020', 'covid2021', 'seafoodCut2021'],
  scenes: ['officeLunch', 'nightMarket', 'festivalEve', 'coachParty'],
  /** One special customer joins each rush, somewhere in this stretch of the queue. */
  specialFirst: 4,
  specialSpread: 10,
  specials: ['uncle', 'tourist', 'writer'] as const,
  /** Fussy Uncle: a right plate earns extra halves; a wrong one costs halves and a longer lock. */
  uncleBonusHalves: 2,
  uncleLossHalves: 2,
  uncleLockFactor: 2,
  /** Tourist: always a big order, and a bonus when it is done. */
  touristBonusHalves: 4,
  /** Food Writer: points for serving them count double; a clean serve adds fame, a wrong plate costs reputation. */
  writerFactor: 2,
  writerBuzz: 8,
  writerReputation: -1,
  /** No rush pays more than twice the usual amount. */
  maxPayPct: 200,
} as const;

export type SpecialCustomer = (typeof RUSH.specials)[number];

/** Names of a dish's three plates, in position order. */
export const PLATE_NAMES: Readonly<Record<string, readonly [string, string, string]>> = {
  chickenRice: ['rush.plate.chickenRice.0', 'rush.plate.chickenRice.1', 'rush.plate.chickenRice.2'],
  hokkienMee: ['rush.plate.hokkienMee.0', 'rush.plate.hokkienMee.1', 'rush.plate.hokkienMee.2'],
  laksa: ['rush.plate.laksa.0', 'rush.plate.laksa.1', 'rush.plate.laksa.2'],
  charKwayTeow: ['rush.plate.charKwayTeow.0', 'rush.plate.charKwayTeow.1', 'rush.plate.charKwayTeow.2'],
  bakChorMee: ['rush.plate.bakChorMee.0', 'rush.plate.bakChorMee.1', 'rush.plate.bakChorMee.2'],
  rotiPrata: ['rush.plate.rotiPrata.0', 'rush.plate.rotiPrata.1', 'rush.plate.rotiPrata.2'],
  nasiLemak: ['rush.plate.nasiLemak.0', 'rush.plate.nasiLemak.1', 'rush.plate.nasiLemak.2'],
  satay: ['rush.plate.satay.0', 'rush.plate.satay.1', 'rush.plate.satay.2'],
  kopiToast: ['rush.plate.kopiToast.0', 'rush.plate.kopiToast.1', 'rush.plate.kopiToast.2'],
  wantonMee: ['rush.plate.wantonMee.0', 'rush.plate.wantonMee.1', 'rush.plate.wantonMee.2'],
  carrotCake: ['rush.plate.carrotCake.0', 'rush.plate.carrotCake.1', 'rush.plate.carrotCake.2'],
  fishSoup: ['rush.plate.fishSoup.0', 'rush.plate.fishSoup.1', 'rush.plate.fishSoup.2'],
  nasiBiryani: ['rush.plate.nasiBiryani.0', 'rush.plate.nasiBiryani.1', 'rush.plate.nasiBiryani.2'],
  meeRebus: ['rush.plate.meeRebus.0', 'rush.plate.meeRebus.1', 'rush.plate.meeRebus.2'],
  yongTauFoo: ['rush.plate.yongTauFoo.0', 'rush.plate.yongTauFoo.1', 'rush.plate.yongTauFoo.2'],
};

export const plateSpriteName = (dish: string, plate: number): string => `rush-${dish}-${plate}`;
