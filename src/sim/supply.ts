import { SUPPLIERS, SUPPLY } from '../content/suppliers';
import type { Supplier } from '../content/types';
import type { ActionResult } from './actions';
import { clamp, divRound, hashText } from './intmath';
import type { GameState } from './state';

export interface SupplyState {
  readonly main: string;
  readonly backup: string | null;
  /** Relationship 0 to 100 with each supplier, by id. */
  readonly relationship: Readonly<Record<string, number>>;
}

/** This month's supply: share of ingredients missing, and whether a backup filled it. */
export interface SupplyNote {
  readonly short: boolean;
  readonly covered: boolean;
  readonly shortage: boolean;
}

export const newSupply = (): SupplyState => ({ main: SUPPLY.startMain, backup: null, relationship: {} });

export function supplierById(id: string): Supplier {
  const s = SUPPLIERS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown supplier ${id}`);
  return s;
}

const supplyOf = (state: GameState): SupplyState => state.supply ?? newSupply();

/** True while an event that squeezes supply is running. */
export function inShortage(state: GameState): boolean {
  const ids = SUPPLY.shortageEvents as readonly string[];
  return state.events.active.some((a) => ids.includes(a.eventId) && a.fromMonth <= state.month && state.month < a.toMonth);
}

/** Chance in percent that this supplier delivers in full this month. */
export function reliabilityPct(state: GameState, id: string): number {
  const s = supplierById(id);
  const rel = supplyOf(state).relationship[id] ?? 0;
  const shortage = inShortage(state);
  const base = shortage ? s.crisisReliabilityPct : s.reliabilityPct;
  const friendship = s.kind === 'wetMarket' ? divRound(rel * SUPPLY.friendshipPer10, 10) : 0;
  const loyal = shortage && rel >= SUPPLY.loyalAt ? SUPPLY.loyalBonus : 0;
  return clamp(base + friendship + loyal, 0, 100);
}

export function supplyNote(state: GameState): SupplyNote {
  const sup = supplyOf(state);
  const roll = (who: string) => hashText(`${state.seed}/supply/${who}/${state.month}`) % 100;
  const short = roll('main') >= reliabilityPct(state, sup.main);
  const covered = short && sup.backup !== null && roll('backup') < reliabilityPct(state, sup.backup);
  return { short, covered, shortage: inShortage(state) };
}

/** Plates the stall can still sell after a short delivery nobody covered, 100 = all. */
export const supplyDemandPct = (n: SupplyNote): number => (n.short && !n.covered ? 100 - SUPPLY.shortPct : 100);

/** Ingredient cost against normal: the main supplier's price, plus the backup's top-up when it fills a gap. */
export function supplyCostPct(state: GameState, n: SupplyNote): number {
  const sup = supplyOf(state);
  const main = supplierById(sup.main).pricePct;
  if (!n.covered || !sup.backup) return main;
  const backup = supplierById(sup.backup).pricePct + SUPPLY.backupPremiumPct;
  return main + divRound((backup - main) * SUPPLY.shortPct, 100);
}

export const supplyQualityPct = (state: GameState): number => supplierById(supplyOf(state).main).qualityPct;

export const backupCostCents = (state: GameState): number => (supplyOf(state).backup ? SUPPLY.backupCents : 0);

/** Ends a month: the main supplier's relationship grows, the others fade. */
export function stepSupply(sup: SupplyState): SupplyState {
  const relationship: Record<string, number> = {};
  for (const s of SUPPLIERS) {
    const now = sup.relationship[s.id] ?? 0;
    relationship[s.id] = clamp(now + (s.id === sup.main ? SUPPLY.relationshipGain : -SUPPLY.relationshipFade), 0, 100);
  }
  return { ...sup, relationship };
}

export type SupplyAction = { readonly type: 'setSupplier'; readonly id: string } | { readonly type: 'setBackup'; readonly id: string | null };

export function applySupply(state: GameState, action: SupplyAction): ActionResult {
  const sup = supplyOf(state);
  const known = (id: string) => SUPPLIERS.some((s) => s.id === id);
  if (action.type === 'setSupplier') {
    if (!known(action.id)) return { ok: false, error: 'bad-supplier' };
    const backup = sup.backup === action.id ? null : sup.backup;
    return { ok: true, state: { ...state, supply: { ...sup, main: action.id, backup } }, rewards: [] };
  }
  if (action.id !== null && (!known(action.id) || action.id === sup.main)) return { ok: false, error: 'bad-backup' };
  return { ok: true, state: { ...state, supply: { ...sup, backup: action.id } }, rewards: [] };
}
