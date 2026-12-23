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
} as const;

/** The assistant every established stall already has; test fixtures and balance use it. */
export const BASELINE_ASSISTANT: StaffCandidate = {
  id: 'baselineAssistant', name: 'staff.baselineAssistant', skill: 50, speed: 55, stamina: 70, loyalty: 70, trait: 'lateNeverSick', wageCents: 320_000,
};
