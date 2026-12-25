import type { TextKey } from './types';

export type TrickHook =
  | 'capacityPct'
  | 'qualityPct'
  | 'demandPct'
  | 'ingredientPct'
  | 'quietIngredientPct'
  | 'queueLimitPct'
  | 'tirePct'
  | 'priceTolerancePct'
  | 'hintMonths'
  | 'rivalPct'
  | 'perfectBuzz'
  | 'hygieneChange'
  | 'heartGain'
  | 'relationshipGain'
  | 'buzz'
  | 'branchQualityPct'
  | 'branchIngredientPct'
  | 'branchWagePct'
  | 'localRepGain';
type ByLevel = readonly [number, number, number];

export interface TrickDef {
  readonly id: string;
  readonly name: TextKey;
  /** Plain-words effect; {n} is the main number at the shown level. */
  readonly text: TextKey;
  /** Main number by level; it feeds `main`. */
  readonly values: ByLevel;
  readonly main: TrickHook;
  /** Fixed side effects, whole percentages. */
  readonly side?: Readonly<Partial<Record<TrickHook, number>>>;
  /** Main number doubles at tourist stalls. */
  readonly touristDouble?: true;
  /** Offered only once the business reaches this stage. */
  readonly minStage?: number;
}

export const TRICK_RULES = {
  slots: 3,
  /** One more slot for each stage from the second stall on, up to this. */
  maxSlots: 7,
  maxLevel: 3,
  offerSize: 3,
  /** One know-how point for this many plates sold. */
  platesPerKnowHow: 80,
  /** Know-how needed for the 1st, 2nd... pick; the last repeats. */
  thresholds: [120, 150, 200, 260, 330],
  /** A month counts as quiet when plates sold are below this share of capacity. */
  quietBelowPct: 85,
} as const;

export const TRICKS: readonly TrickDef[] = [
  { id: 'secretChilli', name: 'trick.secretChilli.name', text: 'trick.secretChilli.text', main: 'qualityPct', values: [8, 12, 16] },
  { id: 'secondWok', name: 'trick.secondWok.name', text: 'trick.secondWok.text', main: 'capacityPct', values: [10, 14, 18] },
  { id: 'quickHands', name: 'trick.quickHands.name', text: 'trick.quickHands.text', main: 'capacityPct', values: [10, 14, 18], side: { qualityPct: -3 } },
  { id: 'kopiQueue', name: 'trick.kopiQueue.name', text: 'trick.kopiQueue.text', main: 'queueLimitPct', values: [50, 65, 80] },
  { id: 'earlyMarket', name: 'trick.earlyMarket.name', text: 'trick.earlyMarket.text', main: 'ingredientPct', values: [5, 7, 9], side: { tirePct: 25 } },
  { id: 'handwrittenSign', name: 'trick.handwrittenSign.name', text: 'trick.handwrittenSign.text', main: 'demandPct', values: [4, 6, 8], touristDouble: true },
  { id: 'nightOwl', name: 'trick.nightOwl.name', text: 'trick.nightOwl.text', main: 'demandPct', values: [12, 15, 18], side: { tirePct: 25 } },
  { id: 'nothingWasted', name: 'trick.nothingWasted.name', text: 'trick.nothingWasted.text', main: 'quietIngredientPct', values: [10, 13, 16] },
  { id: 'oldRegulars', name: 'trick.oldRegulars.name', text: 'trick.oldRegulars.text', main: 'priceTolerancePct', values: [50, 60, 70] },
  { id: 'auntiesNetwork', name: 'trick.auntiesNetwork.name', text: 'trick.auntiesNetwork.text', main: 'hintMonths', values: [1, 2, 3] },
  { id: 'goodNeighbour', name: 'trick.goodNeighbour.name', text: 'trick.goodNeighbour.text', main: 'rivalPct', values: [4, 6, 8] },
  { id: 'steadyFlame', name: 'trick.steadyFlame.name', text: 'trick.steadyFlame.text', main: 'perfectBuzz', values: [10, 14, 18] },
  { id: 'cleanCounter', name: 'trick.cleanCounter.name', text: 'trick.cleanCounter.text', main: 'hygieneChange', values: [1, 2, 3] },
  { id: 'warmWelcome', name: 'trick.warmWelcome.name', text: 'trick.warmWelcome.text', main: 'heartGain', values: [2, 3, 4] },
  { id: 'marketFriend', name: 'trick.marketFriend.name', text: 'trick.marketFriend.text', main: 'relationshipGain', values: [1, 2, 3] },
  { id: 'socialSavvy', name: 'trick.socialSavvy.name', text: 'trick.socialSavvy.text', main: 'buzz', values: [1, 2, 3] },
  { id: 'trainingSchool', name: 'trick.trainingSchool.name', text: 'trick.trainingSchool.text', main: 'branchQualityPct', values: [4, 6, 8], minStage: 4 },
  { id: 'areaManager', name: 'trick.areaManager.name', text: 'trick.areaManager.text', main: 'branchWagePct', values: [6, 9, 12], minStage: 4 },
  { id: 'bottledSauce', name: 'trick.bottledSauce.name', text: 'trick.bottledSauce.text', main: 'branchIngredientPct', values: [4, 6, 8], minStage: 5 },
  { id: 'exportDesk', name: 'trick.exportDesk.name', text: 'trick.exportDesk.text', main: 'localRepGain', values: [1, 2, 3], minStage: 6 },
];

