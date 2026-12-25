import { MARKET } from '../content/market';
import { TRICKS, TRICK_RULES, type TrickDef, type TrickHook } from '../content/tricks';
import type { Crowd } from '../content/offer';
import type { ActionResult } from './actions';
import { stageOf } from './branches';
import { divRound } from './intmath';
import type { RewardMoment } from './rewards';
import { Stream } from './rng';
import type { GameState } from './state';

export interface OwnedTrick {
  readonly id: string;
  readonly level: number;
}

export interface TricksState {
  readonly owned: readonly OwnedTrick[];
  /** Three tricks waiting for a pick, owned ones first. */
  readonly offer: readonly string[] | null;
  /** Offers made so far; sets the next threshold. */
  readonly offers: number;
}

export type TrickAction = { readonly type: 'pickTrick'; readonly id: string | null; readonly swap?: string };

export const newTricks = (): TricksState => ({ owned: [], offer: null, offers: 0 });

export function trickById(id: string): TrickDef {
  const t = TRICKS.find((x) => x.id === id);
  if (!t) throw new Error(`unknown trick ${id}`);
  return t;
}

export const trickLevel = (s: Pick<GameState, 'tricks'>, id: string): number => s.tricks.owned.find((o) => o.id === id)?.level ?? 0;

export const thresholdFor = (offers: number): number => TRICK_RULES.thresholds[Math.min(offers, TRICK_RULES.thresholds.length - 1)]!;

/** What a trick adds to one hook at a level; zero for hooks it does not touch. */
export function trickValue(def: TrickDef, level: number, hook: TrickHook, crowd?: Crowd): number {
  if (level < 1) return 0;
  const main = def.main === hook ? def.values[Math.min(level, TRICK_RULES.maxLevel) - 1]! * (def.touristDouble && crowd === 'tourist' ? 2 : 1) : 0;
  return main + (def.side?.[hook] ?? 0);
}

function total(state: GameState, hook: TrickHook, crowd?: Crowd): number {
  return state.tricks.owned.reduce((sum, o) => sum + trickValue(trickById(o.id), o.level, hook, crowd), 0);
}

export const trickCapacityPct = (state: GameState): number => 100 + total(state, 'capacityPct');
export const trickQualityPct = (state: GameState): number => 100 + total(state, 'qualityPct');
export const trickDemandPct = (state: GameState, crowd: Crowd): number => 100 + total(state, 'demandPct', crowd);
export const trickTirePct = (state: GameState): number => 100 + total(state, 'tirePct');
/** Plain sums for the newer hooks: buzz, hint months, hygiene, heart and relationship points. */
export const trickBonus = (state: GameState, hook: TrickHook): number => total(state, hook);

export function trickQueueLimitPct(state: GameState): number {
  return Math.max(MARKET.queueLimitPct, total(state, 'queueLimitPct'));
}

export function trickIngredientPct(state: GameState, quiet: boolean): number {
  return 100 - total(state, 'ingredientPct') - (quiet ? total(state, 'quietIngredientPct') : 0);
}

export const isQuiet = (plates: number, capacity: number): boolean => plates * 100 < capacity * TRICK_RULES.quietBelowPct;

export function rushTricks(state: GameState): { readonly secondWok: boolean; readonly quickHands: boolean } {
  return { secondWok: trickLevel(state, 'secondWok') > 0, quickHands: trickLevel(state, 'quickHands') > 0 };
}

/** The owned trick that would go first when swapping: lowest level, then oldest. */
export function swapCandidate(state: GameState): string | undefined {
  return [...state.tricks.owned].sort((a, b) => a.level - b.level)[0]?.id;
}

/** Three slots, plus one for each stage from the second stall on, up to seven. */
export const trickSlots = (state: GameState): number => Math.min(TRICK_RULES.maxSlots, TRICK_RULES.slots + Math.max(0, stageOf(state) - 2));

export const slotsFull = (state: GameState): boolean => state.tricks.owned.length >= trickSlots(state);

export interface TrickStep {
  readonly knowHow: number;
  readonly tricks: TricksState;
  readonly tricksRng: Stream;
}

/** Month end: plates sold fill the know-how bar; a full bar puts three tricks up for a pick. */
export function stepTricks(state: GameState, plates: number): TrickStep {
  const stream = new Stream(state.rng.tricks);
  let knowHow = state.knowHow + divRound(plates, TRICK_RULES.platesPerKnowHow);
  const t = state.tricks;
  const need = thresholdFor(t.offers);
  if (t.offer || knowHow < need) return { knowHow, tricks: t, tricksRng: stream };
  knowHow -= need;
  const stage = stageOf(state);
  const pool = TRICKS.filter((d) => trickLevel(state, d.id) < TRICK_RULES.maxLevel && (d.minStage ?? 1) <= stage).map((d) => d.id);
  const drawn = stream.shuffle(pool).slice(0, TRICK_RULES.offerSize);
  const offer = [...drawn.filter((id) => trickLevel(state, id) > 0), ...drawn.filter((id) => trickLevel(state, id) === 0)];
  return { knowHow, tricks: { ...t, offer, offers: t.offers + 1 }, tricksRng: stream };
}

export function applyTrick(state: GameState, action: TrickAction): ActionResult {
  const offer = state.tricks.offer;
  if (!offer) return { ok: false, error: 'no-trick-offer' };
  if (action.id === null) return { ok: true, state: { ...state, tricks: { ...state.tricks, offer: null } }, rewards: [] };
  if (!offer.includes(action.id)) return { ok: false, error: 'not-offered' };
  const owned = state.tricks.owned;
  const have = trickLevel(state, action.id);
  let next: readonly OwnedTrick[];
  if (have > 0) {
    next = owned.map((o) => (o.id === action.id ? { ...o, level: o.level + 1 } : o));
  } else if (!slotsFull(state)) {
    next = [...owned, { id: action.id, level: 1 }];
  } else {
    if (!action.swap || !owned.some((o) => o.id === action.swap)) return { ok: false, error: 'slots-full' };
    next = [...owned.filter((o) => o.id !== action.swap), { id: action.id, level: 1 }];
  }
  const rewards: RewardMoment[] = [{ size: 'medium', reason: 'reward.trickPicked' }];
  return { ok: true, state: { ...state, tricks: { ...state.tricks, owned: next, offer: null } }, rewards };
}

/** Pick the first offered trick, swapping out the weakest when slots are full. */
export function firstTrickAnswer(state: GameState): TrickAction {
  const id = state.tricks.offer?.[0];
  if (id === undefined) return { type: 'pickTrick', id: null };
  if (trickLevel(state, id) === 0 && slotsFull(state)) {
    const swap = swapCandidate(state);
    if (swap !== undefined) return { type: 'pickTrick', id, swap };
  }
  return { type: 'pickTrick', id };
}
