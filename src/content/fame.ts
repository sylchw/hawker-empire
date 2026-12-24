/** Fame channels from docs/game_design.md section 13. Dates are real; sizes are design estimates. */
export const FAME = {
  /** Buzz is 0 to 100; each point adds this much demand. */
  demandPerBuzzPct: 1,
  maxBuzz: 100,
  /** Share of buzz that fades each month. */
  fadePct: 15,
  /** Word of mouth: reputation above this adds buzz slowly, every month. */
  wordOfMouthFrom: 50,
  wordOfMouthPer10: 1,
  /** Each point of event fame adds this much buzz a month; food blogs, from August 2006, add half again. */
  buzzPerEventPoint: 5,
  blogsFrom: { year: 2006, month: 8 },
  blogBoostPct: 150,
  /** The star guide, from July 2016: judged each July. */
  starFrom: { year: 2016, month: 7 },
  starMonth: 7,
  starReputation: 75,
  starChancePct: 40,
  keepReputation: 68,
  starDemandPct: 30,
  /** Raised expectations: a starred stall's quality counts for a little less. */
  starQualityPct: 95,
  lostStarDemandPct: -15,
  lostStarMonths: 6,
  /** Short videos, from 2020: enormous, brief and unpredictable. */
  videosFrom: { year: 2020, month: 1 },
  videoBaseChancePct: 2,
  videoChancePerBuzz10: 1,
  videoDemandPct: 80,
} as const;

export type FameChannel = 'wordOfMouth' | 'blog' | 'star' | 'lostStar' | 'video';
