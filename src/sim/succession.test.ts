import { describe, expect, it } from 'vitest';
import { SUCCESSORS } from '../content/successors';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { monthIndex } from './calendar';
import { withBaselineAssistant } from './staff';
import { newGame, type GameState } from './state';
import { prepareBlocker, successionCapacityPct, successionOf, tiredPct } from './succession';

const ok = (s: GameState, a: Parameters<typeof applyAction>[1]): GameState => {
  const r = applyAction(s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
};

function at(year: number): GameState {
  const s = withBaselineAssistant(newGame('1997', 'succession'));
  const month = monthIndex(year, 1);
  return {
    ...s,
    month,
    cashCents: 50_000_000,
    stall: { ...s.stall!, leaseEndMonth: month + 60 },
    tricks: { ...s.tricks, owned: [{ id: 'secretChilli', level: 2 }, { id: 'secondWok', level: 1 }, { id: 'nightOwl', level: 3 }] },
    events: { ...s.events, deck: [], nextRandomMonth: 1_000_000 },
  };
}

describe('founder age and successors', () => {
  it('the founder starts to tire after twelve years and loses at most a fifth of their plates', () => {
    expect(tiredPct(at(2008))).toBe(0);
    expect(tiredPct(at(2010))).toBe(2);
    expect(tiredPct(at(2015))).toBe(12);
    expect(tiredPct(at(2026))).toBe(20);
    expect(tiredPct({ ...newGame('2015', 'x'), month: monthIndex(2026, 12) })).toBe(0);
  });

  it('a successor can be prepared after eight years, and hands over after one more year', () => {
    expect(prepareBlocker(at(2004))).toBe('too-soon');
    let s = ok(at(2010), { type: 'prepareSuccessor', kind: 'apprentice' });
    expect(applyAction(s, { type: 'handOver', keep: [] })).toEqual({ ok: false, error: 'not-ready' });
    for (let i = 0; i < 12; i++) s = playMonth(s).state;
    expect(applyAction(s, { type: 'handOver', keep: ['secretChilli', 'secondWok', 'nightOwl'] })).toEqual({ ok: false, error: 'bad-keep' });
    expect(applyAction(s, { type: 'handOver', keep: ['notOwned'] })).toEqual({ ok: false, error: 'bad-keep' });
  });

  for (const d of SUCCESSORS) {
    it(`a ${d.kind} takes over, keeps two tricks, and brings their own strength and weakness`, () => {
      let s = ok(at(2012), { type: 'prepareSuccessor', kind: d.kind });
      for (let i = 0; i < 12; i++) s = playMonth(s).state;
      s = { ...s, tricks: at(2012).tricks };
      const before = successionCapacityPct(s);
      const r = applyAction(s, { type: 'handOver', keep: ['secretChilli', 'nightOwl'] });
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.rewards).toEqual([{ size: 'big', reason: 'reward.handover' }]);
      const after = r.state;
      expect(after.tricks.owned).toEqual([{ id: 'secretChilli', level: 2 }, { id: 'nightOwl', level: 3 }]);
      expect(successionOf(after)).toMatchObject({ successor: d.kind, handovers: 1, preparing: null, since: s.month });
      expect(tiredPct(after)).toBe(0);
      expect(successionCapacityPct(after)).toBe(100 + d.capacityPct);
      expect(successionCapacityPct(after)).toBeGreaterThan(before);
    });
  }

  it('a successor can hand over in turn, years later', () => {
    let s = ok(at(2006), { type: 'prepareSuccessor', kind: 'child' });
    for (let i = 0; i < 12; i++) s = playMonth(s).state;
    s = ok({ ...s, tricks: at(2006).tricks }, { type: 'handOver', keep: ['secretChilli'] });
    expect(prepareBlocker(s)).toBe('too-soon');
    s = { ...s, month: s.month + 8 * 12, stall: { ...s.stall!, leaseEndMonth: s.month + 8 * 12 + 60 } };
    expect(prepareBlocker(s)).toBeNull();
  });
});

describe('the handover in the legacy', () => {
  it('a handover adds heritage and gives the Passed It On ending to a single stall', async () => {
    const { legacyOf } = await import('./legacy');
    const s = at(2026);
    const handed = { ...s, succession: { since: s.month - 60, successor: 'apprentice' as const, preparing: null, handovers: 1 } };
    expect(legacyOf(handed).heritage - legacyOf(s).heritage).toBe(15);
    expect(legacyOf(handed).title).toBe('passedItOn');
    expect(legacyOf({ ...handed, closed: true }).title).toBe('closedWithDignity');
  });
});
