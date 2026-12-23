import { describe, expect, it } from 'vitest';
import { memoryStore } from '../platform';
import { monthIndex } from '../sim/calendar';
import { answer, endMonth, fromRun, newModel, type GameModel } from './game';
import { autosave, startGame } from './persist';

/** Leaves every rush offer to the staff. */
function skipRushes(m: GameModel): GameModel {
  let model = m;
  while (model.pending[0]?.rush || model.pending[0]?.trick) model = answer(model, model.pending[0].rush ? 'delegate' : 'skip');
  return model;
}

/** First choice, except rush offers, which go to the staff so no rush is left open. */
const safeChoice = (m: GameModel): string => (m.pending[0]!.rush ? 'delegate' : m.pending[0]!.choices[0]!.id);

function untilDecision(m: GameModel, limit = 40): GameModel {
  let model = m;
  for (let i = 0; i < limit && model.pending.length === 0; i++) model = skipRushes(endMonth(model));
  return model;
}

describe('simulation events in the UI', () => {
  it('turns a pending event into a decision, then shows the outcome', () => {
    let m = untilDecision(newModel('ui-events'));
    const d = m.pending[0]!;
    expect(d.eventId).toBeDefined();
    expect(m.speed).toBe('paused');
    const before = m.actions.length;
    expect(endMonth(m).state.month).toBe(m.state.month);
    m = answer(m, d.choices[0]!.id);
    expect(m.actions.length).toBe(before + 1);
    expect(m.actions[m.actions.length - 1]).toEqual({ type: 'choose', eventId: d.eventId, choiceId: d.choices[0]!.id });
    expect(m.pending[0]?.id.startsWith('outcome:')).toBe(true);
    m = skipRushes(answer(m, 'continue'));
    expect(m.pending).toEqual([]);
  });

  it('adds the history note for the Sourced haze event only', () => {
    let m = newModel('ui-haze');
    while (m.state.month < monthIndex(2015, 9)) {
      while (m.pending.length > 0) m = answer(m, safeChoice(m));
      m = endMonth(m);
    }
    while (m.pending[0] && m.pending[0].eventId !== 'haze2015') m = answer(m, safeChoice(m));
    expect(m.pending[0]?.eventId).toBe('haze2015');
    m = answer(m, 'carryOn');
    expect(m.pending[0]?.note?.text).toContain('471');
  });

  it('does not answer an event without a choice', () => {
    const m = untilDecision(newModel('ui-nochoice'));
    expect(answer(m)).toBe(m);
  });
});

describe('autosave and resume', () => {
  it('resumes where the player left off with one line', () => {
    const store = memoryStore();
    let m = newModel('resume');
    for (let i = 0; i < 5; i++) {
      const prev = m;
      m = endMonth(m);
      while (m.pending.length > 0) m = answer(m, safeChoice(m));
      autosave(prev, m, store);
    }
    const start = startGame('', store);
    expect(start.model.state).toEqual(m.state);
    expect(start.model.actions).toEqual(m.actions);
    expect(start.resume).toMatch(/^You left off in Jun 2015 with \$/);
  });

  it('starts fresh with ?new', () => {
    const store = memoryStore();
    const m = endMonth(newModel('fresh'));
    autosave(newModel('fresh'), m, store);
    expect(startGame('?new', store).model.state.month).toBe(newModel().state.month);
  });

  it('rebuilds the same decisions from a saved state', () => {
    const m = untilDecision(newModel('rebuild'));
    expect(fromRun(m.state, m.actions).pending.map((d) => d.id)).toEqual(m.pending.map((d) => d.id));
  });
});
