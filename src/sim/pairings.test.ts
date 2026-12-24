import { describe, expect, it } from 'vitest';
import { DISHES, SIDES } from '../content/dishes';
import { applyAction } from './actions';
import { canBeHalal, halalMonthlyCents } from './offer';
import { pairingId, taste } from './recipe';
import { newGame } from './state';

describe('perfect pairings', () => {
  const all = DISHES.flatMap((d) => d.pairings.map((s) => pairingId(d.id, s)));

  it('every dish has three, each a real side, none repeated', () => {
    for (const d of DISHES) expect(d.pairings).toHaveLength(3);
    expect(new Set(all).size).toBe(DISHES.length * 3);
    for (const d of DISHES) for (const s of d.pairings) expect(SIDES.map((x) => x.id)).toContain(s);
  });

  for (const d of DISHES) {
    for (const side of d.pairings) {
      it(`${d.id} with ${side} is found by tasting`, () => {
        const split = d.idealSplit;
        expect(taste(d.id, null, null, split, side, 0).pairing).toBe(side);
      });
    }
  }

  it('a side that is not a pairing finds nothing', () => {
    expect(taste('satay', null, null, DISHES.find((d) => d.id === 'satay')!.idealSplit, 'kopiO', 0).pairing).toBeNull();
  });
});

describe('halal certification', () => {
  const opened = (dish: string) => {
    const r = applyAction(newGame('2015', `halal-${dish}`), { type: 'openRun', dish });
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };

  it('only dishes without pork or lard can be certified', () => {
    for (const d of DISHES) expect(applyAction(opened(d.id), { type: 'setHalal', on: true }).ok).toBe(d.canBeHalal);
    expect(['hokkienMee', 'charKwayTeow', 'bakChorMee'].map(canBeHalal)).toEqual([false, false, false]);
  });

  it('costs money every month and opens a larger customer group', () => {
    const s = { ...opened('nasiLemak'), cashCents: 100_000_000 };
    const on = applyAction(s, { type: 'setHalal', on: true });
    if (!on.ok) throw new Error(on.error);
    const a = applyAction(s, { type: 'endMonth' });
    const b = applyAction(on.state, { type: 'endMonth' });
    if (!a.ok || !b.ok) throw new Error('month');
    expect(b.state.lastReport!.interested).toBeGreaterThan(a.state.lastReport!.interested);
    expect(b.state.lastReport!.ledger.serviceCents - a.state.lastReport!.ledger.serviceCents).toBe(halalMonthlyCents(2015));
  });
});
