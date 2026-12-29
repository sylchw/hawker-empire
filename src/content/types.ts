import type { SituationId } from './situations';

export type TextKey = string;
export type Level3 = 'low' | 'medium' | 'high';
export type Pace = 'fast' | 'medium' | 'slow';

export interface YearMonth {
  readonly year: number;
  readonly month: number;
}

export interface Era {
  readonly id: string;
  readonly name: TextKey;
  readonly fromYear: number;
  readonly toYear: number;
}

/** Price level, 2025 = 100, by year. Straight lines between points. */
export type PriceCurve = readonly (readonly [year: number, level: number])[];

export interface Ingredient {
  readonly id: string;
  readonly name: TextKey;
}

export interface EffortSplit {
  readonly technique: number;
  readonly ingredients: number;
  readonly speed: number;
  readonly value: number;
}

export interface Side {
  readonly id: string;
  readonly name: TextKey;
  readonly costCents: number;
}

export interface Dish {
  readonly id: string;
  readonly name: TextKey;
  readonly exposure: readonly string[];
  readonly pace: Pace;
  /** What customers expect to pay for this dish, as a percentage of the going plate rate. */
  readonly pricePct: number;
  readonly skill: Level3;
  readonly canBeHalal: boolean;
  readonly idealSplit: EffortSplit;
  /** Exactly three side ids, or none until the dish is built out. */
  readonly pairings: readonly string[];
  readonly fromYear: number;
}

export interface Supplier {
  readonly id: string;
  readonly name: TextKey;
  readonly kind: 'wetMarket' | 'wholesaler' | 'importer';
  readonly pricePct: number;
  readonly qualityPct: number;
  readonly reliabilityPct: number;
  readonly crisisReliabilityPct: number;
}

export interface Trait {
  readonly id: string;
  readonly name: TextKey;
  readonly description: TextKey;
}

export interface StaffCandidate {
  readonly id: string;
  readonly name: TextKey;
  readonly skill: number;
  readonly speed: number;
  readonly stamina: number;
  readonly loyalty: number;
  readonly trait: string;
  /** Monthly wage at price level 100. */
  readonly wageCents: number;
}

export interface Centre {
  readonly id: string;
  readonly name: TextKey;
  readonly crowd: 'office' | 'estate' | 'tourist' | 'mixed';
  readonly footfall: number;
  /** At price level 100; rent has its own curve in M2. */
  readonly assessedRentCents: number;
  readonly lastWinningBidCents: number;
  readonly fromYear: number;
  /** Hawker centre unless set; coffee shops and food courts come at the two-stall limit. */
  readonly kind?: 'coffeeShop' | 'foodCourt' | 'outlet' | 'overseas';
  /** Share of takings the landlord keeps, for food courts. */
  readonly commissionPct?: number;
}

export interface Rival {
  readonly id: string;
  readonly name: TextKey;
  readonly type: 'priceFighter' | 'oldMaster' | 'trendChaser' | 'chain';
  readonly appeal: number;
  readonly pricePct: number;
  readonly fromYear: number;
  /** Not there at the start; opens during a run, like a former assistant's stall. */
  readonly later?: boolean;
}

export type EffectTarget = 'demandPct' | 'ingredientCostPct' | 'utilityCostPct' | 'rentCents' | 'cashCents' | 'reputation' | 'fame';

export interface Effect {
  readonly target: EffectTarget;
  readonly amount: number;
  /** Months after the choice before the effect starts. */
  readonly startOffset: number;
  readonly months: number;
}

export interface Choice {
  readonly id: string;
  readonly text: TextKey;
  readonly result: TextKey;
  readonly effects: readonly Effect[];
  readonly returns?: { readonly event: string; readonly minMonths: number; readonly maxMonths: number };
  /** Changes the menu price once, when chosen. */
  readonly priceDeltaCents?: number;
}

/** Business stage for event filtering; later stages arrive with growth. */
export type Stage = 'fair' | 'stall';

export interface EventDef {
  readonly id: string;
  /** The number in docs/events.md, e.g. "37" or "R5". */
  readonly ref: string;
  readonly kind: 'scheduled' | 'random' | 'return';
  readonly title: TextKey;
  /** Scheduled events: the real date. */
  readonly date?: YearMonth;
  /** Random events: years the card may be drawn. */
  readonly years?: { readonly from: number; readonly to: number };
  /** Random events: business stages the card may be drawn in; all stages when absent. */
  readonly stages?: readonly Stage[];
  /** Random events: drawn only after this earlier choice was made. */
  readonly after?: { readonly event: string; readonly choice?: string };
  /** Random events: drawn only once the business reaches this stage (2 one stall to 7 overseas). */
  readonly minStage?: number;
  /** Only for a business with at least this reputation. */
  readonly minReputation?: number;
  /** Random events: drawn only while the business has a franchise. */
  readonly needsFranchise?: true;
  /** Random events: never drawn after this earlier choice was made. */
  readonly notAfter?: { readonly event: string; readonly choice?: string };
  readonly situations: readonly SituationId[];
  readonly warning: TextKey;
  readonly warningMonths: number;
  readonly texts: readonly TextKey[];
  readonly choices: readonly Choice[];
  readonly status: 'sourced' | 'check';
  readonly source?: string;
  readonly historyNote?: TextKey;
  /** Return events: the earlier choice that brings this one back. */
  readonly recalls?: { readonly event: string; readonly choice: string };
  /** Only stalls cooking one of these dishes see the event. */
  readonly dishes?: readonly string[];
}

export interface SourceRef {
  readonly key: string;
  readonly title: string;
  readonly url: string;
}
