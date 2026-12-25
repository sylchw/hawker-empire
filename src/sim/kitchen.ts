import { PRICE_LEVEL } from '../content/eras';
import { KITCHEN } from '../content/growth';
import type { ActionResult } from './actions';
import { yearOf } from './calendar';
import { clamp, divRound, lookup } from './intmath';
import type { GameState } from './state';

export interface KitchenState {
  /** Share of the other sites' food cooked centrally, 0, 50 or 100. */
  readonly sharePct: number;
  /** Reputation points the other sites lose because the food tastes different from the original stall. */
  readonly tasteGap: number;
}

const sites = (s: GameState) => (s.stall && !s.stall.fair ? 1 : 0) + (s.branches ?? []).length;

export const kitchenBlocker = (s: GameState): string | null =>
  s.kitchen ? 'already-open' : sites(s) < KITCHEN.minSites ? 'need-four-sites' : s.cashCents < KITCHEN.setupCents ? 'not-enough-cash' : null;

/** Ingredient cost at the other sites, 100 = normal. */
export const kitchenIngredientPct = (s: GameState): number => 100 - divRound(KITCHEN.ingredientCutPct * (s.kitchen?.sharePct ?? 0), 100);

/** Extra quality points the kitchen gives a site run by someone else. */
export const kitchenQualityLift = (s: GameState): number => divRound(KITCHEN.qualityLiftPct * (s.kitchen?.sharePct ?? 0), 100);

/** Reputation the other sites trade on: the brand, less the taste gap; the original stall keeps the full name. */
export const brandReputation = (s: GameState): number => clamp(s.reputation - (s.kitchen?.tasteGap ?? 0), 0, 100);

export const kitchenCostCents = (s: GameState): number => (s.kitchen ? divRound(KITCHEN.monthlyCents * lookup(PRICE_LEVEL, yearOf(s.month)), 100) : 0);

export function stepKitchen(k: KitchenState | null | undefined): KitchenState | null {
  if (!k) return null;
  const change = k.sharePct > 0 ? Math.max(1, divRound(k.sharePct, 50)) : -1;
  return { ...k, tasteGap: clamp(k.tasteGap + change, 0, KITCHEN.tasteGapMax) };
}

export type KitchenAction = { readonly type: 'openKitchen' } | { readonly type: 'setKitchenShare'; readonly sharePct: number };

export function applyKitchen(state: GameState, action: KitchenAction): ActionResult {
  if (action.type === 'openKitchen') {
    const why = kitchenBlocker(state);
    if (why) return { ok: false, error: why };
    return { ok: true, state: { ...state, cashCents: state.cashCents - KITCHEN.setupCents, kitchen: { sharePct: 50, tasteGap: 0 } }, rewards: [{ size: 'big', reason: 'reward.kitchen' }] };
  }
  if (!state.kitchen) return { ok: false, error: 'no-kitchen' };
  if (!KITCHEN.shares.includes(action.sharePct)) return { ok: false, error: 'bad-share' };
  return { ok: true, state: { ...state, kitchen: { ...state.kitchen, sharePct: action.sharePct } }, rewards: [] };
}
