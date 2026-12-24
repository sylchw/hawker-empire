import { CENTRES } from '../content/centres';
import { DISHES, SIDES } from '../content/dishes';
import { PRICE_LEVEL } from '../content/eras';
import { AREAS, CROWD_SHIFT, RECIPE, TASTERS, TWISTS, type Area, type Crowd, type Direction, type Taster } from '../content/recipe';
import type { EffortSplit } from '../content/types';
import { yearOf } from './calendar';
import { clamp, divRound, lookup, mulPct } from './intmath';
import type { RewardMoment } from './rewards';
import type { GameState } from './state';

export interface TasterVerdict {
  readonly taster: string;
  readonly scoreTenths: number;
  /** The area this taster says to change (or keep, when there is nothing to fault). */
  readonly area: Area;
  readonly direction: Direction;
  /** An area they liked, only when it is close to ideal. */
  readonly praise: Area | null;
}

export interface Tasting {
  readonly verdicts: readonly TasterVerdict[];
  /** Average of the tasters, in tenths of a point out of ten. */
  readonly scoreTenths: number;
  /** The area furthest from ideal, or null when the balance is right. */
  readonly weakest: Area | null;
  /** Side id when it is one of the dish's perfect pairings. */
  readonly pairing: string | null;
  readonly crowd: Crowd | null;
}

export interface RecipeProject {
  readonly dish: string;
  readonly twist: string | null;
  readonly split: EffortSplit;
  readonly side: string | null;
  /** Tastings so far; the first is not a refine. */
  readonly tastings: number;
  readonly lastMonth: number;
  readonly tasting: Tasting;
}

export interface LaunchedRecipe {
  readonly dish: string;
  readonly twist: string | null;
  readonly split: EffortSplit;
  readonly side: string | null;
  readonly scoreTenths: number;
  readonly pairing: string | null;
  readonly month: number;
}

export interface RecipeState {
  readonly project: RecipeProject | null;
  readonly launched: LaunchedRecipe | null;
  /** `dish:side` ids found in this run. */
  readonly pairingsFound: readonly string[];
}

export const newRecipeState = (): RecipeState => ({ project: null, launched: null, pairingsFound: [] });

export type RecipeAction =
  | { readonly type: 'recipeStart'; readonly dish: string; readonly twist: string | null; readonly split: EffortSplit; readonly side: string | null }
  | { readonly type: 'recipeRefine'; readonly split: EffortSplit; readonly side: string | null }
  | { readonly type: 'recipeLaunch' }
  | { readonly type: 'recipeDrop' };

export type RecipeResult =
  | { readonly ok: true; readonly state: GameState; readonly rewards: readonly RewardMoment[] }
  | { readonly ok: false; readonly error: string };

export const pairingId = (dish: string, side: string): string => `${dish}:${side}`;

/** Dishes the player can work on: those with three perfect pairings built out. */
/** Every dish can be developed; pairings may still be missing for some. */
export const recipeDishes = (): readonly string[] => DISHES.map((d) => d.id);

export function crowdAt(state: GameState): Crowd | null {
  const centre = state.stall ? CENTRES.find((c) => c.id === state.stall?.centre) : undefined;
  return centre ? centre.crowd : null;
}

function shifted(base: EffortSplit, delta: EffortSplit): EffortSplit {
  const v = AREAS.map((a) => base[a] + delta[a]);
  let deficit = 0;
  for (let i = 0; i < v.length; i++) {
    if (v[i]! < 0) {
      deficit -= v[i]!;
      v[i] = 0;
    }
  }
  while (deficit > 0) {
    let at = 0;
    for (let i = 1; i < v.length; i++) if (v[i]! > v[at]!) at = i;
    v[at] = v[at]! - 1;
    deficit--;
  }
  return { technique: v[0]!, ingredients: v[1]!, speed: v[2]!, value: v[3]! };
}

