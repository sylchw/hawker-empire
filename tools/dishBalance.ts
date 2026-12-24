import { DISHES } from '../src/content/dishes';
import { M1_BOTS, playM1 } from './m1Bots.ts';

const median = (xs: readonly number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

export interface DishRow {
  readonly dish: string;
  readonly medianCashCents: number;
  readonly survivalPct: number;
}

/** The Balanced bot over full 2015 runs, once per dish. */
export function dishTable(games: number): DishRow[] {
  const base = M1_BOTS.find((b) => b.name === 'balanced')!;
  return DISHES.map((d) => {
    const runs = Array.from({ length: games }, (_, i) => playM1({ ...base, dish: d.id }, `dish-${i}`, Number.POSITIVE_INFINITY));
    return { dish: d.id, medianCashCents: median(runs.map((r) => r.endCashCents)), survivalPct: Math.round((runs.filter((r) => r.survived).length * 100) / games) };
  });
}

export const acrossDishes = (rows: readonly DishRow[]): number => median(rows.map((r) => r.medianCashCents));

if (process.argv[1]?.endsWith('dishBalance.ts')) {
  const rows = dishTable(Number(process.argv[2] ?? 300));
  const all = acrossDishes(rows);
  console.log('| Dish | Median cash | Survives | Against all dishes |');
  console.log('|---|---|---|---|');
  for (const r of rows) console.log(`| ${r.dish} | $${Math.round(r.medianCashCents / 100)} | ${r.survivalPct}% | ${(r.medianCashCents / all).toFixed(2)} |`);
}
