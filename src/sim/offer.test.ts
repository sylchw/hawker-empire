import { describe, expect, it } from 'vitest';
import { applyAction } from './actions';
import { goingRateCents, monthDemand } from './month';
import { crowdValuePct, ingredientQualityPct, offerCostPct, storageAppealPct } from './offer';
import { playMonth } from './autoplay';
import { seedStream, Stream } from './rng';
import { newGame } from './state';

const plates = (state: ReturnType<typeof newGame>) => monthDemand(state, new Stream(seedStream('offer', 'customers')))!.sold;

describe('portion and ingredient quality', () => {
  it('leaves the neutral 2015 stall at about 4,000 plates', () => {
    const s = newGame('2015', 'neutral');
    expect(s.priceCents).toBe(goingRateCents(s.month));
    expect(Math.abs(plates(s) - 4000)).toBeLessThanOrEqual(260);
    expect(offerCostPct(s.offer)).toBe(100);
  });

  it('sets portion and quality, and refuses unknown values', () => {
    const s = newGame('2015', 'set');
    const a = applyAction(s, { type: 'setPortion', portion: 'large' });
    const b = a.ok ? applyAction(a.state, { type: 'setQuality', quality: 'premium' }) : a;
    expect(b.ok && b.state.offer).toEqual({ portion: 'large', quality: 'premium' });
    expect(applyAction(s, { type: 'setPortion', portion: 'huge' as 'large' }).ok).toBe(false);
    expect(applyAction(s, { type: 'setQuality', quality: 'gold' as 'premium' }).ok).toBe(false);
  });

  it('makes estate crowds more price-sensitive than office crowds', () => {
    const rate = 360;
    expect(crowdValuePct('estate', 450, rate)).toBeLessThan(crowdValuePct('office', 450, rate));
    expect(crowdValuePct('estate', 300, rate)).toBeGreaterThan(crowdValuePct('office', 300, rate));
    expect(crowdValuePct('estate', 360, rate)).toBe(100);
  });

  it('sells more to an estate crowd with large portions, and more to an office crowd with premium ingredients', () => {
    const estate = newGame('2015', 'x');
    const large = applyAction(estate, { type: 'setPortion', portion: 'large' });
    expect(large.ok && plates(large.state)).toBeGreaterThan(plates(estate));
    const office = { ...estate, stall: { ...estate.stall!, centre: 'cbdFoodCentre' } };
    const premium = applyAction({ ...office, priceCents: 600 }, { type: 'setQuality', quality: 'premium' });
    expect(premium.ok && plates(premium.state)).toBeGreaterThan(plates({ ...office, priceCents: 600 }));
  });
});

describe('fresh or frozen, premium or budget', () => {
  it('each choice moves cost and appeal', () => {
    const base = { portion: 'normal', quality: 'standard' } as const;
    expect(offerCostPct({ ...base, storage: 'frozen' })).toBeLessThan(offerCostPct(base));
    expect(storageAppealPct('mixed', 'frozen')).toBeLessThan(storageAppealPct('mixed', 'fresh'));
    expect(offerCostPct({ ...base, quality: 'premium' })).toBeGreaterThan(offerCostPct(base));
    expect(ingredientQualityPct('mixed', 'premium')).toBeGreaterThan(ingredientQualityPct('mixed', 'standard'));
    expect(offerCostPct({ ...base, quality: 'budget' })).toBeLessThan(offerCostPct(base));
    expect(ingredientQualityPct('mixed', 'budget')).toBeLessThan(ingredientQualityPct('mixed', 'standard'));
  });

  it('the report names the switch to frozen when it changed profit', () => {
    let s = playMonth({ ...newGame('2015', 'frozen'), cashCents: 100_000_000 }).state;
    const r = applyAction(s, { type: 'setStorage', storage: 'frozen' });
    if (!r.ok) throw new Error(r.error);
    s = playMonth(r.state).state;
    expect(s.lastReport!.reasons.map((x) => x.key)).toContain('offer');
  });
});
