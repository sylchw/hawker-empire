import { describe, expect, it } from 'vitest';
import { DAILY_TWISTS, dailyFor, dailyNumber, dailyState, shareText } from './daily';
import { rushOrders, rushPrep } from './lunchRush';

describe('Daily Rush', () => {
  it('numbers days from the start, by the local date', () => {
    expect(dailyNumber(2026, 12, 1)).toBe(1);
    expect(dailyNumber(2026, 12, 31)).toBe(31);
    expect(dailyNumber(2027, 1, 10)).toBe(41);
    expect(dailyNumber(2028, 3, 1) - dailyNumber(2028, 2, 28)).toBe(2);
  });

  it('is the same rush for everyone on a day and different on another', () => {
    const a = dailyState(dailyFor(41));
    const b = dailyState(dailyFor(41));
    expect(rushOrders(a, 'normal')).toEqual(rushOrders(b, 'normal'));
    expect(rushOrders(dailyState(dailyFor(42)), 'normal')).not.toEqual(rushOrders(a, 'normal'));
  });

  it('each day has a dish and a twist on the menu or crowd, and every twist turns up', () => {
    const days = Array.from({ length: 60 }, (_, i) => dailyFor(i + 1));
    expect(new Set(days.map((d) => d.dish)).size).toBeGreaterThan(5);
    for (const t of DAILY_TWISTS) expect(days.some((d) => d.twist === t)).toBe(true);
    const wok = days.find((d) => d.twist === 'secondWok')!;
    expect(rushPrep(dailyState(wok)).secondWok).toBe(true);
    const auntie = days.find((d) => d.twist === 'auntieStepsIn')!;
    expect(rushPrep(dailyState(auntie)).helper).toBe(true);
    expect(dailyState(wok).stall!.dish).toBe(wok.dish);
  });

  it('shares in the set format', () => {
    expect(shareText(41, { stars: 3, served: 38, bestStreak: 24 })).toBe('Hawker Empire Daily Rush 41 ⭐⭐⭐ 38 served, best streak 24 🔥');
  });

});
