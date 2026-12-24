import { describe, expect, it } from 'vitest';
import { FAME } from '../content/fame';
import { playMonth } from './autoplay';
import { monthIndex } from './calendar';
import { fameLines, newFame, stepFame } from './fame';
import { newGame, type GameState } from './state';

const quiet = (s: GameState): GameState => ({ ...s, events: { ...s.events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER } });
const m = (month: number, over: Partial<{ reputation: number; eventFame: number; grade: string | null }> = {}) => ({ seed: 'fame', month, reputation: 50, eventFame: 0, grade: 'A', ...over });

describe('fame', () => {
  it('word of mouth builds slowly from a good name and lasts', () => {
    let f = newFame();
    for (let i = 0; i < 24; i++) f = stepFame(f, m(monthIndex(2015, 1) + i, { reputation: 80 }));
    expect(f.buzz).toBeGreaterThan(10);
    const after = stepFame(f, m(monthIndex(2017, 1), { reputation: 50 }));
    expect(after.buzz).toBeGreaterThan(f.buzz / 2);
  });

  it('food blogs from August 2006 make event fame count for more', () => {
    const before = stepFame(newFame(), m(monthIndex(2006, 7), { eventFame: 2 })).buzz;
    const after = stepFame(newFame(), m(monthIndex(2006, 8), { eventFame: 2 })).buzz;
    expect(after).toBeGreaterThan(before);
  });

  it('the star guide judges each July from 2016, and losing a star hurts for months', () => {
    const july = (y: number) => monthIndex(y, 7);
    expect(stepFame(newFame(), m(july(2015), { reputation: 90 })).star).toBe(false);
    const years = Array.from({ length: 10 }, (_, i) => 2016 + i);
    const won = years.find((y) => stepFame(newFame(), m(july(y), { reputation: 90 })).star)!;
    expect(won).toBeDefined();
    const starred = stepFame(newFame(), m(july(won), { reputation: 90 }));
    expect(fameLines(starred, july(won) + 1).map((l) => l.channel)).toContain('star');
    const lost = stepFame(starred, m(july(won + 1), { reputation: 60 }));
    expect(lost.star).toBe(false);
    expect(fameLines(lost, july(won + 1) + 1).map((l) => l.channel)).toContain('lostStar');
    expect(fameLines(lost, july(won + 1) + 1 + FAME.lostStarMonths).map((l) => l.channel)).not.toContain('lostStar');
  });

  it('short videos only from 2020, and a viral month names itself', () => {
    const months = Array.from({ length: 120 }, (_, i) => monthIndex(2015, 1) + i);
    const viral = months.filter((x) => stepFame({ ...newFame(), buzz: 60 }, m(x)).videoMonth === x + 1);
    expect(viral.length).toBeGreaterThan(0);
    expect(Math.min(...viral) + 1).toBeGreaterThanOrEqual(monthIndex(2020, 1));
    expect(fameLines({ ...newFame(), videoMonth: 500 }, 500)).toEqual([{ channel: 'video', demandPct: FAME.videoDemandPct }]);
  });

  it('going viral with one tired cook overflows the queue and costs reputation', () => {
    const s = quiet(newGame('2015', 'viral'));
    const month = monthIndex(2021, 3);
    const tired: GameState = { ...s, month, stall: { ...s.stall!, leaseEndMonth: month + 36 }, cashCents: 10_000_000, crew: { ...s.crew, assistant: null, ownerFatigue: 80 } };
    const calm = playMonth(tired).state.lastReport!;
    const viral = playMonth({ ...tired, fame: { ...tired.fame, videoMonth: month } }).state.lastReport!;
    expect(viral.walkedAway).toBeGreaterThan(calm.walkedAway);
    expect(viral.reputationChange).toBeLessThan(calm.reputationChange);
    expect(viral.fame!.map((l) => l.channel)).toContain('video');
  });
});
