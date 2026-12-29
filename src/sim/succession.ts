import { PRICE_LEVEL } from '../content/eras';
import { SUCCESSION, SUCCESSORS, type SuccessorDef, type SuccessorKind } from '../content/successors';
import type { ActionResult } from './actions';
import { yearOf } from './calendar';
import { divRound, lookup } from './intmath';
import { startMonthOf } from './opening';
import type { GameState } from './state';

export interface SuccessionState {
  /** Month the current cook took charge. */
  readonly since: number;
  readonly successor: SuccessorKind | null;
  readonly preparing: { readonly kind: SuccessorKind; readonly readyMonth: number } | null;
  readonly handovers: number;
}

export type SuccessionAction = { readonly type: 'prepareSuccessor'; readonly kind: SuccessorKind } | { readonly type: 'handOver'; readonly keep: readonly string[] };

export const successionOf = (s: GameState): SuccessionState => s.succession ?? { since: startMonthOf(s), successor: null, preparing: null, handovers: 0 };

const defOf = (kind: SuccessorKind | null): SuccessorDef | null => (kind ? SUCCESSORS.find((d) => d.kind === kind)! : null);

/** Whole years the current cook has been in charge. */
export const yearsInCharge = (s: GameState): number => Math.floor((s.month - successionOf(s).since) / 12);

/** Plates lost to the cook's age, in percent. */
export function tiredPct(s: GameState): number {
  const over = yearsInCharge(s) - (successionOf(s).successor ? SUCCESSION.successorTiresAfterYears : SUCCESSION.tiresAfterYears);
  return over <= 0 ? 0 : Math.min(SUCCESSION.tiredMaxPct, over * SUCCESSION.tiredPctPerYear);
}

export const successionCapacityPct = (s: GameState): number => 100 - tiredPct(s) + (defOf(successionOf(s).successor)?.capacityPct ?? 0);
export const successionQualityPct = (s: GameState): number => 100 + (defOf(successionOf(s).successor)?.qualityPct ?? 0);
export function successionDemandPct(s: GameState): number {
  const d = defOf(successionOf(s).successor);
  if (!d) return 100;
  return 100 + d.demandPct + (yearOf(s.month) >= SUCCESSION.modernFromYear ? d.modernDemandPct : 0);
}

export const prepareCostCents = (s: GameState): number => divRound(SUCCESSION.prepareCents * lookup(PRICE_LEVEL, yearOf(s.month)), 100);

export function prepareBlocker(s: GameState): string | null {
  if (!s.stall || s.stall.fair) return 'no-stall';
  if (successionOf(s).preparing) return 'already-preparing';
  if (yearsInCharge(s) < SUCCESSION.prepareAfterYears) return 'too-soon';
  if (s.cashCents < prepareCostCents(s)) return 'not-enough-cash';
  return null;
}

export function applySuccession(state: GameState, action: SuccessionAction): ActionResult {
  const now = successionOf(state);
  if (action.type === 'prepareSuccessor') {
    if (!SUCCESSORS.some((d) => d.kind === action.kind)) return { ok: false, error: 'bad-successor' };
    const blocked = prepareBlocker(state);
    if (blocked) return { ok: false, error: blocked };
    const succession = { ...now, preparing: { kind: action.kind, readyMonth: state.month + SUCCESSION.prepareMonths } };
    return { ok: true, state: { ...state, cashCents: state.cashCents - prepareCostCents(state), succession }, rewards: [] };
  }
  const p = now.preparing;
  if (!p || state.month < p.readyMonth) return { ok: false, error: 'not-ready' };
  const keep = [...new Set(action.keep)];
  if (keep.length > SUCCESSION.keepTricks || keep.some((id) => !state.tricks.owned.some((o) => o.id === id))) return { ok: false, error: 'bad-keep' };
  const owned = state.tricks.owned.filter((o) => keep.includes(o.id));
  return {
    ok: true,
    state: {
      ...state,
      tricks: { ...state.tricks, owned },
      crew: { ...state.crew, ownerFatigue: 0 },
      succession: { since: state.month, successor: p.kind, preparing: null, handovers: now.handovers + 1 },
    },
    rewards: [{ size: 'big', reason: 'reward.handover' }],
  };
}
