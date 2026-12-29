import { FULL_BOTS } from './fullBots.ts';
import { playM1 } from './m1Bots.ts';

/** Survival bands for the full 1997 run, from docs/game_design.md section 18. */
export const FULL_1997_BANDS: Readonly<Record<string, readonly [number, number]>> = {
  passive: [0, 10],
  random: [0, 5],
  cheapskate: [20, 40],
  qualityFirst: [30, 55],
  balanced: [65, 85],
  overexpander: [10, 30],
  foresight: [85, 97],
};

export interface Row1997 {
  readonly bot: string;
  readonly survivalPct: number;
  readonly medianCashCents: number;
}

export function table1997(games: number): Row1997[] {
  return FULL_BOTS.map((bot) => {
    const runs = Array.from({ length: games }, (_, i) => playM1(bot, `y97-${i}`, Number.POSITIVE_INFINITY, undefined, '1997'));
    const cash = runs.map((r) => r.endCashCents).sort((a, b) => a - b);
    return { bot: bot.name, survivalPct: Math.round((runs.filter((r) => r.survived).length * 100) / games), medianCashCents: cash[Math.floor(games / 2)]! };
  });
}

if (process.argv[1]?.endsWith('balance1997.ts')) {
  const games = Number(process.argv[2] ?? 200);
  const t0 = Date.now();
  console.log('| Bot | Survives to Dec 2026 | Band | Median cash |');
  console.log('|---|---|---|---|');
  for (const r of table1997(games)) {
    const [lo, hi] = FULL_1997_BANDS[r.bot]!;
    const mark = r.survivalPct >= lo && r.survivalPct <= hi ? 'in' : 'OUT';
    console.log(`| ${r.bot} | ${r.survivalPct}% | ${lo}–${hi}% ${mark} | $${Math.round(r.medianCashCents / 100)} |`);
  }
  console.log(`${games} games per bot in ${Math.round((Date.now() - t0) / 1000)} s`);
}