/** Which trick each one works best with, from docs/game_design.md section 5. */
export const TRICK_COMBOS: Readonly<Record<string, string>> = {
  secretChilli: 'oldRegulars',
  secondWok: 'quickHands',
  quickHands: 'secondWok',
  kopiQueue: 'socialSavvy',
  earlyMarket: 'auntiesNetwork',
  handwrittenSign: 'steadyFlame',
  nightOwl: 'kopiQueue',
  nothingWasted: 'earlyMarket',
  oldRegulars: 'secretChilli',
  auntiesNetwork: 'earlyMarket',
  goodNeighbour: 'marketFriend',
  steadyFlame: 'secondWok',
  cleanCounter: 'steadyFlame',
  warmWelcome: 'oldRegulars',
  marketFriend: 'auntiesNetwork',
  socialSavvy: 'kopiQueue',
  trainingSchool: 'areaManager',
  areaManager: 'trainingSchool',
  bottledSauce: 'secretChilli',
  exportDesk: 'bottledSauce',
};

export const TRICK_STRINGS: Readonly<Record<string, string>> = {
  'trick.trainingSchool.name': 'Training school',
  'trick.trainingSchool.text': 'Your other sites keep {n}% more of your quality.',
  'trick.areaManager.name': 'Trusted area manager',
  'trick.areaManager.text': 'Staff at your other sites cost {n}% less.',
  'trick.bottledSauce.name': 'Bottled signature sauce',
  'trick.bottledSauce.text': 'Ingredients at your other sites cost {n}% less.',
  'trick.exportDesk.name': 'Export desk',
  'trick.exportDesk.text': 'Each overseas city learns your name {n} faster a month.',
  'trick.secretChilli.name': 'Secret chilli',
  'trick.secretChilli.text': 'Your dish gains {n}% appeal.',
  'trick.secondWok.name': 'Second wok',
  'trick.secondWok.text': 'You cook {n}% more plates a day. In a Lunch Rush, your first wrong plate keeps the streak.',
  'trick.quickHands.name': 'Quick hands',
  'trick.quickHands.text': 'You cook {n}% more plates a day, but quality drops 3%. In a Lunch Rush, a wrong plate locks for 0.1 seconds.',
  'trick.kopiQueue.name': 'Kopi for the queue',
  'trick.kopiQueue.text': 'The queue can reach {n}% over capacity before people leave.',
  'trick.earlyMarket.name': 'Early market run',
  'trick.earlyMarket.text': 'Ingredients cost {n}% less, but staff tire faster.',
  'trick.handwrittenSign.name': 'Handwritten sign',
  'trick.handwrittenSign.text': '{n}% more customers, double at tourist spots.',
  'trick.nightOwl.name': 'Night owl',
  'trick.nightOwl.text': '{n}% more customers, but staff tire faster.',
  'trick.nothingWasted.name': 'Nothing wasted',
  'trick.nothingWasted.text': 'Ingredients cost {n}% less in quiet months.',
  'trick.oldRegulars.name': 'Old regulars',
  'trick.oldRegulars.text': 'Customers mind a high price {n}% less.',
  'trick.auntiesNetwork.name': 'Auntie\u2019s network',
  'trick.auntiesNetwork.text': 'News of what is coming reaches you {n} month earlier.',
  'trick.goodNeighbour.name': 'Good neighbour',
  'trick.goodNeighbour.text': 'Rivals go easy on you: their pull is {n}% weaker.',
  'trick.steadyFlame.name': 'Steady flame',
  'trick.steadyFlame.text': 'A Perfect Lunch Rush adds {n} buzz.',
  'trick.cleanCounter.name': 'Clean counter',
  'trick.cleanCounter.text': 'Cleanliness rises {n} more each month.',
  'trick.warmWelcome.name': 'Warm welcome',
  'trick.warmWelcome.text': 'Regulars warm to you {n} heart faster each month.',
  'trick.marketFriend.name': 'Market friend',
  'trick.marketFriend.text': 'Your main supplier\u2019s goodwill grows {n} faster each month.',
  'trick.socialSavvy.name': 'Social savvy',
  'trick.socialSavvy.text': 'Your name spreads online: {n} buzz each month.',
  'reward.trickPicked': 'New trick of the trade',
};
