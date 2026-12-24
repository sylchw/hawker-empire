import { HAWKER_CENTRES as CENTRES } from '../src/content/centres';
import { PORTIONS, QUALITIES, type IngredientQuality, type Portion } from '../src/content/offer';
import { fixedOfferBot } from './bots.ts';
import { playGame } from './balanceRunner.ts';

export const SWEEP_CENTRES = CENTRES.map((c) => c.id);
/** Price as a percentage of the going rate. */
export const PRICE_GRID = [80, 90, 100, 110, 125, 140, 160, 180] as const;

export interface Combo {
  readonly pricePct: number;
  readonly portion: Portion;
  readonly quality: IngredientQuality;
}

export interface SweepRow extends Combo {
  /** Mean cash gained over the run, in cents, by centre. */
  readonly meanGainCents: Readonly<Record<string, number>>;
}

export interface SweepResult {
  readonly rows: readonly SweepRow[];
  readonly best: Readonly<Record<string, SweepRow>>;
  /** Combinations within `tolerancePct` of the best in every centre. */
  readonly goodEverywhere: readonly SweepRow[];
}

export const comboName = (c: Combo) => `${c.pricePct}% ${c.portion} ${c.quality}`;

export function runSweep(seeds: number, months = 24, tolerancePct = 2, prices: readonly number[] = PRICE_GRID): SweepResult {
  const rows: SweepRow[] = [];
  for (const pricePct of prices) {
    for (const portion of PORTIONS) {
      for (const quality of QUALITIES) {
        const bot = fixedOfferBot(pricePct, portion, quality);
        const meanGainCents: Record<string, number> = {};
        for (const centre of SWEEP_CENTRES) {
          let total = 0;
          for (let i = 0; i < seeds; i++) {
            const o = playGame(bot, '2015', `sweep-${i}`, months, centre);
            total += o.endCashCents - o.startCashCents;
          }
          meanGainCents[centre] = Math.round(total / seeds);
        }
        rows.push({ pricePct, portion, quality, meanGainCents });
      }
    }
  }
  const best: Record<string, SweepRow> = {};
  for (const centre of SWEEP_CENTRES) best[centre] = rows.reduce((a, b) => (b.meanGainCents[centre]! > a.meanGainCents[centre]! ? b : a));
  const goodEverywhere = rows.filter((r) => SWEEP_CENTRES.every((c) => r.meanGainCents[c]! >= best[c]!.meanGainCents[c]! * (1 - tolerancePct / 100)));
  return { rows, best, goodEverywhere };
}

const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;

export function formatSweep(result: SweepResult, seeds: number, top = 8): string {
  const lines: string[] = [`Offer sweep: ${result.rows.length} combinations × ${SWEEP_CENTRES.length} centres × ${seeds} seeds × 24 months (mean cash gained)`];
  for (const centre of SWEEP_CENTRES) {
    const sorted = [...result.rows].sort((a, b) => b.meanGainCents[centre]! - a.meanGainCents[centre]!);
    const bestGain = sorted[0]!.meanGainCents[centre]!;
    lines.push('', `${centre}: best ${comboName(sorted[0]!)}`);
    lines.push(`  ${'combination'.padEnd(26)}${SWEEP_CENTRES.map((c) => c.padStart(14)).join('')}   % of best here`);
    for (const r of sorted.slice(0, top)) {
      lines.push(`  ${comboName(r).padEnd(26)}${SWEEP_CENTRES.map((c) => dollars(r.meanGainCents[c]!).padStart(14)).join('')}   ${Math.round((r.meanGainCents[centre]! * 100) / bestGain)}%`);
    }
  }
  lines.push('', 'Worst-case share of the best, over all centres (top rows):');
  const worst = (r: SweepRow) => Math.min(...SWEEP_CENTRES.map((c) => r.meanGainCents[c]! / result.best[c]!.meanGainCents[c]!));
  for (const r of [...result.rows].sort((a, b) => worst(b) - worst(a)).slice(0, 5)) lines.push(`  ${comboName(r).padEnd(26)}${Math.round(worst(r) * 100)}%`);
  lines.push(`Combinations within 2% of the best in every centre: ${result.goodEverywhere.length}`);
  return lines.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const seeds = Number(process.argv[2] ?? 12);
  console.log(formatSweep(runSweep(seeds), seeds));
}
