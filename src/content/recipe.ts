import type { Centre, EffortSplit, TextKey } from './types';

export type Area = keyof EffortSplit;
export type Direction = 'more' | 'less' | 'keep';
export type Crowd = Centre['crowd'];

export const AREAS: readonly Area[] = ['technique', 'ingredients', 'speed', 'value'];
export const DIRECTIONS: readonly Direction[] = ['more', 'less', 'keep'];

export interface Taster {
  readonly id: string;
  readonly name: TextKey;
  /** Weights add up to 8; the judge weighs every area the same. */
  readonly weights: EffortSplit;
}

export interface Twist {
  readonly id: string;
  readonly dish: string;
  readonly name: TextKey;
  /** Moves the dish's ideal balance; points that would go below zero come off the biggest area. */
  readonly shift: EffortSplit;
}

export const TASTERS: readonly Taster[] = [
  { id: 'aunty', name: 'taster.aunty', weights: { technique: 3, ingredients: 3, speed: 1, value: 1 } },
  { id: 'regular', name: 'taster.regular', weights: { technique: 1, ingredients: 1, speed: 3, value: 3 } },
  { id: 'judge', name: 'taster.judge', weights: { technique: 2, ingredients: 2, speed: 2, value: 2 } },
];

export const TWISTS: readonly Twist[] = [
  { id: 'roastedSkin', dish: 'chickenRice', name: 'twist.roastedSkin', shift: { technique: 1, ingredients: 0, speed: 0, value: -1 } },
  { id: 'gingerChilli', dish: 'chickenRice', name: 'twist.gingerChilli', shift: { technique: 0, ingredients: 1, speed: -1, value: 0 } },
  { id: 'drierWok', dish: 'charKwayTeow', name: 'twist.drierWok', shift: { technique: 1, ingredients: 0, speed: 0, value: -1 } },
  { id: 'extraCockles', dish: 'charKwayTeow', name: 'twist.extraCockles', shift: { technique: 0, ingredients: 1, speed: -1, value: 0 } },
  { id: 'prawnStock', dish: 'hokkienMee', name: 'twist.prawnStock', shift: { technique: 1, ingredients: 0, speed: 0, value: -1 } },
  { id: 'wetterNoodles', dish: 'hokkienMee', name: 'twist.wetterNoodles', shift: { technique: 0, ingredients: 1, speed: -1, value: 0 } },
  { id: 'thickerGravy', dish: 'laksa', name: 'twist.thickerGravy', shift: { technique: 0, ingredients: 1, speed: 0, value: -1 } },
  { id: 'moreLaksaLeaf', dish: 'laksa', name: 'twist.moreLaksaLeaf', shift: { technique: 1, ingredients: 0, speed: -1, value: 0 } },
  { id: 'dryTossed', dish: 'bakChorMee', name: 'twist.dryTossed', shift: { technique: 1, ingredients: 0, speed: 0, value: -1 } },
  { id: 'extraLiver', dish: 'bakChorMee', name: 'twist.extraLiver', shift: { technique: 0, ingredients: 1, speed: -1, value: 0 } },
  { id: 'crispier', dish: 'rotiPrata', name: 'twist.crispier', shift: { technique: 1, ingredients: 0, speed: -1, value: 0 } },
  { id: 'eggOnion', dish: 'rotiPrata', name: 'twist.eggOnion', shift: { technique: 0, ingredients: 1, speed: 0, value: -1 } },
  { id: 'fragrantRice', dish: 'nasiLemak', name: 'twist.fragrantRice', shift: { technique: 0, ingredients: 1, speed: 0, value: -1 } },
  { id: 'friedChicken', dish: 'nasiLemak', name: 'twist.friedChicken', shift: { technique: 1, ingredients: 0, speed: -1, value: 0 } },
  { id: 'charred', dish: 'satay', name: 'twist.charred', shift: { technique: 1, ingredients: 0, speed: -1, value: 0 } },
  { id: 'richerSauce', dish: 'satay', name: 'twist.richerSauce', shift: { technique: 0, ingredients: 1, speed: 0, value: -1 } },
  { id: 'thickKopi', dish: 'kopiToast', name: 'twist.thickKopi', shift: { technique: 1, ingredients: 0, speed: 0, value: -1 } },
  { id: 'homemadeKaya', dish: 'kopiToast', name: 'twist.homemadeKaya', shift: { technique: 0, ingredients: 1, speed: -1, value: 0 } },
  { id: 'extraWanton', dish: 'wantonMee', name: 'twist.extraWanton', shift: { technique: 0, ingredients: 1, speed: -1, value: 0 } },
  { id: 'blackSauce', dish: 'wantonMee', name: 'twist.blackSauce', shift: { technique: 1, ingredients: 0, speed: 0, value: -1 } },
  { id: 'blackCarrot', dish: 'carrotCake', name: 'twist.blackCarrot', shift: { technique: 1, ingredients: 0, speed: 0, value: -1 } },
  { id: 'extraEgg', dish: 'carrotCake', name: 'twist.extraEgg', shift: { technique: 0, ingredients: 1, speed: -1, value: 0 } },
  { id: 'milkyBroth', dish: 'fishSoup', name: 'twist.milkyBroth', shift: { technique: 1, ingredients: 0, speed: -1, value: 0 } },
  { id: 'friedFish', dish: 'fishSoup', name: 'twist.friedFish', shift: { technique: 0, ingredients: 1, speed: 0, value: -1 } },
  { id: 'dumBaked', dish: 'nasiBiryani', name: 'twist.dumBaked', shift: { technique: 1, ingredients: 0, speed: -1, value: 0 } },
  { id: 'chickenBiryani', dish: 'nasiBiryani', name: 'twist.chickenBiryani', shift: { technique: 0, ingredients: -1, speed: 0, value: 1 } },
  { id: 'moreBeef', dish: 'meeRebus', name: 'twist.moreBeef', shift: { technique: 0, ingredients: 1, speed: 0, value: -1 } },
  { id: 'spicierGravy', dish: 'meeRebus', name: 'twist.spicierGravy', shift: { technique: 1, ingredients: 0, speed: -1, value: 0 } },
  { id: 'laksaGravy', dish: 'yongTauFoo', name: 'twist.laksaGravy', shift: { technique: 1, ingredients: 0, speed: 0, value: -1 } },
  { id: 'drySauce', dish: 'yongTauFoo', name: 'twist.drySauce', shift: { technique: 0, ingredients: -1, speed: 0, value: 1 } },
];

