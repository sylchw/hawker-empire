import type { StaffCandidate } from './types';

type Curve = readonly (readonly [number, number])[];

export const HIRING = {
  /** The owner cooking alone. */
  owner: { stamina: 60 },
  /** Solo capacity as a percentage of the dish's full-crew capacity. */
  soloCapacityPct: 84,
  /** Capacity an assistant adds, in points of full-crew capacity: speed × this + skill × that, over 100. */
  assistantSpeedWeight: 30,
  assistantSkillWeight: 15,
  /** Effective stamina to capacity percentage. */
  staminaCapacity: [[0, 50], [60, 100], [100, 112]] as Curve,
  /** Fatigue points that count against stamina, per 10. */
  fatigueToStaminaPer10: 6,
  /** Load (customers attracted as a percentage of capacity) to monthly fatigue change. */
  fatigueByLoad: [[0, -14], [70, -14], [90, -3], [100, 4], [115, 10], [130, 15], [170, 22]] as Curve,
  /** Highest fatigue before the extra quality loss starts, then the loss in quality points. */
  fatigueToQuality: [[0, 0], [40, 0], [70, 10], [100, 24]] as Curve,
  /** Fatigue above this wears down loyalty. */
  loyaltyWearFatigue: 55,
  loyaltyWearPerStep: 1,
  loyaltyWearStep: 8,
  loyaltyRecover: 1,
  warnLoyalty: 38,
  quitLoyalty: 22,
  /** Quality points per skill point above 50, over 5. */
  skillQualityDivisor: 5,
  /** Trait effects. */
  traits: {
    regularsLoveHer: { demandPct: 6 },
    lateNeverSick: { fatigueGainPct: 70 },
    quickHands: { capacityPct: 6 },
    carefulCook: { qualityPct: 4, capacityPct: -3 },
  } as Readonly<Record<string, { demandPct?: number; fatigueGainPct?: number; capacityPct?: number; qualityPct?: number }>>,
  offerSize: 2,
  /** Applicants each time the offer is drawn, falling as fewer people take up hawker work. */
  applicantsByYear: [[1965, 4], [1990, 3], [2005, 2], [2019, 2], [2020, 1], [2024, 1]] as Curve,
  /** From January 2025 more long-term visit pass holders may be hired as assistants. */
  ltvpFromYear: 2025,
  ltvpExtra: 1,
  /** Training: a fee, two months of owner time, and a lasting lift to skill and speed. */
  training: { cents: 50_000, months: 2, capacityLossPct: 10, skillPerLevel: 10, speedPerLevel: 10, maxLevel: 2 },
  /** A trained assistant with this many months at the stall may leave to open a rival stall. */
  leaving: { minTenureMonths: 18, chancePct: 4, qualityPerLevel: 10 },
  /** Family helps out for a while, once a year, for no wage. */
  family: { months: 2, capacityPct: 8, everyMonths: 12 },
} as const;

/** The assistant every established stall already has; test fixtures and balance use it. */
export const BASELINE_ASSISTANT: StaffCandidate = {
  id: 'baselineAssistant', name: 'staff.baselineAssistant', skill: 50, speed: 55, stamina: 70, loyalty: 70, trait: 'lateNeverSick', wageCents: 320_000,
};
