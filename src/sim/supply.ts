import { NEGOTIATION, SUPPLIERS, SUPPLY } from '../content/suppliers';
import type { Supplier } from '../content/types';
import type { ActionResult } from './actions';
import { clamp, divRound, hashText } from './intmath';
import type { GameState } from './state';

export interface SupplyState {
  readonly main: string;
  readonly backup: string | null;
  /** Relationship 0 to 100 with each supplier, by id. */
  readonly relationship: Readonly<Record<string, number>>;
  /** A signed deal with the main supplier. */
  readonly contract?: Contract | null;
  /** A counter-offer waiting for the player's answer. */
  readonly counter?: Contract | null;
}

export type Ask = (typeof NEGOTIATION.asks)[number];
export type Volume = (typeof NEGOTIATION.volumes)[number];

export interface Terms {
  readonly supplier: string;
  readonly months: number;
  readonly volume: Volume;
  readonly ask: Ask;
}

export interface Contract extends Terms {
  readonly endMonth: number;
  /** 100 for the full ask, 50 for a counter. */
  readonly sharePct: number;
}

export type Answer = 'accept' | 'counter' | 'walk';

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
  const c = contractWith(state, id);
  const loyal = shortage && (rel >= SUPPLY.loyalAt || c) ? SUPPLY.loyalBonus : 0;
  const priority = shortage && c?.ask === 'priority' ? divRound(NEGOTIATION.priorityBonus * c.sharePct, 100) : 0;
  return clamp(base + friendship + loyal + priority, 0, 100);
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
  const c = contractWith(state, sup.main);
  const cut = c?.ask === 'price' ? divRound(NEGOTIATION.priceCutPct * c.sharePct, 100) : 0;
  const main = supplierById(sup.main).pricePct - cut;
  if (!n.covered || !sup.backup) return main;
  const backup = supplierById(sup.backup).pricePct + SUPPLY.backupPremiumPct;
  return main + divRound((backup - main) * SUPPLY.shortPct, 100);
}

export function supplyQualityPct(state: GameState): number {
  const sup = supplyOf(state);
  const c = contractWith(state, sup.main);
  return supplierById(sup.main).qualityPct + (c?.ask === 'quality' ? divRound(NEGOTIATION.qualityLiftPct * c.sharePct, 100) : 0);
}

/** The live contract with this supplier, if any. */
export function contractWith(state: GameState, id: string): Contract | null {
  const c = supplyOf(state).contract;
  return c && c.supplier === id && state.month < c.endMonth ? c : null;
}

/** How willing the supplier is: relationship, order size and length against the ask and the market. */
export function negotiationScore(state: GameState, t: Terms): number {
  const shortage = inShortage(state);
  const cost = t.ask === 'priority' && shortage ? NEGOTIATION.priorityShortageCost : NEGOTIATION.askCost[t.ask];
  return (
    (supplyOf(state).relationship[t.supplier] ?? 0) +
    NEGOTIATION.volumeScore[t.volume] +
    (NEGOTIATION.lengthScore[t.months] ?? 0) -
    cost -
    (shortage ? NEGOTIATION.shortagePenalty : 0) +
    NEGOTIATION.baseScore
  );
}

export function answerFor(score: number): Answer {
  return score >= NEGOTIATION.acceptAt ? 'accept' : score >= NEGOTIATION.counterAt ? 'counter' : 'walk';
}

export const backupCostCents = (state: GameState): number => (supplyOf(state).backup ? SUPPLY.backupCents : 0);

/** Ends a month: the main supplier's relationship grows, the others fade. */
export function stepSupply(sup: SupplyState, nextMonth = 0, bonus = 0): SupplyState {
  const relationship: Record<string, number> = {};
  for (const s of SUPPLIERS) {
    const now = sup.relationship[s.id] ?? 0;
    relationship[s.id] = clamp(now + (s.id === sup.main ? SUPPLY.relationshipGain + bonus : -SUPPLY.relationshipFade), 0, 100);
  }
  const contract = sup.contract && nextMonth < sup.contract.endMonth ? sup.contract : null;
  return { ...sup, relationship, contract, counter: null };
}

export type SupplyAction =
  | { readonly type: 'setSupplier'; readonly id: string }
  | { readonly type: 'setBackup'; readonly id: string | null }
  | ({ readonly type: 'negotiate' } & Terms)
  | { readonly type: 'answerCounter'; readonly accept: boolean };

function sign(state: GameState, sup: SupplyState, c: Contract): GameState {
  const backup = sup.backup === c.supplier ? null : sup.backup;
  return { ...state, supply: { ...sup, main: c.supplier, backup, contract: c, counter: null } };
}

export function applySupply(state: GameState, action: SupplyAction): ActionResult {
  const sup = supplyOf(state);
  const known = (id: string) => SUPPLIERS.some((s) => s.id === id);
  if (action.type === 'negotiate') {
    const t: Terms = { supplier: action.supplier, months: action.months, volume: action.volume, ask: action.ask };
    if (!known(t.supplier)) return { ok: false, error: 'bad-supplier' };
    if (!(NEGOTIATION.lengths as readonly number[]).includes(t.months) || !NEGOTIATION.volumes.includes(t.volume) || !NEGOTIATION.asks.includes(t.ask)) return { ok: false, error: 'bad-terms' };
    if (sup.contract && state.month < sup.contract.endMonth) return { ok: false, error: 'under-contract' };
    const answer = answerFor(negotiationScore(state, t));
    const deal: Contract = { ...t, endMonth: state.month + t.months, sharePct: 100 };
    if (answer === 'accept') return { ok: true, state: sign(state, sup, deal), rewards: [{ size: 'small', reason: 'reward.contract' }] };
    if (answer === 'counter') return { ok: true, state: { ...state, supply: { ...sup, counter: { ...deal, sharePct: 50 } } }, rewards: [] };
    const relationship = { ...sup.relationship, [t.supplier]: clamp((sup.relationship[t.supplier] ?? 0) + NEGOTIATION.walkRelationship, 0, 100) };
    return { ok: true, state: { ...state, supply: { ...sup, relationship, counter: null } }, rewards: [] };
  }
  if (action.type === 'answerCounter') {
    if (!sup.counter) return { ok: false, error: 'no-counter' };
    if (!action.accept) return { ok: true, state: { ...state, supply: { ...sup, counter: null } }, rewards: [] };
    return { ok: true, state: sign(state, sup, sup.counter), rewards: [{ size: 'small', reason: 'reward.contract' }] };
  }
  if (action.type === 'setSupplier') {
    if (!known(action.id)) return { ok: false, error: 'bad-supplier' };
    if (action.id === sup.main) return { ok: true, state, rewards: [] };
    const backup = sup.backup === action.id ? null : sup.backup;
    const live = sup.contract && state.month < sup.contract.endMonth ? sup.contract : null;
    if (live) {
      // Leaving a contract early costs money and goodwill with that supplier.
      const relationship = { ...sup.relationship, [live.supplier]: clamp((sup.relationship[live.supplier] ?? 0) + NEGOTIATION.breakRelationship, 0, 100) };
      return { ok: true, state: { ...state, cashCents: state.cashCents - NEGOTIATION.breakCents, supply: { ...sup, main: action.id, backup, relationship, contract: null } }, rewards: [] };
    }
    return { ok: true, state: { ...state, supply: { ...sup, main: action.id, backup } }, rewards: [] };
  }
  if (action.id !== null && (!known(action.id) || action.id === sup.main)) return { ok: false, error: 'bad-backup' };
  return { ok: true, state: { ...state, supply: { ...sup, backup: action.id } }, rewards: [] };
}
