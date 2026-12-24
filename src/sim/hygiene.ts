import { HYGIENE, type Cleaning, type Grade } from '../content/hygiene';
import type { ActionResult } from './actions';
import type { GameState } from './state';
import { monthIndex, yearOf } from './calendar';
import { clamp, divRound, hashText, lookup } from './intmath';

export interface HygieneState {
  readonly level: number;
  readonly cleaning: Cleaning;
  readonly equipment: boolean;
  readonly course: boolean;
  /** Demerit points from inspections, with the month they were given. */
  readonly points: readonly { readonly month: number; readonly points: number }[];
  /** Days closed by a suspension, served in the coming month. */
  readonly suspendDays: number;
  readonly trustPct: number;
  /** End-of-month levels, newest last, for the track record. */
  readonly history?: readonly number[];
  /** Grade from the last yearly visit, before track-record grades. */
  readonly visitGrade?: Grade | null;
  /** Months of past suspensions. */
  readonly suspensions?: readonly number[];
}

/** What happened to hygiene in one month, for the report. */
export interface HygieneNote {
  readonly inspected: boolean;
  readonly points: number;
  readonly suspendedDays: number;
  readonly levelChange: number;
  /** Too many suspensions: the licence is cancelled. */
  readonly licenceLost?: boolean;
}

export const newHygiene = (): HygieneState => ({ level: HYGIENE.startLevel, cleaning: 'normal', equipment: false, course: false, points: [], suspendDays: 0, trustPct: 100 });

export function gradeOf(level: number, month: number): Grade | null {
  if (month < monthIndex(HYGIENE.gradesFrom.year, HYGIENE.gradesFrom.month)) return null;
  return HYGIENE.grades.find((g) => level >= g.minLevel)!.grade;
}

const trackStart = () => monthIndex(HYGIENE.trackRecordFrom.year, HYGIENE.trackRecordFrom.month);

/** Average level over the track-record window, counting this month. */
export function trackAverage(h: HygieneState): number {
  const past = [...(h.history ?? []), h.level].slice(-HYGIENE.trackRecordMonths);
  return divRound(past.reduce((a, b) => a + b, 0), past.length);
}

/** The grade on the stall's sign: yearly visit before 2026, track record after. */
export function shownGrade(h: HygieneState, month: number): Grade | null {
  if (month >= trackStart()) return HYGIENE.trackGrades.find((g) => trackAverage(h) >= g.minLevel)!.grade;
  return h.visitGrade ?? gradeOf(h.level, month);
}

/** Points given in the twelve months up to and including `month`. */
export const pointsInWindow = (h: HygieneState, month: number): number =>
  h.points.filter((p) => p.month > month - HYGIENE.windowMonths && p.month <= month).reduce((s, p) => s + p.points, 0);

/** Appeal from cleanliness and trust, 100 = normal. */
export function hygieneAppealPct(h: HygieneState, month: number): number {
  const shown = shownGrade(h, month);
  const table = month >= trackStart() ? HYGIENE.trackGrades : HYGIENE.grades;
  const g = shown ? table.find((x) => x.grade === shown)! : HYGIENE.grades.find((x) => h.level >= x.minLevel)!;
  return divRound(g.appealPct * h.trustPct, 100);
}

/** Share of the month the stall can trade, after a suspension. */
export const openDaysPct = (h: HygieneState): number => divRound((HYGIENE.tradingDays - h.suspendDays) * 100, HYGIENE.tradingDays);

export const cleaningCostCents = (h: HygieneState): number => HYGIENE.cleaning[h.cleaning].costCents;

export interface HygieneMonth {
  readonly seed: string;
  readonly month: number;
  /** Share of capacity used this month. */
  readonly busyPct: number;
  /** Highest fatigue in the crew. */
  readonly fatigue: number;
  /** Extra level a month, from the Clean counter trick. */
  readonly bonus?: number;
}

