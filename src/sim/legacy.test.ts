import { describe, expect, it } from 'vitest';
import { legacyOf, netWorth2025 } from './legacy';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';

const base = (): GameState => {
  const s = withBaselineAssistant(newGame('2015', 'legacy'));
  return { ...s, stall: { ...s.stall!, leaseEndMonth: s.month + 400 } };
};

describe('legacy score', () => {
  it('wealth follows net worth in 2025 money', () => {
    const s = base();
    expect(legacyOf({ ...s, cashCents: 0 }).wealth).toBeLessThan(legacyOf({ ...s, cashCents: 20_000_000 }).wealth);
    expect(netWorth2025({ ...s, cashCents: 7_200_000 })).toBeGreaterThan(7_200_000);
  });

  it('name follows reputation, with a lift for a star', () => {
    const s = base();
    expect(legacyOf({ ...s, reputation: 80 }).name).toBe(80);
    expect(legacyOf({ ...s, reputation: 80, fame: { ...s.fame, star: true } }).name).toBe(90);
  });

  it('heritage counts a launched recipe, pairings and a master recipe learned', () => {
    const s = base();
    const rich: GameState = {
      ...s,
      recipe: { ...s.recipe, launched: { dish: 'chickenRice' } as never, pairingsFound: ['chickenRice:barley', 'chickenRice:kailan'] },
      events: { ...s.events, history: [{ eventId: 'succession2022', choiceId: 'learn', month: 0, result: '' }] },
    };
    expect(legacyOf(rich).heritage).toBe(25 + 16 + 25);
    expect(legacyOf(rich).heritage).toBeGreaterThan(legacyOf(s).heritage);
  });

  it('people counts loyal, trained staff and regulars\u2019 gifts', () => {
    const s = base();
    const trained = { ...s, crew: { ...s.crew, assistant: { ...s.crew.assistant!, trained: 2, loyalty: 80 } } };
    expect(legacyOf(trained).people).toBeGreaterThan(legacyOf(s).people);
  });

  it('gives each title', () => {
    const s = base();
    expect(legacyOf({ ...s, closed: true }).title).toBe('closedWithDignity');
    expect(legacyOf({ ...s, fame: { ...s.fame, star: true } }).title).toBe('starChaser');
    const sites = [1, 2, 3].map((i) => ({ centre: `c${i}`, dish: 'laksa', rentCents: 1, openedMonth: 0, leaseEndMonth: 999, cook: s.crew.assistant! }));
    expect(legacyOf({ ...s, branches: sites }).title).toBe('franchiseKing');
    expect(legacyOf({ ...s, recipe: { ...s.recipe, launched: { dish: 'chickenRice' } as never, pairingsFound: ['a', 'b', 'c', 'd'] }, events: { ...s.events, history: [{ eventId: 'succession2022', choiceId: 'learn', month: 0, result: '' }] } }).title).toBe('heritageKeeper');
    expect(legacyOf({ ...s, reputation: 70 }).title).toBe('neighbourhoodLegend');
    expect(legacyOf({ ...s, reputation: 40 }).title).toBe('steadyHand');
  });
});
