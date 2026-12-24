export const EVENT_RULES = {
  randomGapMin: 4,
  randomGapMax: 8,
  /** First random card waits at least this long after the run starts. */
  firstRandomDelay: 3,
  maxActiveRandom: 2,
  /** A random card is retired once it has come up this many times in one run. */
  maxPerRun: 4,
  newsKept: 5,
  /** Extra demand per point of event fame, until the fame system in T2.13. */
  famePct: 5,
} as const;
