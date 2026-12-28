import { DISHES } from '../src/content/dishes';
import { legacyOf } from '../src/sim/legacy';
import type { GameState } from '../src/sim/state';
import { foresight, overexpander } from './fullBots.ts';
import { yearOf } from '../src/sim/calendar';
import { longestGap, M1_BOTS, playM1, type M1Bot, type M1Outcome } from './m1Bots.ts';

const median = (xs: readonly number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
const balanced = M1_BOTS.find((b) => b.name === 'balanced')!;
/** Longest gaps allowed over a full run: small 3, medium 8 after the first two years, big 36. */
const RHYTHM = { small: 3, medium: 8, big: 36 } as const;

interface Run {
  readonly out: M1Outcome;
  readonly end: GameState;
  readonly rushPayCents: number;
  readonly profitCents: number;
}

function runs(bot: M1Bot, games: number, prefix = 'full'): Run[] {
  return Array.from({ length: games }, (_, i) => {
    let end: GameState | null = null;
    let rushPay = 0;
    let profit = 0;
    let played = 0;
    const out = playM1(bot, `${prefix}-${i}`, Number.POSITIVE_INFINITY, (s) => {
      end = s;
      const r = s.lastReport;
      if (r) profit += r.sites ? r.sites.reduce((n, x) => n + x.profitCents, 0) : r.profitCents;
      if (s.rush.played > played) {
        played = s.rush.played;
        rushPay += s.rush.last?.payCents ?? 0;
      }
    });
    return { out, end: end as unknown as GameState, rushPayCents: rushPay, profitCents: profit };
  });
}

export interface AlsoChecks {
  readonly dishLegacyRatio: number;
  readonly foresightRatio: number;
  readonly rhythmPct: number;
  readonly rushProfitPct: number;
  readonly skipLegacyLossPct: number;
  /** Share of Balanced runs that open overseas, stage 7. */
  readonly balancedStage7Pct: number;
  /** Median year a Foresight run that goes overseas first does so. */
  readonly strongStage7Year: number;
  /** Over-expander survival as a share of Balanced survival. */
  readonly overexpandSurvivalRatio: number;
}

/** The "Also check" lines of docs/game_design.md section 18 that have no test of their own. */
export function alsoChecks(games: number): AlsoChecks {
  const dishMedians = DISHES.map((d) => median(runs({ ...balanced, dish: d.id }, games, `dish-${d.id}`).map((r) => legacyOf(r.end).score)));
  const bal = runs(balanced, games);
  const balScore = median(bal.map((r) => legacyOf(r.end).score));
  const foreRuns = runs(foresight, games);
  const fore = median(foreRuns.map((r) => legacyOf(r.end).score));
  const over = runs(overexpander, games);
  const skip = runs({ ...balanced, playsRush: false }, games);
  const live = bal.filter((r) => r.out.survived);
  const ok = (o: M1Outcome) => (['small', 'medium', 'big'] as const).every((k) => longestGap(o, k, 600) <= RHYTHM[k]);
  const rushShare = live.filter((r) => r.profitCents > 0).map((r) => (r.rushPayCents * 1000) / r.profitCents / 10);
  return {
    dishLegacyRatio: Math.round((Math.max(...dishMedians) / median(dishMedians)) * 100) / 100,
    foresightRatio: Math.round((fore / balScore) * 100) / 100,
    rhythmPct: Math.round((live.filter((r) => ok(r.out)).length * 100) / live.length),
    rushProfitPct: Math.round(median(rushShare) * 10) / 10,
    balancedStage7Pct: Math.round((bal.filter((r) => r.out.stage7Month !== null).length * 100) / games),
    strongStage7Year: median(foreRuns.filter((r) => r.out.stage7Month !== null).map((r) => yearOf(r.out.stage7Month!))),
    overexpandSurvivalRatio: Math.round((over.filter((r) => r.out.survived).length * 100) / Math.max(1, live.length)) / 100,
    skipLegacyLossPct: Math.round(((balScore - median(skip.map((r) => legacyOf(r.end).score))) * 1000) / balScore) / 10,
  };
}

if (process.argv[1]?.endsWith('alsoChecks.ts')) console.log(alsoChecks(Number(process.argv[2] ?? 200)));