/** The balance tasters want: the dish's own, moved by the crowd and the twist. Adds up to 10. */
export function idealFor(dishId: string, crowd: Crowd | null, twistId: string | null): EffortSplit {
  const dish = DISHES.find((d) => d.id === dishId);
  if (!dish) throw new Error(`unknown dish ${dishId}`);
  let ideal = dish.idealSplit;
  if (crowd) ideal = shifted(ideal, CROWD_SHIFT[crowd]);
  const twist = twistId ? TWISTS.find((t) => t.id === twistId) : undefined;
  return twist ? shifted(ideal, twist.shift) : ideal;
}

export const splitTotal = (s: EffortSplit): number => s.technique + s.ingredients + s.speed + s.value;

export function validSplit(s: EffortSplit): boolean {
  return AREAS.every((a) => Number.isSafeInteger(s[a]) && s[a] >= 0 && s[a] <= 10) && splitTotal(s) === 10;
}

function verdictFor(taster: Taster, ideal: EffortSplit, split: EffortSplit, bonusTenths: number): TasterVerdict {
  let weighted = 0;
  let worst: Area = taster.weights.technique >= taster.weights.ingredients ? 'technique' : 'ingredients';
  let worstScore = 0;
  for (const a of AREAS) {
    const gap = Math.abs(split[a] - ideal[a]);
    const w = gap * taster.weights[a];
    weighted += w;
    if (w > worstScore) {
      worstScore = w;
      worst = a;
    }
  }
  const scoreTenths = clamp(RECIPE.baseMaxTenths - RECIPE.penaltyPerWeightedGap * weighted + bonusTenths, 0, 100);
  if (worstScore === 0) {
    const favourite = AREAS.reduce((best, a) => (taster.weights[a] > taster.weights[best] ? a : best), AREAS[0]!);
    return { taster: taster.id, scoreTenths, area: favourite, direction: 'keep', praise: null };
  }
  const direction: Direction = split[worst] < ideal[worst] ? 'more' : 'less';
  let praise: Area | null = null;
  let best = 2;
  for (const a of AREAS) {
    const gap = Math.abs(split[a] - ideal[a]);
    if (a !== worst && gap < best) {
      best = gap;
      praise = a;
    }
  }
  return { taster: taster.id, scoreTenths, area: worst, direction, praise };
}

export function weakestArea(ideal: EffortSplit, split: EffortSplit): Area | null {
  let weakest: Area | null = null;
  let most = 0;
  for (const a of AREAS) {
    const gap = Math.abs(split[a] - ideal[a]);
    if (gap > most) {
      most = gap;
      weakest = a;
    }
  }
  return weakest;
}

export function polishTenths(refines: number): number {
  return RECIPE.polishTenths.slice(0, refines).reduce((sum, t) => sum + t, 0);
}

/** Scores a recipe with three tasters. `refines` is how many refines came before this tasting. */
export function taste(dishId: string, crowd: Crowd | null, twist: string | null, split: EffortSplit, side: string | null, refines: number): Tasting {
  const ideal = idealFor(dishId, crowd, twist);
  const bonus = (twist ? RECIPE.twistBonusTenths : 0) + polishTenths(refines);
  const verdicts = TASTERS.map((t) => verdictFor(t, ideal, split, bonus));
  const dish = DISHES.find((d) => d.id === dishId);
  const pairing = side !== null && dish !== undefined && dish.pairings.includes(side) ? side : null;
  return {
    verdicts,
    scoreTenths: divRound(verdicts.reduce((sum, v) => sum + v.scoreTenths, 0), verdicts.length),
    weakest: weakestArea(ideal, split),
    pairing,
    crowd,
  };
}

export function trialCostCents(state: GameState, refines: number, side: string | null): number {
  const sideCents = side ? (SIDES.find((s) => s.id === side)?.costCents ?? 0) * RECIPE.sidePlates : 0;
  const stepped = mulPct(RECIPE.trialCostCents + sideCents, 100 + RECIPE.refineCostStepPct * refines);
  return mulPct(stepped, lookup(PRICE_LEVEL, yearOf(state.month)));
}

function sideOk(side: string | null): boolean {
  return side === null || SIDES.some((s) => s.id === side);
}

