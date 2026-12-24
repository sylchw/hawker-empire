import { HELPER_CARDS, TICKET_RULES } from '../content/tickets';
import { DISHES } from '../content/dishes';
import { REGULAR_RULES as R, REGULARS, type Gift } from '../content/regulars';
import type { ActionResult } from './actions';
import { clamp, divRound } from './intmath';
import { dishRateCents } from './month';
import type { GameState } from './state';
import { trickBonus } from './tricks';

export interface RegularState {
  readonly id: string;
  readonly heart: number;
  /** Story parts already told, 0 to 3. */
  readonly told: number;
  /** Month they started waving, waiting for a tap; null when they have nothing to say. */
  readonly wavingSince: number | null;
  readonly gifted: boolean;
}

export interface RegularsState {
  readonly list: readonly RegularState[];
  /** First month at a real stall, when regulars start coming. */
  readonly since: number | null;
  /** Pairing hints from gifts, by dish:side id. */
  readonly hints: readonly string[];
  /** Customer groups brought by gifts. */
  readonly groups: number;
  readonly photos: readonly string[];
}

export const newRegulars = (): RegularsState => ({ list: [], since: null, hints: [], groups: 0, photos: [] });

const regs = (state: GameState): RegularsState => state.regulars ?? newRegulars();

export const regularById = (id: string) => REGULARS.find((r) => r.id === id)!;

/** Extra demand from customer groups the regulars brought. */
export const regularsDemandPct = (state: GameState): number => 100 + regs(state).groups * R.groupDemandPct;

/** The first regular waiting for a tap, if any. */
export const waving = (state: GameState): RegularState | null => regs(state).list.find((r) => r.wavingSince !== null) ?? null;

/** Ends a month: new regulars arrive, hearts grow, and a regular with something to say starts waving. */
export function stepRegulars(state: GameState): RegularsState {
  const s = regs(state);
  const stall = state.stall;
  if (!stall || stall.fair) return s;
  const since = s.since ?? state.month;
  const due = Math.min(REGULARS.length, 1 + Math.floor((state.month - since) / R.joinEveryMonths));
  const list = [...s.list];
  while (list.length < due) list.push({ id: REGULARS[list.length]!.id, heart: 0, told: 0, wavingSince: null, gifted: false });
  const fair = state.priceCents * 100 <= dishRateCents(state.month, stall.dish) * R.fairPricePct;
  const next = list.map((r) => {
    const def = regularById(r.id);
    if (r.wavingSince !== null) {
      if (state.month - r.wavingSince + 1 < R.waitMonths) return r;
      return { ...r, wavingSince: null, heart: clamp(r.heart + R.ignoredHeart, 0, 100) };
    }
    const gain = R.heartBase + (def.favourite === stall.dish ? R.heartFavourite : 0) + (fair ? R.heartFairPrice : 0) + trickBonus(state, 'heartGain');
    const heart = clamp(r.heart + gain, 0, 100);
    const ready = r.told < 3 && heart >= R.partAt[r.told]!;
    return { ...r, heart, wavingSince: ready ? state.month + 1 : null };
  });
  return { ...s, since, list: next };
}

export type RegularAction = { readonly type: 'talkToRegular'; readonly id: string };

/** Hears the next part of a waving regular's story; the third part brings their gift. */
export function talkToRegular(state: GameState, id: string): ActionResult {
  const s = regs(state);
  const r = s.list.find((x) => x.id === id);
  if (!r || r.wavingSince === null) return { ok: false, error: 'not-waving' };
  const told = r.told + 1;
  const giftNow = told === 3 && !r.gifted;
  let next: RegularsState = { ...s, list: s.list.map((x) => (x.id === id ? { ...x, told, wavingSince: null, gifted: x.gifted || giftNow } : x)) };
  let tickets = state.tickets;
  if (giftNow) {
    const gift: Gift = regularById(id).gift;
    if (gift === 'customerGroup') next = { ...next, groups: next.groups + 1 };
    if (gift === 'photo') next = { ...next, photos: [...next.photos, id] };
    if (gift === 'pairingHint' && state.stall) {
      const dish = DISHES.find((d) => d.id === state.stall!.dish)!;
      const side = dish.pairings.find((p) => !state.recipe.pairingsFound.includes(`${dish.id}:${p}`) && !next.hints.includes(`${dish.id}:${p}`));
      if (side) next = { ...next, hints: [...next.hints, `${dish.id}:${side}`] };
    }
    if (gift === 'helperCard' && tickets.cards.length < TICKET_RULES.maxCards) tickets = { ...tickets, cards: [...tickets.cards, HELPER_CARDS[divRound(state.month, 1) % HELPER_CARDS.length]!.id] };
  }
  return {
    ok: true,
    state: { ...state, regulars: next, tickets, reputation: clamp(state.reputation + R.talkReputation, 0, 100) },
    rewards: [{ size: giftNow ? 'medium' : 'small', reason: giftNow ? 'reward.regularGift' : 'reward.regularStory' }],
  };
}
