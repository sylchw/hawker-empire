import { CENTRES } from '../content/centres';
import { SECOND_STALL as S, UNITS } from '../content/growth';
import { PRICE_LEVEL } from '../content/eras';
import { DEFAULT_OFFER } from '../content/offer';
import type { ActionResult } from './actions';
import { setupCostCents } from './bidding';
import { yearOf } from './calendar';
import { computeLedger, rentFor } from './ledger';
import { divRound, lookup } from './intmath';
import { monthDemand } from './month';
import { brandReputation, kitchenIngredientPct, kitchenQualityLift } from './kitchen';
import { seedStream, Stream } from './rng';
import { BASELINE_ASSISTANT } from '../content/hiring';
import { monthlyWageCents, type Assistant } from './staff';
import type { GameState, Stall } from './state';

/** A second stall, run by the trusted cook who moved there. */
export interface Branch {
  readonly centre: string;
  readonly dish: string;
  readonly rentCents: number;
  readonly openedMonth: number;
  readonly leaseEndMonth: number;
  readonly cook: Assistant;
  /** Coffee shop and food court units are run by a hired manager. */
  readonly kind?: 'coffeeShop' | 'foodCourt';
}

/** Standing orders: what managers do without asking, once there is a unit to manage. */
export interface StandingOrders {
  /** Lunch Rush offers go to the staff. */
  readonly rushToStaff: boolean;
  /** Random cards are answered with their first, safest choice. */
  readonly cardsToManager: boolean;
}

export const NO_ORDERS: StandingOrders = { rushToStaff: false, cardsToManager: false };

/** Business stage: 2 for one stall, 3 with a second stall, 4 once a coffee shop or food court opens. */
export function stageOf(state: GameState): number {
  const b = state.branches ?? [];
  if (state.kitchen) return 5;
  if (b.some((x) => x.kind)) return 4;
  if (b.length > 0) return 3;
  return state.stall && !state.stall.fair ? 2 : 1;
}

/** Why a coffee shop or food court unit cannot open, or null when it can. */
export function unitBlocker(state: GameState, centre: string): string | null {
  const c = CENTRES.find((x) => x.id === centre);
  if (!c || !c.kind) return 'bad-centre';
  const b = state.branches ?? [];
  if (b.filter((x) => !x.kind).length + 1 < S.maxStalls) return 'need-two-stalls';
  if (1 + b.length >= UNITS.maxSites) return 'site-limit';
  if (state.cashCents < setupCostCents(state.month)) return 'not-enough-cash';
  return null;
}

export type UnitAction =
  | { readonly type: 'openUnit'; readonly centre: string; readonly dish: string }
  | { readonly type: 'closeSite'; readonly centre: string }
  | { readonly type: 'setOrders'; readonly orders: StandingOrders };

export function applyUnit(state: GameState, action: UnitAction): ActionResult {
  if (action.type === 'closeSite') {
    const list = state.branches ?? [];
    if (!list.some((b) => b.centre === action.centre)) return { ok: false, error: 'no-site' };
    // Closing a site hands back the lease; the set-up money is gone.
    const i = list.findIndex((b) => b.centre === action.centre);
    return { ok: true, state: { ...state, branches: [...list.slice(0, i), ...list.slice(i + 1)] }, rewards: [] };
  }
  if (action.type === 'setOrders') {
    if (stageOf(state) < 4) return { ok: false, error: 'no-managers' };
    return { ok: true, state: { ...state, orders: { rushToStaff: action.orders.rushToStaff === true, cardsToManager: action.orders.cardsToManager === true } }, rewards: [] };
  }
  const blocked = unitBlocker(state, action.centre);
  if (blocked) return { ok: false, error: blocked };
  const c = CENTRES.find((x) => x.id === action.centre)!;
  const branch: Branch = {
    centre: c.id,
    dish: action.dish,
    rentCents: rentFor(c.id, yearOf(state.month)),
    openedMonth: state.month,
    leaseEndMonth: state.month + S.leaseMonths,
    cook: { id: BASELINE_ASSISTANT.id, hiredMonth: state.month, fatigue: 0, loyalty: 70, warned: false },
    kind: c.kind!,
  };
  return {
    ok: true,
    state: { ...state, cashCents: state.cashCents - setupCostCents(state.month), branches: [...(state.branches ?? []), branch] },
    rewards: [{ size: 'big', reason: 'reward.unit' }],
  };
}

