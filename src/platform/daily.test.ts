import { describe, expect, it } from "vitest";
import { daysPlayed, loadDaily, recordDaily } from "./daily";
import { memoryStore } from "./store";

describe("Daily Rush record", () => {
  it("today's rush counts once; earlier days are practice; days played never resets", () => {
    const store = memoryStore();
    let rec = loadDaily(store);
    const first = recordDaily(store, rec, 41, 41, {
      stars: 2,
      served: 30,
      bestStreak: 12,
    });
    expect(first.counted).toBe(true);
    rec = first.rec;
    expect(
      recordDaily(store, rec, 41, 41, { stars: 3, served: 40, bestStreak: 30 })
        .counted,
    ).toBe(false);
    expect(
      recordDaily(store, rec, 40, 41, { stars: 3, served: 40, bestStreak: 30 })
        .counted,
    ).toBe(false);
    expect(loadDaily(store).results["41"]).toEqual({
      stars: 2,
      served: 30,
      bestStreak: 12,
    });
    rec = recordDaily(store, rec, 45, 45, {
      stars: 1,
      served: 10,
      bestStreak: 3,
    }).rec;
    expect(daysPlayed(loadDaily(store))).toBe(2);
    store.set("he.daily", "{bad");
    expect(daysPlayed(loadDaily(store))).toBe(0);
  });
});
