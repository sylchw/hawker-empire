import { describe, expect, it } from 'vitest';
import { EVENTS } from '../content/events';
import { applyAction } from './actions';
import { playMonth, type Chooser } from './autoplay';
import { monthIndex } from './calendar';
import { eligible, eventById, modifiersAt } from './events';
import { seedStream, Stream } from './rng';
import { withBaselineAssistant } from './staff';
import { newGame as freshGame, type GameState } from './state';

/** A rich stall that keeps itself spotless, so decades of play never lose the licence. */
const newGame = (...a: Parameters<typeof freshGame>): GameState => {
  const s = withBaselineAssistant(freshGame(...a));
  return { ...s, cashCents: 1_000_000_000, hygiene: { ...s.hygiene, level: 100, cleaning: 'thorough', equipment: true, course: true } };
};

const noRandom = (s: GameState): GameState => ({ ...s, events: { ...s.events, deck: [], nextRandomMonth: 1_000_000 } });

function advanceTo(state: GameState, month: number, chooser?: Chooser): GameState {
  let s = state;
  while (s.month < month) s = playMonth(s, chooser).state;
  return s;
}

const pick = (choice: string): Chooser => (_s, _e, ids) => (ids.includes(choice) ? choice : ids[0]!);

describe('event engine', () => {
  it('warns a month ahead, then pauses for the haze in September 2015', () => {
    let s = advanceTo(noRandom(newGame('2015', 'haze')), monthIndex(2015, 8));
    expect(s.events.news.map((n) => n.text)).toContain('event.haze2015.warning');
    expect(s.events.pending).toEqual([]);
    s = playMonth(s).state;
    expect(s.month).toBe(monthIndex(2015, 9));
    expect(s.events.pending.map((p) => p.eventId)).toEqual(['haze2015']);
    expect(applyAction(s, { type: 'endMonth' })).toEqual({ ok: false, error: 'decision-pending' });
  });

  it('starts and ends each effect on the right month', () => {
    let s = advanceTo(noRandom(newGame('2015', 'timing')), monthIndex(2015, 9));
    const r = applyAction(s, { type: 'choose', eventId: 'haze2015', choiceId: 'carryOn' });
    if (!r.ok) throw new Error(r.error);
    s = r.state;
    expect(modifiersAt(s.events, monthIndex(2015, 8)).demandPct).toBe(100);
    expect(modifiersAt(s.events, monthIndex(2015, 9)).demandPct).toBe(70);
    expect(modifiersAt(s.events, monthIndex(2015, 10)).demandPct).toBe(70);
    expect(modifiersAt(s.events, monthIndex(2015, 11)).demandPct).toBe(100);
    const reports: Record<number, number> = {};
    for (let i = 0; i < 3; i++) {
      s = playMonth(s).state;
      reports[s.lastReport!.month] = s.lastReport!.effects.length;
    }
    expect(reports).toEqual({ [monthIndex(2015, 9)]: 1, [monthIndex(2015, 10)]: 1, [monthIndex(2015, 11)]: 0 });
  });

  it('delays effects by their start offset', () => {
    let s = advanceTo(noRandom(newGame('2015', 'star')), monthIndex(2016, 7));
    const r = applyAction(s, { type: 'choose', eventId: 'starGuide2016', choiceId: 'polish' });
    if (!r.ok) throw new Error(r.error);
    s = r.state;
    const at = (m: number) => modifiersAt(s.events, monthIndex(2016, 1) + m - 1);
    expect([6, 7, 8, 9, 10].map((m) => at(m).ingredientCostPct)).toEqual([100, 110, 110, 110, 100]);
    expect([7, 8, 13, 14].map((m) => at(m).reputation)).toEqual([0, 1, 1, 0]);
  });

  it('shows history notes only for Sourced events', () => {
    const sourced = new Set(EVENTS.filter((e) => e.status === 'sourced').map((e) => e.id));
    let notes = 0;
    for (let i = 0; i < 20; i++) {
      const s = advanceTo(newGame('2015', `notes-${i}`), monthIndex(2026, 12));
      for (const o of s.events.history) {
        if (o.historyNote !== undefined) {
          notes++;
          expect(sourced.has(o.eventId)).toBe(true);
          expect(o.historyNote).toBe(eventById(o.eventId).historyNote);
        } else {
          expect(sourced.has(o.eventId) && eventById(o.eventId).historyNote !== undefined).toBe(false);
        }
      }
    }
    expect(notes).toBeGreaterThan(0);
  });

  it('never repeats a random card before every other eligible card has been seen', () => {
    let reshuffles = 0;
    for (let i = 0; i < 30; i++) {
      const rng = new Stream(seedStream(`deck-${i}`, 'events'));
      const chooser: Chooser = (_s, _e, ids) => ids[rng.below(ids.length)]!;
      // The long 1965 run draws enough cards to go through the deck more than once.
      let s = newGame('1965', `deck-${i}`);
      let lastRandom = '';
      while (s.month < monthIndex(2026, 12)) {
        const deck = s.events.deck;
        const next = playMonth(s, chooser).state;
        const drawn = next.events.pending.map((p) => p.eventId).filter((id) => eventById(id).kind === 'random');
        for (const id of drawn) {
          expect(id).not.toBe(lastRandom);
          lastRandom = id;
          if (deck.includes(id)) continue;
          // A card from a fresh deck: nothing left in the old deck could have been drawn.
          reshuffles++;
          const ctx = { situation: '1965' as const, month: s.month + 1, stage: 'stall' as const };
          expect(deck.filter((d) => eligible(eventById(d), next.events, ctx))).toEqual([]);
        }
        s = next;
      }
    }
    expect(reshuffles).toBeGreaterThan(30);
  });

  it('spaces random cards four to eight months apart, with at most two running', () => {
    let s = newGame('2015', 'gaps');
    const drawn: number[] = [];
    while (s.month < monthIndex(2026, 12)) {
      for (const p of s.events.pending) if (eventById(p.eventId).kind === 'random') drawn.push(p.month);
      const ids = new Set(s.events.active.filter((a) => a.fromMonth <= s.month && s.month < a.toMonth && eventById(a.eventId).kind === 'random').map((a) => a.eventId));
      expect(ids.size).toBeLessThanOrEqual(2);
      s = playMonth(s, pick('apologise')).state;
    }
    for (let k = 1; k < drawn.length; k++) {
      const gap = drawn[k]! - drawn[k - 1]!;
      expect(gap).toBeGreaterThanOrEqual(4);
      expect(gap).toBeLessThanOrEqual(16);
    }
  });

  it('rejects answers to the wrong event or an unknown choice', () => {
    const s = advanceTo(noRandom(newGame('2015', 'wrong')), monthIndex(2015, 9));
    expect(applyAction(s, { type: 'choose', eventId: 'starGuide2016', choiceId: 'polish' })).toEqual({ ok: false, error: 'wrong-decision' });
    expect(applyAction(s, { type: 'choose', eventId: 'haze2015', choiceId: 'nope' })).toEqual({ ok: false, error: 'bad-choice' });
    expect(applyAction(newGame('2015', 'none'), { type: 'choose', eventId: 'haze2015', choiceId: 'masks' }).ok).toBe(false);
  });
});