/** One site's month, for the report. */
export interface SiteLine {
  readonly centre: string;
  readonly dish: string;
  readonly plates: number;
  readonly revenueCents: number;
  readonly profitCents: number;
}

const branchesOf = (state: GameState): readonly Branch[] => state.branches ?? [];

/** Why a second stall cannot open yet, or null when it can. */
export function secondStallBlocker(state: GameState, centre?: string): string | null {
  if (!state.stall || state.stall.fair) return 'no-stall';
  if (1 + branchesOf(state).filter((b) => !b.kind).length >= S.maxStalls) return 'stall-limit';
  const a = state.crew.assistant;
  if (!a || (a.trained ?? 0) < S.trustedTrained || a.loyalty < S.trustedLoyalty) return 'no-trusted-cook';
  if (state.negativeMonths > 0 || (state.profitStreak ?? 0) < S.steadyMonths) return 'not-steady';
  if (centre !== undefined && !CENTRES.some((c) => c.id === centre && !c.kind)) return 'bad-centre';
  if (state.cashCents < setupCostCents(state.month)) return 'not-enough-cash';
  return null;
}

export type BranchAction = { readonly type: 'openSecondStall'; readonly centre: string; readonly dish: string };

/** Opens the second stall: the trusted cook moves there, and the owner is back on their own at home. */
export function openSecondStall(state: GameState, action: BranchAction): ActionResult {
  const blocked = secondStallBlocker(state, action.centre);
  if (blocked) return { ok: false, error: blocked };
  const cook = state.crew.assistant!;
  const branch: Branch = {
    centre: action.centre,
    dish: action.dish,
    rentCents: rentFor(action.centre, yearOf(state.month)),
    openedMonth: state.month,
    leaseEndMonth: state.month + S.leaseMonths,
    cook,
  };
  return {
    ok: true,
    state: {
      ...state,
      cashCents: state.cashCents - setupCostCents(state.month),
      branches: [...branchesOf(state), branch],
      crew: { ...state.crew, assistant: null },
      staffWagesCents: 0,
    },
    rewards: [{ size: 'big', reason: 'reward.secondStall' }],
  };
}

/** Quality at a stall the owner is not at: it slips, and a better-trained cook holds more of it. */
export const awayQualityPct = (b: Branch): number => (b.kind ? UNITS.managerQualityPct : S.awayQualityPct + (b.cook.trained ?? 0) * S.qualityPerTraining);

/** Plays one month at a branch, with its own customers stream. */
export function branchMonth(state: GameState, b: Branch): SiteLine {
  const stall: Stall = { centre: b.centre, dish: b.dish, rentCents: b.rentCents, bidCents: b.rentCents, leaseEndMonth: b.leaseEndMonth, openedMonth: b.openedMonth };
  const site: GameState = {
    ...state,
    stall,
    offer: DEFAULT_OFFER,
    crew: { ...state.crew, assistant: { ...b.cook, fatigue: 0 }, ownerFatigue: 0 },
    tricks: { ...state.tricks, owned: [] },
    halal: false,
    reputation: brandReputation(state),
  };
  const customers = new Stream(seedStream(`${state.seed}/branch/${b.centre}/${state.month}`, 'customers'));
  const d = monthDemand(site, customers);
  const plates = d ? divRound(d.sold * Math.min(100, awayQualityPct(b) + kitchenQualityLift(state)), 100) : 0;
  const year = yearOf(state.month);
  const helper = monthlyWageCents(BASELINE_ASSISTANT.id, year);
  // A hawker branch has the cook in charge and a helper; a unit has a manager and a helper on a work permit.
  const staff = b.kind ? divRound(UNITS.managerWageCents * lookup(PRICE_LEVEL, year), 100) + divRound(helper * UNITS.helperWagePct, 100) : monthlyWageCents(b.cook.id, year) + helper;
  const ledger = computeLedger({ year, plates, priceCents: state.priceCents, rentCents: b.rentCents, staffWagesCents: staff, ingredientCostPct: kitchenIngredientPct(state), utilityCostPct: 100 });
  const commission = divRound(ledger.revenueCents * (CENTRES.find((c) => c.id === b.centre)?.commissionPct ?? 0), 100);
  return { centre: b.centre, dish: b.dish, plates, revenueCents: ledger.revenueCents, profitCents: ledger.profitCents - commission };
}
