import { successionOf } from './succession';
import { PRICE_LEVEL } from '../content/eras';
import { LEGACY as L, type LegacyTitle } from '../content/legacy';
import { setupCostCents } from './bidding';
import { yearOf } from './calendar';
import { clamp, divRound, lookup } from './intmath';
import { startMonthOf } from './opening';
import type { GameState } from './state';

export interface Legacy {
  readonly wealth: number;
  readonly name: number;
  readonly heritage: number;
  readonly people: number;
  /** Out of 1,000. */
  readonly score: number;
  readonly title: LegacyTitle;
}

/** Net worth in 2025 money: cash plus half the set-up of each site still trading. */
export function netWorth2025(state: GameState): number {
  const sites = state.closed ? 0 : (state.stall && !state.stall.fair ? 1 : 0) + (state.branches ?? []).length;
  const worth = state.cashCents + divRound(sites * setupCostCents(state.month) * L.siteValuePct, 100) - (state.loan?.owedCents ?? 0);
  return divRound(worth * 100, lookup(PRICE_LEVEL, yearOf(state.month)));
}

const chose = (s: GameState, event: string, choices: readonly string[]) => s.events.history.some((o) => o.eventId === event && choices.includes(o.choiceId));

export function legacyOf(state: GameState): Legacy {
  const wealth = clamp(lookup(L.wealthCurve, Math.max(0, netWorth2025(state))), 0, 100);
  const name = clamp(state.reputation + (state.fame?.star ? L.starName : 0), 0, 100);
  const h = L.heritage;
  const years = Math.floor((state.month - startMonthOf(state)) / 12);
  const heritage = clamp(
    (state.recipe.launched ? h.launched : 0) +
      Math.min(state.recipe.pairingsFound.length, h.maxPairings) * h.perPairing +
      (chose(state, 'succession2022', ['learn']) || chose(state, 'oldMasterRetires', ['buyRecipe', 'apprentice']) ? h.masterRecipe : 0) +
      (chose(state, 'unesco2020', ['story']) ? h.story : 0) +
      (years >= h.longYears ? h.longBonus : 0) +
      (successionOf(state).handovers > 0 ? h.handedOn : 0),
    0,
    100,
  );
  const p = L.people;
  const cooks = [state.crew.assistant, ...(state.branches ?? []).map((b) => b.cook)].filter((x) => x !== null);
  const loyalty = cooks.length > 0 ? divRound(cooks.reduce((n, c) => n + c!.loyalty, 0) * p.loyaltyShare, cooks.length * 100) : 0;
  const trained = cooks.reduce((n, c) => n + (c!.trained ?? 0), 0) * p.trainedLevel;
  const gifts = Math.min((state.regulars?.list ?? []).filter((r) => r.gifted).length, p.maxGifts) * p.perRegularGift;
  const people = clamp(loyalty + trained + ((state.crew.familyNext ?? 0) > 0 ? p.familyHelp : 0) + gifts, 0, 100);
  const w = L.weights;
  const score = divRound((wealth * w.wealth + name * w.name + heritage * w.heritage + people * w.people) * 10, 100);
  return { wealth, name, heritage, people, score, title: titleOf(state, { heritage, name }) };
}

function titleOf(state: GameState, parts: { heritage: number; name: number }): LegacyTitle {
  if (state.closed) return 'closedWithDignity';
  if (state.fame?.star) return 'starChaser';
  if (1 + (state.branches ?? []).length >= L.franchiseSites) return 'franchiseKing';
  if (successionOf(state).handovers > 0) return 'passedItOn';
  if (parts.heritage >= L.heritageKeeper) return 'heritageKeeper';
  if ((state.branches ?? []).length === 0 && parts.name >= L.neighbourhoodLegend) return 'neighbourhoodLegend';
  return 'steadyHand';
}
