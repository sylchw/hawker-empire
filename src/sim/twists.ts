import { TWISTS } from '../content/twists';
import { canBeHalal } from './offer';
import { withBaselineAssistant } from './staff';
import type { GameState } from './state';

/** Applies a starting twist to a freshly opened run, or explains why it cannot. */
export function applyTwist(state: GameState, twist: string): { readonly ok: true; readonly state: GameState } | { readonly ok: false; readonly error: string } {
  if (!TWISTS.some((t) => t.id === twist)) return { ok: false, error: 'bad-twist' };
  const s: GameState = { ...state, twist };
  const learn = (id: string): GameState => ({ ...s, tricks: { ...s.tricks, owned: [...s.tricks.owned, { id, level: 1 }] } });
  switch (twist) {
    case 'halalFromDayOne':
      if (!s.stall || !canBeHalal(s.stall.dish)) return { ok: false, error: 'not-halal-dish' };
      return { ok: true, state: { ...s, halal: true } };
    case 'grandmothersRule':
      return { ok: true, state: { ...s, priceCapCents: s.priceCents } };
    case 'leanStart':
      return { ok: true, state: { ...s, cashCents: Math.round(s.cashCents / 2) } };
    case 'familySavings':
      return { ok: true, state: { ...s, cashCents: Math.round((s.cashCents * 3) / 2) } };
    case 'familyRecipe':
      return { ok: true, state: learn('secretChilli') };
    case 'nightMarket':
      return { ok: true, state: learn('nightOwl') };
    case 'helpingHand': {
      const w = withBaselineAssistant(s);
      return { ok: true, state: { ...w, crew: { ...w.crew, assistant: { ...w.crew.assistant!, trained: 1 } } } };
    }
    default:
      return { ok: true, state: { ...s, reputation: 60 } };
  }
}

/** Only standard starts go on leaderboards. */
export const leaderboardRun = (state: GameState): boolean => state.twist === undefined;

/** The highest price a run may charge; Grandmother's rule holds it at the opening price. */
export const priceCap = (state: GameState): number => state.priceCapCents ?? Number.MAX_SAFE_INTEGER;