describe('deck filters', () => {
  const card = eventById('waitArgument');
  const base = newGame('2015', 'filters').events;
  const ctx = { situation: '2015' as const, month: monthIndex(2017, 1), stage: 'stall' as const };
  const seen = (n: number, choiceId = 'apologise') => ({ ...base, history: Array.from({ length: n }, (_, i) => ({ eventId: card.id, choiceId, month: i, result: '' })) });

  it('filters by year and situation', () => {
    expect(eligible(card, base, ctx)).toBe(true);
    expect(eligible({ ...card, years: { from: 2020, to: 2026 } }, base, ctx)).toBe(false);
    expect(eligible({ ...card, situations: ['1965'] }, base, ctx)).toBe(false);
  });

  it('filters by stage', () => {
    expect(eligible({ ...card, stages: ['stall'] }, base, { ...ctx, stage: 'fair' })).toBe(false);
    expect(eligible({ ...card, stages: ['stall'] }, base, ctx)).toBe(true);
  });

  it('filters by what the player has done', () => {
    const after = { ...card, id: 'x', after: { event: card.id, choice: 'joke' } };
    expect(eligible(after, seen(1), ctx)).toBe(false);
    expect(eligible(after, seen(1, 'joke'), ctx)).toBe(true);
    const notAfter = { ...card, id: 'x', notAfter: { event: card.id } };
    expect(eligible(notAfter, base, ctx)).toBe(true);
    expect(eligible(notAfter, seen(1), ctx)).toBe(false);
  });

  it('retires a card after four showings in one run', () => {
    expect(eligible(card, seen(3), ctx)).toBe(true);
    expect(eligible(card, seen(4), ctx)).toBe(false);
  });
});
