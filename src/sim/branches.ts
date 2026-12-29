import { CENTRES } from '../content/centres';
import { OUTLETS, SECOND_STALL as S, UNITS } from '../content/growth';
import { CITIES, OVERSEAS, type City } from '../content/overseas';
import { hashText } from './intmath';
import { PRICE_LEVEL } from '../content/eras';
import { DEFAULT_OFFER } from '../content/offer';
import type { ActionResult } from './actions';
import { setupCostCents } from './bidding';
import { yearOf } from './calendar';
import { computeLedger, rentFor } from './ledger';
import { divRound, lookup } from './intmath';
import { modifiersAt } from './events';
import { monthDemand } from './month';
import { brandReputation, kitchenIngredientPct, kitchenQualityLift } from './kitchen';
import { seedStream, Stream } from './rng';
import { BASELINE_ASSISTANT } from '../content/hiring';
import { monthlyWageCents, type Assistant } from './staff';
import { trickBonus } from './tricks';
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
  readonly kind?: 'coffeeShop' | 'foodCourt' | 'outlet' | 'overseas';
  /** Overseas: the city, and the name it knows you by, separate from home. */
  readonly city?: string;
  readonly localReputation?: number;
  /** A franchised outlet: the franchisee runs it and pays you a royalty. */
  readonly franchise?: true;
}

/** Standing orders: what managers do without asking, once there is a unit to manage. */
export interface StandingOrders {
  /** Lunch Rush offers go to the staff. */
  readonly rushToStaff: boolean;
  /** Random cards are answered with their first, safest choice. */
  readonly cardsToManager: boolean;
  /** Managers keep the menu price at the dish's going rate. */
  readonly priceToRate?: boolean;
  /** Managers raise cleaning when the stall slips and ease off when it shines. */
  readonly keepClean?: boolean;
  /** Managers sign a new year-long supply deal when the old one ends. */
  readonly renewDeals?: boolean;
  /** Managers pick the first trick offered. */
  readonly pickTricks?: boolean;
}

export const ORDER_KEYS = ['rushToStaff', 'cardsToManager', 'priceToRate', 'keepClean', 'renewDeals', 'pickTricks'] as const;

export const NO_ORDERS: StandingOrders = { rushToStaff: false, cardsToManager: false };

/** Business stage: 2 for one stall, 3 with a second stall, 4 once a coffee shop or food court opens. */
export function stageOf(state: GameState): number {
  const b = state.branches ?? [];
  if (b.some((x) => x.kind === 'overseas')) return 7;
  if (b.some((x) => x.kind === 'outlet')) return 6;
  if (state.kitchen) return 5;
  if (b.some((x) => x.kind)) return 4;
  if (b.length > 0) return 3;
  return state.stall && !state.stall.fair ? 2 : 1;
}

