import type { Pace } from './types';

type Curve = readonly (readonly [number, number])[];

export const MARKET = {
  /** Appeal of eating somewhere else, on the same scale as stall appeal. */
  elsewhereAppeal: 60,
  openDays: 26,
  cookPlatesPerDay: { fast: 190, medium: 170, slow: 150 } satisfies Record<Pace, number>,
  /** Average plate price at price level 100. */
  basePlateCents: 500,
  /** Queue can grow this far past capacity before people leave. */
  queueLimitPct: 30,
  /** Customer count noise each month, ± this percentage. */
  customerNoisePct: 5,
  /** Reputation 0–100 to appeal percentage. */
  reputationAppeal: [[0, 60], [50, 100], [100, 150]] as Curve,
  /** Price as a percentage of the going rate, to value-for-money percentage. */
  valueForMoney: [[40, 150], [80, 115], [100, 100], [120, 80], [150, 50], [200, 20], [400, 5]] as Curve,
  /** Queue fill (overflow as a percentage of the queue limit) to reputation change per month. */
  queueReputation: [[0, 0], [100, 2], [150, -1], [250, -4], [400, -8]] as Curve,
  startReputation: 50,
} as const;
