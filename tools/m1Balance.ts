import { longestGap, M1_BOTS, playM1, type M1Outcome } from './m1Bots.ts';

export const M1_BANDS: Readonly<Record<string, readonly [number, number]>> = {
  passive: [10, 40],
  random: [5, 25],
  cheapskate: [40, 65],
  qualityFirst: [45, 70],
  balanced: [75, 92],
};

/** Longest gaps allowed, by reward size, in the first two years. */
export const RHYTHM = { small: 3, medium: 6, big: 36 } as const;
const RUN_START = 600;

export interface M1Row {
  readonly bot: string;
  readonly survivalPct: number;
  readonly medianCashCents: number;
  readonly rhythmPct: number;
  readonly stallByMonth4Pct: number;
  /** Finished the first quick ticket within four months; replaced tickets never count. */
  readonly firstQuickBy4Pct: number;
}

export function rhythmOk(o: M1Outcome): boolean {
  return (['small', 'medium', 'big'] as const).every((k) => longestGap(o, k, RUN_START) <= RHYTHM[k]);
}

export function m1Table(games: number): M1Row[] {
  return M1_BOTS.map((bot) => {
    const runs = Array.from({ length: games }, (_, i) => playM1(bot, `m1-${i}`));
    const cash = runs.map((r) => r.endCashCents).sort((a, b) => a - b);
    const pct = (n: number) => Math.round((n * 100) / games);
    return {
      bot: bot.name,
      survivalPct: pct(runs.filter((r) => r.survived).length),
      medianCashCents: cash[Math.floor(games / 2)]!,
      rhythmPct: pct(runs.filter(rhythmOk).length),
      stallByMonth4Pct: pct(runs.filter((r) => r.stallMonth !== null && r.stallMonth <= 4).length),
      firstQuickBy4Pct: pct(runs.filter((r) => r.firstQuickMonth !== null && r.firstQuickMonth - r.start < 4).length),
    };
  });
}

if (process.argv[1]?.endsWith('m1Balance.ts')) {
  const games = Number(process.argv[2] ?? 200);
  console.log('| Bot | Survives | Band | Median cash | Reward rhythm ok | Stall by month 4 | First quick ticket by month 4 |');
  console.log('|---|---|---|---|---|---|---|');
  for (const r of m1Table(games)) {
    const [lo, hi] = M1_BANDS[r.bot]!;
    const mark = r.survivalPct >= lo && r.survivalPct <= hi ? 'in' : 'OUT';
    console.log(`| ${r.bot} | ${r.survivalPct}% | ${lo}–${hi}% ${mark} | $${Math.round(r.medianCashCents / 100)} | ${r.rhythmPct}% | ${r.stallByMonth4Pct}% | ${r.firstQuickBy4Pct}% |`);
  }
}
