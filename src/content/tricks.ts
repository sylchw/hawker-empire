import type { TextKey } from './types';

export type TrickHook = 'capacityPct' | 'qualityPct' | 'demandPct' | 'ingredientPct' | 'quietIngredientPct' | 'queueLimitPct' | 'tirePct';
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
}

export const TRICK_RULES = {
  slots: 3,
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
];

export const TRICK_STRINGS: Readonly<Record<string, string>> = {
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
  'reward.trickPicked': 'New trick of the trade',
};