/** Why a coffee shop or food court unit cannot open, or null when it can. */
export function unitBlocker(state: GameState, centre: string): string | null {
  const c = CENTRES.find((x) => x.id === centre);
  if (!c || (c.kind !== 'coffeeShop' && c.kind !== 'foodCourt')) return 'bad-centre';
  const b = state.branches ?? [];
  if (b.filter((x) => !x.kind).length + 1 < S.maxStalls) return 'need-two-stalls';
  if (b.some((x) => x.centre === centre)) return 'already-open';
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
    const orders = Object.fromEntries(ORDER_KEYS.map((k) => [k, action.orders[k] === true])) as unknown as StandingOrders;
    return { ok: true, state: { ...state, orders }, rewards: [] };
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
    kind: c.kind as 'coffeeShop' | 'foodCourt',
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
    reputation: b.kind === 'overseas' ? (b.localReputation ?? OVERSEAS.startReputation) : brandReputation(state),
    priceCents: b.city ? divRound(state.priceCents * cityOf(b.city).pricePct, 100) : state.priceCents,
  };
  const customers = new Stream(seedStream(`${state.seed}/branch/${b.centre}/${state.month}`, 'customers'));
  // Events that change demand, like a haze or a recession, reach every site.
  const d = monthDemand(site, customers, modifiersAt(state.events, state.month).demandPct);
  const held = b.franchise ? OUTLETS.franchiseQualityPct : divRound(Math.min(100, awayQualityPct(b) + kitchenQualityLift(state) + trickBonus(state, 'branchQualityPct')) * overseasPct(state, b), 100);
  const plates = d ? divRound(d.sold * held, 100) : 0;
  const year = yearOf(state.month);
  const helper = monthlyWageCents(BASELINE_ASSISTANT.id, year);
  // A hawker branch has the cook in charge and a helper; a unit has a manager and a helper on a work permit.
  const staff = b.kind ? divRound(UNITS.managerWageCents * lookup(PRICE_LEVEL, year), 100) + divRound(helper * UNITS.helperWagePct, 100) : monthlyWageCents(b.cook.id, year) + helper;
  const city = b.city ? cityOf(b.city) : null;
  const staffCut = divRound(staff * (100 - trickBonus(state, 'branchWagePct')), 100);
  const ledger = computeLedger({ year, plates, priceCents: site.priceCents, rentCents: b.rentCents, staffWagesCents: city ? divRound(staffCut * city.pricePct, 100) : staffCut, ingredientCostPct: divRound(divRound(kitchenIngredientPct(state) * (city?.supplierPct ?? 100), 100) * (100 - trickBonus(state, 'branchIngredientPct')), 100), utilityCostPct: city?.pricePct ?? 100 });
  const commission = divRound(ledger.revenueCents * (CENTRES.find((c) => c.id === b.centre)?.commissionPct ?? 0), 100);
  // A franchise's costs are the franchisee's; you receive the royalty.
  if (b.franchise) return { centre: b.centre, dish: b.dish, plates, revenueCents: ledger.revenueCents, profitCents: divRound(ledger.revenueCents * OUTLETS.royaltyPct, 100) };
  // Overseas takings and costs are in local money; the profit comes home at this year's rate.
  if (city) {
    const fx = currencyPct(state, city.id);
    return { centre: b.centre, dish: b.dish, plates, revenueCents: divRound(ledger.revenueCents * fx, 100), profitCents: divRound(ledger.profitCents * fx, 100) };
  }
  return { centre: b.centre, dish: b.dish, plates, revenueCents: ledger.revenueCents, profitCents: ledger.profitCents - commission };
}

/** Why a branded outlet cannot open, or null when it can. */
export function outletBlocker(state: GameState, centre: string, franchise: boolean): string | null {
  const c = CENTRES.find((x) => x.id === centre);
  if (!c || c.kind !== 'outlet') return 'bad-centre';
  const b = state.branches ?? [];
  if (!state.kitchen) return 'need-kitchen';
  if (b.filter((x) => x.kind === 'coffeeShop' || x.kind === 'foodCourt').length < OUTLETS.minManagedUnits) return 'need-two-managers';
  if (state.reputation < OUTLETS.minReputation) return 'need-name';
  if (b.some((x) => x.centre === centre)) return 'already-open';
  if (b.filter((x) => x.kind === 'outlet').length >= OUTLETS.maxOutlets) return 'site-limit';
  if (!franchise && state.cashCents < OUTLETS.setupCents) return 'not-enough-cash';
  return null;
}

export type OutletAction = { readonly type: 'openOutlet'; readonly centre: string; readonly franchise: boolean };

/** Opens a company-run outlet, or signs a franchisee who pays a fee up front. */
export function openOutlet(state: GameState, action: OutletAction): ActionResult {
  const blocked = outletBlocker(state, action.centre, action.franchise);
  if (blocked) return { ok: false, error: blocked };
  const branch: Branch = {
    centre: action.centre,
    dish: state.stall!.dish,
    rentCents: action.franchise ? 0 : rentFor(action.centre, yearOf(state.month)),
    openedMonth: state.month,
    leaseEndMonth: state.month + S.leaseMonths,
    cook: { id: BASELINE_ASSISTANT.id, hiredMonth: state.month, fatigue: 0, loyalty: 70, warned: false },
    kind: 'outlet',
    ...(action.franchise ? { franchise: true as const } : {}),
  };
  const cash = action.franchise ? OUTLETS.franchiseFeeCents : -OUTLETS.setupCents;
  return {
    ok: true,
    state: { ...state, cashCents: state.cashCents + cash, branches: [...(state.branches ?? []), branch] },
    rewards: [{ size: 'big', reason: action.franchise ? 'reward.franchise' : 'reward.outlet' }],
  };
}