/** Which suspension in a row the newest one is: each counts as a repeat if it came within 12 months of the one before. */
export function repeatStep(months: readonly number[]): number {
  let step = 1;
  for (let i = months.length - 1; i > 0 && months[i]! - months[i - 1]! <= HYGIENE.repeatWithinMonths; i--) step++;
  return step;
}

/** Ends a month: the level moves, an inspector may call, and 12 points in 12 months suspends the stall. */
export function stepHygiene(h: HygieneState, m: HygieneMonth): { hygiene: HygieneState; note: HygieneNote } {
  const change =
    HYGIENE.cleaning[h.cleaning].change +
    (h.equipment ? HYGIENE.equipmentChange : 0) +
    (h.course ? HYGIENE.courseChange : 0) +
    (m.bonus ?? 0) -
    lookup(HYGIENE.busyLoad, m.busyPct) -
    lookup(HYGIENE.tiredLoad, m.fatigue);
  const level = clamp(h.level + change, 0, 100);
  const roll = (what: string) => hashText(`${m.seed}/hygiene/${what}/${m.month}`);
  const inspected = yearOf(m.month) >= HYGIENE.pointsFromYear && roll('visit') % 100 < HYGIENE.inspectionPct;
  const given = inspected ? HYGIENE.lapsePoints.find(([min]) => level >= min)![1] : 0;
  const points = given > 0 ? [...h.points, { month: m.month, points: given }] : h.points;
  const kept = points.filter((p) => p.month > m.month - HYGIENE.windowMonths);
  const suspend = kept.reduce((s, p) => s + p.points, 0) >= HYGIENE.suspendAtPoints;
  const suspensions = suspend ? [...(h.suspensions ?? []), m.month] : (h.suspensions ?? []);
  const step = suspend ? repeatStep(suspensions) : 0;
  const licenceLost = step >= HYGIENE.cancelAt;
  const days = suspend && !licenceLost ? HYGIENE.suspendDays[step - 1]! : 0;
  const trustPct = suspend ? Math.max(0, h.trustPct - HYGIENE.trustLossPct) : Math.min(100, h.trustPct + HYGIENE.trustRecoverPct);
  return {
    hygiene: {
      ...h,
      level,
      points: suspend ? [] : kept,
      suspendDays: days,
      trustPct,
      history: [...(h.history ?? []), level].slice(-HYGIENE.trackRecordMonths),
      visitGrade: (m.month % 12) + 1 === HYGIENE.gradingMonth ? gradeOf(level, m.month) : (h.visitGrade ?? null),
      suspensions,
    },
    note: { inspected, points: given, suspendedDays: days, levelChange: level - h.level, ...(licenceLost ? { licenceLost } : {}) },
  };
}

export type HygieneAction =
  | { readonly type: 'setCleaning'; readonly cleaning: Cleaning }
  | { readonly type: 'buyHygieneEquipment' }
  | { readonly type: 'hygieneCourse' };

export function applyHygiene(state: GameState, action: HygieneAction): ActionResult {
  const h = state.hygiene;
  if (!state.stall) return { ok: false, error: 'no-stall' };
  if (action.type === 'setCleaning') {
    if (!(action.cleaning in HYGIENE.cleaning)) return { ok: false, error: 'bad-cleaning' };
    return { ok: true, state: { ...state, hygiene: { ...h, cleaning: action.cleaning } }, rewards: [] };
  }
  const buy = action.type === 'buyHygieneEquipment';
  if (buy ? h.equipment : h.course) return { ok: false, error: 'already-done' };
  const cost = buy ? HYGIENE.equipmentCents : HYGIENE.courseCents;
  if (state.cashCents < cost) return { ok: false, error: 'not-enough-cash' };
  return { ok: true, state: { ...state, cashCents: state.cashCents - cost, hygiene: { ...h, ...(buy ? { equipment: true } : { course: true }) } }, rewards: [{ size: 'small', reason: 'reward.hygieneUpgrade' }] };
}
