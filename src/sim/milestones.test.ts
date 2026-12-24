import { describe, expect, it } from 'vitest';
import { monthIndex } from './calendar';
import { stepMilestones } from './milestones';
import { newGame, type GameState } from './state';

const stall = (month: number, opened: number): GameState => {
  const s = newGame('2015', 'milestones');
  return { ...s, month, stall: { ...s.stall!, openedMonth: opened, leaseEndMonth: month + 36 } };
};

describe('big moments later in a run', () => {
  it('each full year at the stall is a big moment that adds buzz', () => {
    const opened = monthIndex(2015, 3);
    const prev = stall(monthIndex(2018, 2), opened);
    const r = stepMilestones(prev, stall(monthIndex(2018, 3), opened), 0);
    expect(r.rewards).toEqual([{ size: 'big', reason: 'reward.anniversary' }]);
    expect(r.state.fame.buzz).toBe(prev.fame.buzz + 5);
    expect(stepMilestones(prev, stall(monthIndex(2018, 4), opened), 0).rewards).toEqual([]);
  });

  it('crossing a plates milestone is a big moment, once', () => {
    const s = { ...stall(monthIndex(2016, 6), monthIndex(2015, 3)), platesServed: 49_000 };
    expect(stepMilestones(s, s, 2_000).rewards.map((x) => x.reason)).toEqual(['reward.platesMilestone']);
    expect(stepMilestones({ ...s, platesServed: 51_000 }, s, 2_000).rewards).toEqual([]);
  });

  it('winning a star is a big moment', () => {
    const s = stall(monthIndex(2017, 7), monthIndex(2015, 3));
    expect(stepMilestones(s, { ...s, fame: { ...s.fame, star: true } }, 0).rewards.map((x) => x.reason)).toContain('reward.star');
  });
});
