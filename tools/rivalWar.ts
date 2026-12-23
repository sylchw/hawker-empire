import { withBaselineAssistant } from '../src/sim/staff.ts';
import { newGame } from '../src/sim/state.ts';
import { FIGHTER_RULES } from '../src/content/rivals.ts';
import { goingRateCents } from '../src/sim/month.ts';
import { BOTS } from './bots.ts';
import { playGame } from './balanceRunner.ts';

export interface WarComparison {
  readonly games: number;
  readonly holdMeanCents: number;
  readonly warMeanCents: number;
  readonly warWinPct: number;
  readonly medianDiffCents: number;
  readonly byRivalCash: readonly { readonly label: string; readonly games: number; readonly meanDiffCents: number; readonly warWinPct: number }[];
}

const BANDS = [
  { label: 'thin till (under 350 plates)', max: 350 },
  { label: 'middling (350 to 550)', max: 550 },
  { label: 'deep pockets (550 and up)', max: Infinity },
] as const;

/** Same seeds, same events: hold the going rate against cutting to 78% and fighting Lucky Wok. */
export function compareWar(games: number, months = 24, seedPrefix = 'war'): WarComparison {
  const hold = BOTS['hold']!;
  const war = BOTS['priceWar']!;
  const rows = Array.from({ length: games }, (_, i) => {
    const seed = `${seedPrefix}-${i}`;
    const plates = newGame('2015', seed).rivals.list.find((r) => r.kind === 'priceFighter')!.cashCents / goingRateCents(newGame('2015', seed).month);
    const a = playGame(hold, '2015', seed, months, undefined, withBaselineAssistant).endCashCents;
    const b = playGame(war, '2015', seed, months, undefined, withBaselineAssistant).endCashCents;
    return { plates, a, b, diff: b - a };
  });
  const mean = (xs: readonly number[]) => Math.round(xs.reduce((x, y) => x + y, 0) / Math.max(1, xs.length));
  const winPct = (xs: readonly number[]) => Math.round((xs.filter((d) => d > 0).length * 100) / Math.max(1, xs.length));
  const sorted = rows.map((r) => r.diff).sort((x, y) => x - y);
  return {
    games,
    holdMeanCents: mean(rows.map((r) => r.a)),
    warMeanCents: mean(rows.map((r) => r.b)),
    warWinPct: winPct(sorted),
    medianDiffCents: sorted[Math.floor(sorted.length / 2)] ?? 0,
    byRivalCash: BANDS.map((band, i) => {
      const min = i === 0 ? -Infinity : BANDS[i - 1]!.max;
      const inBand = rows.filter((r) => r.plates >= min && r.plates < band.max).map((r) => r.diff);
      return { label: band.label, games: inBand.length, meanDiffCents: mean(inBand), warWinPct: winPct(inBand) };
    }),
  };
}

const dollars = (cents: number) => `${cents < 0 ? '-' : ''}$${Math.abs(Math.round(cents / 100)).toLocaleString('en-US')}`;

export function formatWar(c: WarComparison): string {
  return [
    `price war vs hold · 2015 · ${c.games} seeds · cash at month 24 (rival start cash ${FIGHTER_RULES.startCashPlates[0]}-${FIGHTER_RULES.startCashPlates[1]} plates)`,
    `  hold mean ${dollars(c.holdMeanCents)}   war mean ${dollars(c.warMeanCents)}   war ahead in ${c.warWinPct}% of seeds   median difference ${dollars(c.medianDiffCents)}`,
    ...c.byRivalCash.map((b) => `  ${b.label.padEnd(32)} ${String(b.games).padStart(3)} seeds   war minus hold ${dollars(b.meanDiffCents).padStart(8)}   war ahead ${String(b.warWinPct).padStart(3)}%`),
  ].join('\n');
}

if (process.argv[1]?.endsWith('rivalWar.ts')) {
  const games = Number(process.argv[2] ?? 200);
  console.log(formatWar(compareWar(games)));
}
