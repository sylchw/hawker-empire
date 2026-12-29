/** Successors, docs/game_design.md section 11. Numbers are design estimates. */
export type SuccessorKind = 'child' | 'relative' | 'apprentice';

export interface SuccessorDef {
  readonly kind: SuccessorKind;
  /** Whole-percent changes once they take over. */
  readonly capacityPct: number;
  readonly qualityPct: number;
  readonly demandPct: number;
  /** Their opinion about change: extra demand from 2015, when tastes and tools change fastest. */
  readonly modernDemandPct: number;
}

export const SUCCESSORS: readonly SuccessorDef[] = [
  // Knows the regulars; still learning the wok; keen on new ideas.
  { kind: 'child', capacityPct: -4, qualityPct: 0, demandPct: 4, modernDemandPct: 3 },
  // Cooks it exactly as the founder did; a little stiff with customers; against change.
  { kind: 'relative', capacityPct: 0, qualityPct: 4, demandPct: -2, modernDemandPct: -3 },
  // Fast and hungry; cuts a corner now and then; open to change.
  { kind: 'apprentice', capacityPct: 6, qualityPct: -3, demandPct: 0, modernDemandPct: 0 },
];

export const SUCCESSION = {
  /** Years in charge before the founder starts to tire; a successor starts young. */
  tiresAfterYears: 12,
  successorTiresAfterYears: 25,
  /** Plates lost a year after that, in percent, and the most that can be lost. */
  tiredPctPerYear: 2,
  tiredMaxPct: 20,
  /** Years in charge before a successor can be prepared. */
  prepareAfterYears: 8,
  prepareMonths: 12,
  /** Cost to prepare at price level 100. */
  prepareCents: 600_000,
  /** Tricks the successor keeps. */
  keepTricks: 2,
  modernFromYear: 2015,
} as const;

export const SUCCESSION_TEXT = {
  heading: 'Who takes over',
  about: 'You will not cook for ever. After some years at the wok you start to tire and serve fewer plates. Prepare someone to take over: they keep two of your tricks.',
  tired: 'You serve {n}% fewer plates than in your prime.',
  notYet: 'You can prepare a successor after {n} years in charge.',
  prepare: 'Prepare {who} ({cost}, one year)',
  preparing: '{who} is learning the stall. Ready in {n} months.',
  ready: '{who} is ready to take over. Choose two tricks for them to keep.',
  handOver: 'Hand over the stall',
  keep: 'Keep {trick}',
  current: 'Run by your {who} since {year}.',
  kinds: {
    child: { name: 'child', blurb: 'Knows the regulars, still learning the wok, and keen on new ideas.' },
    relative: { name: 'relative', blurb: 'Cooks it exactly your way, a little stiff with customers, and against change.' },
    apprentice: { name: 'apprentice', blurb: 'Fast and hungry, cuts the odd corner, and open to change.' },
  } as Record<SuccessorKind, { readonly name: string; readonly blurb: string }>,
} as const;