/** How each crowd moves the ideal balance. Each shift adds up to zero. */
export const CROWD_SHIFT: Readonly<Record<Crowd, EffortSplit>> = {
  office: { technique: -1, ingredients: -1, speed: 2, value: 0 },
  estate: { technique: -1, ingredients: 0, speed: -1, value: 2 },
  tourist: { technique: 0, ingredients: 1, speed: -1, value: 0 },
  mixed: { technique: 0, ingredients: 0, speed: 0, value: 0 },
};

export const RECIPE = {
  /** Cost of one tasting at price level 100, before the side. */
  trialCostCents: 3_000,
  /** Plates of the side made for one tasting. */
  sidePlates: 10,
  /** Each refine costs this much more than the one before. */
  refineCostStepPct: 50,
  maxRefines: 4,
  /** Best score from the balance alone, in tenths of a point. */
  baseMaxTenths: 90,
  /** Tenths lost for each weighted point of imbalance. */
  penaltyPerWeightedGap: 5,
  twistBonusTenths: 4,
  /** Tenths added by the 1st, 2nd, 3rd and 4th refine: smaller each time. */
  polishTenths: [4, 3, 2, 1],
  pairingAppealPct: 108,
  knowHowPerTasting: 5,
  /** Average score in tenths to the dish's quality percentage; 70 is the neutral 100. */
  qualityCurve: [[0, 60], [50, 90], [70, 100], [90, 115], [100, 125]] as readonly (readonly [number, number])[],
  /** Milliseconds after the tasting that each reveal step lands; the last waits a beat. */
  revealMs: [600, 1600, 3400, 4200],
} as const;

export const reasonKeys = {
  praise: (area: Area, dish?: string): TextKey => (dish ? `recipe.praise.${dish}.${area}` : `recipe.praise.${area}`),
  complaint: (area: Area, direction: Exclude<Direction, 'keep'>): TextKey => `recipe.complaint.${area}.${direction}`,
  keep: (area: Area): TextKey => `recipe.keep.${area}`,
};

/** Every text key a taster's reason can use, with the area it names. */
export const REASON_AREA: Readonly<Record<TextKey, Area>> = Object.fromEntries(
  AREAS.flatMap((a) => [
    [reasonKeys.praise(a), a],
    [reasonKeys.complaint(a, 'more'), a],
    [reasonKeys.complaint(a, 'less'), a],
    [reasonKeys.keep(a), a],
  ]),
);
