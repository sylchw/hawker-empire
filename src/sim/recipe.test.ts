import { describe, expect, it } from 'vitest';
import { DISHES, SIDES } from '../content/dishes';
import { AREAS, CROWD_SHIFT, REASON_AREA, RECIPE, TWISTS, reasonKeys, type Crowd } from '../content/recipe';
import { STRINGS } from '../content/strings';
import type { EffortSplit } from '../content/types';
import { applyAction, type Action } from './actions';
import { playMonth } from './autoplay';
import { idealFor, pairingId, recipeQualityPct, splitTotal, taste, weakestArea } from './recipe';
import { replay } from './run';
import { newGame, RULES_VERSION, type GameState } from './state';

const CROWDS: readonly (Crowd | null)[] = [null, 'office', 'estate', 'tourist', 'mixed'];
const TWIST_IDS: readonly (string | null)[] = [null, ...TWISTS.map((t) => t.id)];

function allSplits(): EffortSplit[] {
  const out: EffortSplit[] = [];
  for (let t = 0; t <= 10; t++) for (let i = 0; t + i <= 10; i++) for (let s = 0; t + i + s <= 10; s++) out.push({ technique: t, ingredients: i, speed: s, value: 10 - t - i - s });
  return out;
}
const SPLITS = allSplits();