export const cityOf = (id: string): City => CITIES.find((c) => c.id === id)!;

/** This year's exchange rate for a city's money, 100 = as at home; it swings each year within the city's range. */
export function currencyPct(state: GameState, city: string): number {
  const c = cityOf(city);
  return 100 - c.swingPct + (hashText(`${state.seed}/fx/${city}/${yearOf(state.month)}`) % (2 * c.swingPct + 1));
}

/** How a city takes the dish, times what survives the distance, less drift when only part of the spice mix is shipped. */
export function overseasPct(state: GameState, b: Branch): number {
  if (!b.city) return 100;
  const c = cityOf(b.city);
  const mix = (state.kitchen?.sharePct ?? 0) >= 100 ? 100 : OVERSEAS.partialMixPct;
  return divRound(divRound((c.tastes[b.dish] ?? 95) * c.distancePct, 100) * mix, 100);
}

/** Why a city cannot open, or null when it can. */
export function overseasBlocker(state: GameState, city: string): string | null {
  const c = CITIES.find((x) => x.id === city);
  if (!c || yearOf(state.month) < c.fromYear) return 'bad-city';
  if (!state.kitchen) return 'need-kitchen';
  if (!(state.branches ?? []).some((b) => b.kind === 'outlet')) return 'need-outlet';
  if (state.reputation < OVERSEAS.minReputation) return 'need-name';
  if ((state.branches ?? []).some((b) => b.city === city && b.centre === c.centre)) return 'already-open';
  if (state.cashCents < c.setupCents) return 'not-enough-cash';
  return null;
}

export type OverseasAction = { readonly type: 'openOverseas'; readonly city: string };

function overseasBranch(state: GameState, city: string, centre: string): Branch {
  return {
    centre,
    dish: state.stall!.dish,
    rentCents: rentFor(centre, yearOf(state.month)),
    openedMonth: state.month,
    leaseEndMonth: state.month + S.leaseMonths,
    cook: { id: BASELINE_ASSISTANT.id, hiredMonth: state.month, fatigue: 0, loyalty: 70, warned: false },
    kind: 'overseas',
    city,
    localReputation: OVERSEAS.startReputation,
  };
}

export function openOverseas(state: GameState, action: OverseasAction): ActionResult {
  const blocked = overseasBlocker(state, action.city);
  if (blocked) return { ok: false, error: blocked };
  const c = cityOf(action.city);
  return {
    ok: true,
    state: { ...state, cashCents: state.cashCents - c.setupCents, branches: [...(state.branches ?? []), overseasBranch(state, c.id, c.centre)] },
    rewards: [{ size: 'big', reason: 'reward.overseas' }],
  };
}

/** The R28 trap: a quiet suburban mall abroad, signed in a hurry. */
export function signSuburbMall(state: GameState): GameState {
  const t = OVERSEAS.trap;
  if (!state.stall || (state.branches ?? []).some((b) => b.centre === t.centre)) return state;
  return { ...state, cashCents: state.cashCents - t.setupCents, branches: [...(state.branches ?? []), overseasBranch(state, t.city, t.centre)] };
}

/** Each overseas city's own name grows toward your brand, a little each month. */
export function stepOverseas(state: GameState): readonly Branch[] {
  return (state.branches ?? []).map((b) => {
    if (b.kind !== 'overseas') return b;
    const now = b.localReputation ?? OVERSEAS.startReputation;
    const target = Math.min(state.reputation, 85);
    return { ...b, localReputation: now < target ? Math.min(target, now + OVERSEAS.reputationStep + trickBonus(state, 'localRepGain')) : now > target ? now - 1 : now };
  });
}
