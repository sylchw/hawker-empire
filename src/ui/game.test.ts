import { describe, expect, it } from 'vitest';
import { demoDecision, demoDecisionTwo } from './demoDecisions';
import { answer, endMonth, enqueue, newModel, setSpeed, toggleSpeed } from './game';

describe('game model', () => {
  it('records applied actions and advances the month', () => {
    const m = endMonth(newModel());
    expect(m.state.month).toBe(newModel().state.month + 1);
    expect(m.actions).toEqual([{ type: 'endMonth' }]);
  });

  it('pauses on a decision and restores the speed after the last answer', () => {
    let m = setSpeed(newModel(), 4);
    m = enqueue(m, [demoDecision(), demoDecisionTwo()]);
    expect(m.speed).toBe('paused');
    expect(setSpeed(m, 1).speed).toBe('paused');
    m = answer(m);
    expect(m.pending).toHaveLength(1);
    expect(m.speed).toBe('paused');
    m = answer(m);
    expect(m.pending).toHaveLength(0);
    expect(m.speed).toBe(4);
  });

  it('keeps the original resume speed when decisions arrive while one is open', () => {
    let m = setSpeed(newModel(), 2);
    m = enqueue(m, [demoDecision()]);
    m = enqueue(m, [demoDecisionTwo()]);
    expect(answer(answer(m)).speed).toBe(2);
  });

  it('toggles between paused and the last running speed', () => {
    let m = setSpeed(newModel(), 2);
    m = toggleSpeed(m);
    expect(m.speed).toBe('paused');
    expect(toggleSpeed(m).speed).toBe(2);
  });
});
