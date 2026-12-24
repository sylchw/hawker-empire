/** Hygiene tuning. Point values and the 12-in-12 suspension are real; the rest are design estimates. */
export const HYGIENE = {
  startLevel: 80,
  /** Monthly level change by cleaning effort, and its monthly cost. */
  cleaning: {
    light: { change: -3, costCents: -10_000 },
    normal: { change: 1, costCents: 0 },
    thorough: { change: 4, costCents: 15_000 },
  },
  equipmentCents: 150_000,
  equipmentChange: 2,
  courseCents: 30_000,
  courseChange: 1,
  /** Busy months wear the stall down: share of capacity used, then level lost. */
  busyLoad: [[0, 0], [90, 0], [100, 1]] as readonly (readonly [number, number])[],
  /** Tired staff cut corners: fatigue, then level lost. */
  tiredLoad: [[0, 0], [40, 0], [70, 2], [100, 4]] as readonly (readonly [number, number])[],
  /** Chance of an inspection each month, in percent. */
  inspectionPct: 25,
  /** First year demerit points apply (about 1988 in docs/events.md). */
  pointsFromYear: 1988,
  /** Points for a lapse found at inspection, by hygiene level: at or above the first number, those points. */
  lapsePoints: [[70, 0], [45, 4], [0, 6]] as readonly (readonly [number, number])[],
  suspendAtPoints: 12,
  windowMonths: 12,
  suspendDaysMin: 1,
  suspendDaysMax: 3,
  tradingDays: 26,
  /** Trust lost on a suspension, regained a little each month. */
  trustLossPct: 20,
  trustRecoverPct: 4,
  suspendReputation: -2,
  /** Repeated suspensions cost the licence: this many within this many months. Design estimate. */
  cancelAfterSuspensions: 4,
  cancelWindowMonths: 36,
  /** Grades A to D from April 1998, by level, with the appeal each brings. */
  gradesFrom: { year: 1998, month: 4 },
  grades: [
    { grade: 'A', minLevel: 85, appealPct: 104 },
    { grade: 'B', minLevel: 70, appealPct: 100 },
    { grade: 'C', minLevel: 50, appealPct: 94 },
    { grade: 'D', minLevel: 0, appealPct: 85 },
  ],
  /** Before 2026 the grade comes from one visit a year, in this month, and stays until the next. */
  gradingMonth: 7,
  /** From 19 January 2026 the grade is A, B or C from the average level over the past year. */
  trackRecordFrom: { year: 2026, month: 1 },
  trackRecordMonths: 12,
  trackGrades: [
    { grade: 'A', minLevel: 80, appealPct: 104 },
    { grade: 'B', minLevel: 60, appealPct: 100 },
    { grade: 'C', minLevel: 0, appealPct: 92 },
  ],
} as const;

export type Cleaning = keyof typeof HYGIENE.cleaning;
export type Grade = (typeof HYGIENE.grades)[number]['grade'];