const must = (s: GameState, a: Action): GameState => {
  const r = applyAction(s, a);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const start = (s: GameState, side: string | null, split = idealFor('chickenRice', 'estate', null)) =>
  must(s, { type: 'recipeStart', dish: 'chickenRice', twist: null, split, side });

describe('ideal balance', () => {
  it('always adds up to ten and is never negative', () => {
    for (const d of DISHES) {
      for (const c of CROWDS) {
        for (const t of TWIST_IDS) {
          if (t !== null && TWISTS.find((x) => x.id === t)?.dish !== d.id) continue;
          const ideal = idealFor(d.id, c, t);
          expect(splitTotal(ideal)).toBe(10);
          for (const a of AREAS) expect(ideal[a]).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it('crowd shifts add up to zero and office wants speed, estate wants value', () => {
    for (const shift of Object.values(CROWD_SHIFT)) expect(AREAS.reduce((s, a) => s + shift[a], 0)).toBe(0);
    for (const d of ['chickenRice', 'charKwayTeow']) {
      expect(idealFor(d, 'office', null).speed).toBeGreaterThan(idealFor(d, 'mixed', null).speed);
      expect(idealFor(d, 'estate', null).value).toBeGreaterThan(idealFor(d, 'mixed', null).value);
    }
  });
});

describe('feedback', () => {
  it('names an area for every split, and the weakest area is named by a taster', () => {
    for (const dish of ['chickenRice', 'charKwayTeow']) {
      for (const crowd of CROWDS) {
        const ideal = idealFor(dish, crowd, null);
        for (const split of SPLITS) {
          const t = taste(dish, crowd, null, split, null, 0);
          expect(t.verdicts).toHaveLength(3);
          for (const v of t.verdicts) {
            expect(AREAS).toContain(v.area);
            const keys = v.direction === 'keep' ? [reasonKeys.keep(v.area)] : [reasonKeys.complaint(v.area, v.direction)];
            if (v.praise) keys.push(reasonKeys.praise(v.praise));
            for (const k of keys) {
              expect(STRINGS[k]).toBeTruthy();
              expect(REASON_AREA[k]).toBeDefined();
            }
            expect(REASON_AREA[keys[0]!]).toBe(v.area);
            if (v.direction !== 'keep') expect(v.area === v.praise).toBe(false);
          }
          const weakest = weakestArea(ideal, split);
          expect(t.weakest).toBe(weakest);
          if (weakest === null) expect(t.verdicts.every((v) => v.direction === 'keep')).toBe(true);
          else expect(t.verdicts.some((v) => v.area === weakest && v.direction !== 'keep')).toBe(true);
        }
      }
    }
  });

  it('points the right way', () => {
    const ideal = idealFor('chickenRice', 'estate', null);
    const low: EffortSplit = { ...ideal, speed: ideal.speed - 1, value: ideal.value + 1 };
    const t = taste('chickenRice', 'estate', null, low, null, 0);
    expect(t.verdicts[2]).toMatchObject({ area: 'speed', direction: 'more' });
    const high: EffortSplit = { ...ideal, speed: ideal.speed + 1, value: ideal.value - 1 };
    expect(taste('chickenRice', 'estate', null, high, null, 0).verdicts[2]).toMatchObject({ area: 'speed', direction: 'less' });
  });

  it('scores the ideal highest and worse as the split moves away', () => {
    const ideal = idealFor('charKwayTeow', 'office', null);
    const top = taste('charKwayTeow', 'office', null, ideal, null, 0).scoreTenths;
    expect(top).toBe(RECIPE.baseMaxTenths);
    for (const split of SPLITS) expect(taste('charKwayTeow', 'office', null, split, null, 0).scoreTenths).toBeLessThanOrEqual(top);
  });
});

describe('dishes need different balances', () => {
  const best = (dish: string, crowd: Crowd | null): EffortSplit[] => {
    const scored = SPLITS.map((s) => ({ s, score: taste(dish, crowd, null, s, null, 0).scoreTenths }));
    const top = Math.max(...scored.map((x) => x.score));
    return scored.filter((x) => x.score === top).map((x) => x.s);
  };

  it('the best split for each dish differs, in every crowd', () => {
    for (const crowd of CROWDS) {
      const a = best('chickenRice', crowd);
      const b = best('charKwayTeow', crowd);
      expect(a).toHaveLength(1);
      expect(b).toHaveLength(1);
      expect(a[0]).not.toEqual(b[0]);
    }
  });

  it('no single split is best for both dishes', () => {
    const chicken = new Set(CROWDS.map((c) => JSON.stringify(best('chickenRice', c)[0])));
    const kway = new Set(CROWDS.map((c) => JSON.stringify(best('charKwayTeow', c)[0])));
    for (const s of chicken) expect(kway.has(s)).toBe(false);
  });

  it('the crowd moves the best split', () => {
    expect(best('chickenRice', 'office')[0]).not.toEqual(best('chickenRice', 'estate')[0]);
    expect(best('charKwayTeow', 'office')[0]).not.toEqual(best('charKwayTeow', 'estate')[0]);
  });
});

describe('recipe actions', () => {
  const fresh = () => newGame('2015', 'recipe-seed');

  it('tastes, charges ingredients, earns know-how and a medium reward', () => {
    const r = applyAction(fresh(), { type: 'recipeStart', dish: 'chickenRice', twist: null, split: { technique: 3, ingredients: 3, speed: 3, value: 1 }, side: null });
    if (!r.ok) throw new Error(r.error);
    expect(r.state.cashCents).toBeLessThan(fresh().cashCents);
    expect(r.state.knowHow).toBe(RECIPE.knowHowPerTasting);
    expect(r.rewards).toEqual([{ size: 'medium', reason: 'reward.dishScore' }]);
    expect(r.state.recipe.project?.tasting.verdicts).toHaveLength(3);
  });

  it('rejects bad input', () => {
    const base = { type: 'recipeStart', dish: 'chickenRice', twist: null, split: { technique: 3, ingredients: 3, speed: 3, value: 1 }, side: null } as const;
    const err = (a: Action) => {
      const r = applyAction(fresh(), a);
      return r.ok ? 'ok' : r.error;
    };
    expect(err({ ...base, dish: 'laksa' })).toBe('bad-dish');
    expect(err({ ...base, twist: 'drierWok' })).toBe('bad-twist');
    expect(err({ ...base, split: { technique: 5, ingredients: 5, speed: 5, value: 5 } })).toBe('bad-split');
    expect(err({ ...base, side: 'nope' })).toBe('bad-side');
    expect(err({ type: 'recipeRefine', split: base.split, side: null })).toBe('no-project');
    expect(err({ type: 'recipeLaunch' })).toBe('no-project');
    expect(applyAction({ ...fresh(), cashCents: 5 }, base)).toEqual({ ok: false, error: 'no-cash' });
    expect(applyAction(start(fresh(), null), base)).toEqual({ ok: false, error: 'project-open' });
  });

  it('refining takes a month, costs more each time and gains less each time', () => {
    let s = start(fresh(), null);
    const split = s.recipe.project!.split;
    expect(applyAction(s, { type: 'recipeRefine', split, side: null })).toEqual({ ok: false, error: 'wait-a-month' });
    const scores = [s.recipe.project!.tasting.scoreTenths];
    const costs: number[] = [];
    for (let i = 0; i < RECIPE.maxRefines; i++) {
      s = playMonth(s).state;
      const cash = s.cashCents;
      s = must(s, { type: 'recipeRefine', split, side: null });
      costs.push(cash - s.cashCents);
      scores.push(s.recipe.project!.tasting.scoreTenths);
    }
    const gains = scores.slice(1).map((v, i) => v - scores[i]!);
    for (let i = 1; i < gains.length; i++) expect(gains[i]!).toBeLessThanOrEqual(gains[i - 1]!);
    expect(gains[0]!).toBeGreaterThan(gains[gains.length - 1]!);
    for (let i = 1; i < costs.length; i++) expect(costs[i]!).toBeGreaterThan(costs[i - 1]!);
    s = playMonth(s).state;
    expect(applyAction(s, { type: 'recipeRefine', split, side: null })).toEqual({ ok: false, error: 'fully-refined' });
  });

  it('launching sets the dish and its quality factor, dropping does not', () => {
    const s0 = fresh();
    expect(recipeQualityPct(s0)).toBe(100);
    const good = must(start(s0, null), { type: 'recipeLaunch' });
    expect(good.recipe.project).toBeNull();
    expect(good.knowHow).toBeGreaterThan(RECIPE.knowHowPerTasting);
    expect(recipeQualityPct(good)).toBeGreaterThan(100);
    const bad = must(
      must(s0, { type: 'recipeStart', dish: 'chickenRice', twist: null, split: { technique: 0, ingredients: 0, speed: 0, value: 10 }, side: null }),
      { type: 'recipeLaunch' },
    );
    expect(recipeQualityPct(bad)).toBeLessThan(100);
    const kway = must(must(s0, { type: 'recipeStart', dish: 'charKwayTeow', twist: null, split: idealFor('charKwayTeow', 'estate', null), side: null }), { type: 'recipeLaunch' });
    expect(kway.stall?.dish).toBe('charKwayTeow');
    const dropped = must(start(s0, null), { type: 'recipeDrop' });
    expect(dropped.recipe).toEqual({ project: null, launched: null, pairingsFound: [] });
    expect(dropped.knowHow).toBe(RECIPE.knowHowPerTasting);
  });

  it('a perfect pairing is recorded once, rewarded small and adds 8% when launched', () => {
    const dish = DISHES.find((d) => d.id === 'chickenRice')!;
    for (const side of dish.pairings) {
      const r = applyAction(fresh(), { type: 'recipeStart', dish: 'chickenRice', twist: null, split: idealFor('chickenRice', 'estate', null), side });
      if (!r.ok) throw new Error(r.error);
      expect(r.state.recipe.pairingsFound).toEqual([pairingId('chickenRice', side)]);
      expect(r.rewards.map((x) => x.size)).toEqual(['medium', 'small']);
    }
    const plain = must(start(fresh(), null), { type: 'recipeLaunch' });
    const paired = must(start(fresh(), dish.pairings[0]!), { type: 'recipeLaunch' });
    expect(recipeQualityPct(paired)).toBe(Math.round((recipeQualityPct(plain) * RECIPE.pairingAppealPct) / 100));
    const decoy = SIDES.find((s) => !dish.pairings.includes(s.id))!;
    expect(start(fresh(), decoy.id).recipe.pairingsFound).toEqual([]);
  });

  it('does not reward the same pairing twice', () => {
    const side = DISHES[0]!.pairings[0]!;
    let s = start(fresh(), side);
    s = playMonth(s).state;
    const r = applyAction(s, { type: 'recipeRefine', split: s.recipe.project!.split, side });
    if (!r.ok) throw new Error(r.error);
    expect(r.state.recipe.pairingsFound).toHaveLength(1);
    expect(r.rewards).toEqual([]);
  });

  it('replays exactly, with the recipe in the run', () => {
    const actions: Action[] = [
      { type: 'recipeStart', dish: 'chickenRice', twist: 'gingerChilli', split: { technique: 3, ingredients: 4, speed: 2, value: 1 }, side: 'barley' },
      { type: 'recipeLaunch' },
    ];
    let s = newGame('2015', 'replay-seed');
    for (const a of actions) s = must(s, a);
    s = playMonth(s).state;
    expect(replay({ situation: '2015', seed: 'replay-seed', rulesVersion: RULES_VERSION, actions: [...actions, { type: 'endMonth' }] }).state).toEqual(s);
  });

  it('a launched recipe changes the month it sells in', () => {
    const base = playMonth(fresh()).state.lastReport!;
    const launched = playMonth(start(fresh(), null, idealFor('chickenRice', 'estate', null)), undefined, [{ type: 'recipeLaunch' }]).state.lastReport!;
    expect(launched.attracted).toBeGreaterThan(base.attracted);
  });
});

describe('praise fits the dish', () => {
  it('has a line for every dish and area, and chicken rice is never praised for wok hei', async () => {
    const { DISHES } = await import('../content/dishes');
    const { STRINGS } = await import('../content/strings');
    const { reasonKeys, AREAS } = await import('../content/recipe');
    for (const d of DISHES) for (const a of AREAS) expect(STRINGS[reasonKeys.praise(a, d.id)], `${d.id} ${a}`).toBeTruthy();
    for (const a of AREAS) expect(STRINGS[reasonKeys.praise(a, 'chickenRice')]).not.toMatch(/wok hei/i);
  });
});
