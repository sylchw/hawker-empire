import { describe, expect, it } from 'vitest';
import { daysPlayed, loadDaily, memoryStore, recordDaily } from '../platform';
import { DAILY_TWISTS, dailyFor, dailyNumber, dailyState, shareText } from './daily';
import { rushOrders, rushPrep } from './lunchRush';

describe('Daily Rush', () => {
  it('numbers days from the start, by the local date', () => {
    expect(dailyNumber(new Date(2026, 11, 1, 9))).toBe(1);
    expect(dailyNumber(new Date(2026, 11, 1, 23, 59))).toBe(1);
    expect(dailyNumber(new Date(2027, 0, 10, 0, 1))).toBe(41);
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

  it("today's rush counts once; earlier days are practice; days played never resets", () => {
    const store = memoryStore();
    let rec = loadDaily(store);
    const first = recordDaily(store, rec, 41, 41, { stars: 2, served: 30, bestStreak: 12 });
    expect(first.counted).toBe(true);
    rec = first.rec;
    expect(recordDaily(store, rec, 41, 41, { stars: 3, served: 40, bestStreak: 30 }).counted).toBe(false);
    expect(recordDaily(store, rec, 40, 41, { stars: 3, served: 40, bestStreak: 30 }).counted).toBe(false);
    expect(loadDaily(store).results['41']).toEqual({ stars: 2, served: 30, bestStreak: 12 });
    rec = recordDaily(store, rec, 45, 45, { stars: 1, served: 10, bestStreak: 3 }).rec;
    expect(daysPlayed(loadDaily(store))).toBe(2);
    store.set('he.daily', '{bad');
    expect(daysPlayed(loadDaily(store))).toBe(0);
  });
});