function withTasting(state: GameState, project: RecipeProject, spent: number): RecipeResult {
  const found = project.tasting.pairing !== null ? pairingId(project.dish, project.tasting.pairing) : null;
  const isNew = found !== null && !state.recipe.pairingsFound.includes(found);
  const rewards: RewardMoment[] = [];
  if (project.tastings === 1) rewards.push({ size: 'medium', reason: 'reward.dishScore' });
  if (isNew) rewards.push({ size: 'small', reason: 'reward.pairingFound' });
  return {
    ok: true,
    state: {
      ...state,
      cashCents: state.cashCents - spent,
      knowHow: state.knowHow + RECIPE.knowHowPerTasting,
      recipe: { ...state.recipe, project, pairingsFound: isNew ? [...state.recipe.pairingsFound, found] : state.recipe.pairingsFound },
    },
    rewards,
  };
}

export function applyRecipeAction(state: GameState, action: RecipeAction): RecipeResult {
  const { project } = state.recipe;
  switch (action.type) {
    case 'recipeStart': {
      if (project) return { ok: false, error: 'project-open' };
      if (!recipeDishes().includes(action.dish)) return { ok: false, error: 'bad-dish' };
      if (action.twist !== null && !TWISTS.some((t) => t.id === action.twist && t.dish === action.dish)) return { ok: false, error: 'bad-twist' };
      if (!validSplit(action.split)) return { ok: false, error: 'bad-split' };
      if (!sideOk(action.side)) return { ok: false, error: 'bad-side' };
      const cost = trialCostCents(state, 0, action.side);
      if (state.cashCents < cost) return { ok: false, error: 'no-cash' };
      const tasting = taste(action.dish, crowdAt(state), action.twist, action.split, action.side, 0);
      const next: RecipeProject = { dish: action.dish, twist: action.twist, split: action.split, side: action.side, tastings: 1, lastMonth: state.month, tasting };
      return withTasting(state, next, cost);
    }
    case 'recipeRefine': {
      if (!project) return { ok: false, error: 'no-project' };
      const refines = project.tastings - 1;
      if (refines >= RECIPE.maxRefines) return { ok: false, error: 'fully-refined' };
      if (project.lastMonth >= state.month) return { ok: false, error: 'wait-a-month' };
      if (!validSplit(action.split)) return { ok: false, error: 'bad-split' };
      if (!sideOk(action.side)) return { ok: false, error: 'bad-side' };
      const cost = trialCostCents(state, refines + 1, action.side);
      if (state.cashCents < cost) return { ok: false, error: 'no-cash' };
      const tasting = taste(project.dish, crowdAt(state), project.twist, action.split, action.side, refines + 1);
      const next: RecipeProject = { ...project, split: action.split, side: action.side, tastings: project.tastings + 1, lastMonth: state.month, tasting };
      return withTasting(state, next, cost);
    }
    case 'recipeLaunch': {
      if (!project) return { ok: false, error: 'no-project' };
      const launched: LaunchedRecipe = {
        dish: project.dish,
        twist: project.twist,
        split: project.split,
        side: project.side,
        scoreTenths: project.tasting.scoreTenths,
        pairing: project.tasting.pairing,
        month: state.month,
      };
      return {
        ok: true,
        state: {
          ...state,
          knowHow: state.knowHow + divRound(launched.scoreTenths, 10),
          stall: state.stall ? { ...state.stall, dish: project.dish } : state.stall,
          recipe: { ...state.recipe, project: null, launched },
        },
        rewards: [],
      };
    }
    case 'recipeDrop':
      if (!project) return { ok: false, error: 'no-project' };
      return { ok: true, state: { ...state, recipe: { ...state.recipe, project: null } }, rewards: [] };
  }
}

/** The dish quality factor, as a percentage: 100 until a recipe is launched. */
export function recipeQualityPct(state: GameState): number {
  const r = state.recipe.launched;
  if (!r) return 100;
  const base = lookup(RECIPE.qualityCurve, r.scoreTenths);
  return r.pairing !== null ? mulPct(base, RECIPE.pairingAppealPct) : base;
}
