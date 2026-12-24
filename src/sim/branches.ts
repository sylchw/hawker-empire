import { CENTRES } from '../content/centres';
import { SECOND_STALL as S } from '../content/growth';
import { DEFAULT_OFFER } from '../content/offer';
import type { ActionResult } from './actions';
import { setupCostCents } from './bidding';
import { yearOf } from './calendar';
import { computeLedger, rentFor } from './ledger';
import { divRound } from './intmath';
import { monthDemand } from './month';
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
  if (1 + branchesOf(state).length >= S.maxStalls) return 'stall-limit';
  const a = state.crew.assistant;
  if (!a || (a.trained ?? 0) < S.trustedTrained || a.loyalty < S.trustedLoyalty) return 'no-trusted-cook';
  if (state.negativeMonths > 0 || (state.profitStreak ?? 0) < S.steadyMonths) return 'not-steady';
  if (centre !== undefined && !CENTRES.some((c) => c.id === centre)) return 'bad-centre';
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
export const awayQualityPct = (b: Branch): number => S.awayQualityPct + (b.cook.trained ?? 0) * S.qualityPerTraining;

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
  };
  const customers = new Stream(seedStream(`${state.seed}/branch/${b.centre}/${state.month}`, 'customers'));
  const d = monthDemand(site, customers);
  const plates = d ? divRound(d.sold * awayQualityPct(b), 100) : 0;
  const ledger = computeLedger({
    year: yearOf(state.month),
    plates,
    priceCents: state.priceCents,
    rentCents: b.rentCents,
    // The cook in charge, plus a helper at the usual assistant wage.
    staffWagesCents: monthlyWageCents(b.cook.id, yearOf(state.month)) + monthlyWageCents(BASELINE_ASSISTANT.id, yearOf(state.month)),
    ingredientCostPct: 100,
    utilityCostPct: 100,
  });
  return { centre: b.centre, dish: b.dish, plates, revenueCents: ledger.revenueCents, profitCents: ledger.profitCents };
}
