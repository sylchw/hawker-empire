import { describe, expect, it } from 'vitest';
import { HYGIENE } from '../content/hygiene';
import { monthIndex } from './calendar';
import { repeatStep, gradeOf, hygieneAppealPct, newHygiene, openDaysPct, pointsInWindow, shownGrade, stepHygiene, type HygieneState } from './hygiene';

const m = (month: number, over: Partial<{ busyPct: number; fatigue: number }> = {}) => ({ seed: 'h', month, busyPct: 50, fatigue: 0, ...over });
const jan15 = monthIndex(2015, 1);

describe('hygiene', () => {
  it('rises with thorough cleaning, equipment and the course, and falls when busy and tired', () => {
    const clean = stepHygiene({ ...newHygiene(), cleaning: 'thorough', equipment: true, course: true }, m(jan15)).hygiene;
    expect(clean.level).toBe(HYGIENE.startLevel + 4 + 2 + 1);
    const worn = stepHygiene({ ...newHygiene(), cleaning: 'light' }, m(jan15, { busyPct: 100, fatigue: 100 })).hygiene;
    expect(worn.level).toBe(HYGIENE.startLevel - 3 - 1 - 4);
  });

  it('gives 0, 4 or 6 points by level when an inspector calls', () => {
    const seen = new Set<number>();
    for (const level of [90, 60, 30]) {
      for (let k = 0; k < 40; k++) {
        const r = stepHygiene({ ...newHygiene(), level }, m(jan15 + k)).note;
        if (r.inspected) seen.add(r.points);
      }
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([0, 4, 6]);
  });

  it('counts points only from the last twelve months', () => {
    const h: HygieneState = { ...newHygiene(), points: [{ month: jan15, points: 6 }, { month: jan15 + 11, points: 4 }] };
    expect(pointsInWindow(h, jan15 + 11)).toBe(10);
    expect(pointsInWindow(h, jan15 + 12)).toBe(4);
  });

  it('suspends the stall for two weeks at 12 points within 12 months, then trust recovers slowly', () => {
    const month = jan15 + 30;
    const visitMonths = Array.from({ length: 120 }, (_, k) => jan15 + k).filter((x) => stepHygiene({ ...newHygiene(), level: 30 }, m(x)).note.inspected);
    const at = visitMonths.find((x) => x > month)!;
    const h: HygieneState = { ...newHygiene(), level: 30, points: [{ month: at - 11, points: 6 }] };
    const r = stepHygiene(h, m(at));
    expect(r.note.points).toBe(6);
    expect(r.note.suspendedDays).toBe(12);
    expect(r.hygiene.points).toEqual([]);
    expect(openDaysPct(r.hygiene)).toBeLessThan(100);
    expect(r.hygiene.trustPct).toBe(80);
    const later = stepHygiene(r.hygiene, m(at + 1)).hygiene;
    expect(later.suspendDays).toBe(0);
    expect(later.trustPct).toBe(84);
    expect(hygieneAppealPct(later, at + 1)).toBeLessThan(hygieneAppealPct({ ...later, trustPct: 100 }, at + 1));
  });

  it('does not suspend when the earlier points have aged out', () => {
    const visit = Array.from({ length: 120 }, (_, k) => jan15 + 13 + k).find((x) => stepHygiene({ ...newHygiene(), level: 30 }, m(x)).note.inspected)!;
    const r = stepHygiene({ ...newHygiene(), level: 30, points: [{ month: visit - 12, points: 6 }] }, m(visit));
    expect(r.note.suspendedDays).toBe(0);
  });

  it('shows grades A to D only from April 1998', () => {
    expect(gradeOf(90, monthIndex(1998, 3))).toBeNull();
    expect([90, 75, 55, 20].map((l) => gradeOf(l, monthIndex(1998, 4)))).toEqual(['A', 'B', 'C', 'D']);
  });
});

describe('track-record grades from January 2026', () => {
  /** Plays 2025 into January 2026; the crammer cleans hard only from April to July, before the yearly visit. */
  function run(crammer: boolean): { dec: string | null; jan: string | null } {
    let h: HygieneState = { ...newHygiene(), level: 85 };
    let dec: string | null = null;
    for (let month = monthIndex(2025, 1); month <= monthIndex(2026, 1); month++) {
      const cal = (month % 12) + 1;
      const cramming = cal >= 4 && cal <= 7 && month < monthIndex(2026, 1);
      const cleaning = crammer ? (cramming ? 'thorough' : 'light') : 'normal';
      h = stepHygiene({ ...h, cleaning }, { seed: 'track', month, busyPct: 50, fatigue: crammer && !cramming ? 70 : 0 }).hygiene;
      if (month === monthIndex(2025, 12)) dec = shownGrade(h, month);
    }
    return { dec, jan: shownGrade(h, monthIndex(2026, 1)) };
  }

  it('a stall that only cleaned before visits drops a grade, a steady one keeps it', () => {
    expect(run(true)).toEqual({ dec: 'A', jan: 'B' });
    expect(run(false)).toEqual({ dec: 'A', jan: 'A' });
  });

  it('uses A, B and C only, from the average of the past year', () => {
    const h = (level: number): HygieneState => ({ ...newHygiene(), level, history: Array.from({ length: 11 }, () => level) });
    expect([90, 70, 30].map((l) => shownGrade(h(l), monthIndex(2026, 2)))).toEqual(['A', 'B', 'C']);
  });
});

describe('the official suspension ladder', () => {
  it('two weeks, then four weeks, then the licence is cancelled, when each comes within 12 months', () => {
    expect(repeatStep([100])).toBe(1);
    expect(repeatStep([100, 110])).toBe(2);
    expect(repeatStep([100, 110, 121])).toBe(3);
    expect(repeatStep([100, 113])).toBe(1);
    expect(repeatStep([100, 113, 120])).toBe(2);
  });

  it('a third suspension in a row cancels the licence', () => {
    const visit = Array.from({ length: 120 }, (_, k) => monthIndex(2017, 1) + k).find((x) => stepHygiene({ ...newHygiene(), level: 30 }, m(x)).note.inspected)!;
    const second = stepHygiene({ ...newHygiene(), level: 30, points: [{ month: visit - 1, points: 6 }], suspensions: [visit - 8] }, m(visit)).note;
    expect(second.suspendedDays).toBe(24);
    const third = stepHygiene({ ...newHygiene(), level: 30, points: [{ month: visit - 1, points: 6 }], suspensions: [visit - 18, visit - 8] }, m(visit)).note;
    expect(third.licenceLost).toBe(true);
  });
});
