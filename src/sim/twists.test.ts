import { describe, expect, it } from 'vitest';
import { TWISTS } from '../content/twists';
import { applyAction } from './actions';
import { newGame, type GameState } from './state';
import { leaderboardRun } from './twists';

const open = (dish: string, twist?: string) => applyAction(newGame('2015', 'twist'), { type: 'openRun', dish, ...(twist ? { twist } : {}) });
const opened = (dish: string, twist?: string): GameState => {
  const r = open(dish, twist);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};

describe('starting twists', () => {
  it('there are eight, each with an unlock', () => {
    expect(TWISTS).toHaveLength(8);
    expect(new Set(TWISTS.map((t) => t.id)).size).toBe(8);
  });

  it('each twist changes its start', () => {
    const base = opened('chickenRice');
    const differs = (s: GameState) => JSON.stringify({ ...s, twist: undefined, priceCapCents: undefined }) !== JSON.stringify(base);
    for (const t of TWISTS) {
      const s = opened('chickenRice', t.id);
      expect(s.twist).toBe(t.id);
      if (t.id !== 'grandmothersRule') expect(differs(s), t.id).toBe(true);
    }
    expect(opened('chickenRice', 'halalFromDayOne').halal).toBe(true);
    expect(opened('chickenRice', 'leanStart').cashCents).toBe(Math.round(base.cashCents / 2));
    expect(opened('chickenRice', 'familySavings').cashCents).toBe(Math.round((base.cashCents * 3) / 2));
    expect(opened('chickenRice', 'familyRecipe').tricks.owned).toEqual([{ id: 'secretChilli', level: 1 }]);
    expect(opened('chickenRice', 'nightMarket').tricks.owned).toEqual([{ id: 'nightOwl', level: 1 }]);
    expect(opened('chickenRice', 'helpingHand').crew.assistant?.trained).toBe(1);
    expect(opened('chickenRice', 'knownName').reputation).toBe(60);
    expect(opened('chickenRice', 'grandmothersRule').priceCapCents).toBe(base.priceCents);
  });

  it("Grandmother's rule: the price never rises above the start", () => {
    const s = opened('chickenRice', 'grandmothersRule');
    expect(applyAction(s, { type: 'setPrice', priceCents: s.priceCents + 10 })).toEqual({ ok: false, error: 'grandmothers-rule' });
    expect(applyAction(s, { type: 'setPrice', priceCents: s.priceCents - 10 }).ok).toBe(true);
    expect(applyAction(opened('chickenRice'), { type: 'setPrice', priceCents: s.priceCents + 10 }).ok).toBe(true);
  });

  it('halal needs a dish that can be halal, and unknown twists are refused', () => {
    expect(open('hokkienMee', 'halalFromDayOne')).toEqual({ ok: false, error: 'not-halal-dish' });
    expect(open('chickenRice', 'nope')).toEqual({ ok: false, error: 'bad-twist' });
  });

  it('a twisted run is marked as not for leaderboards', () => {
    expect(leaderboardRun(opened('chickenRice'))).toBe(true);
    for (const t of TWISTS) expect(leaderboardRun(opened('chickenRice', t.id))).toBe(false);
  });
});
