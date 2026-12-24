import { parseArgs } from 'node:util';
import { playGame, type GameOutcome } from './balanceRunner.ts';
import { hiringBots } from './hiringBots.ts';
import type { GameState } from '../src/sim/state';

export interface HiringRow {
  readonly bot: string;
  readonly games: number;
  readonly survivalPct: number;
  readonly p10Cents: number;
  readonly medianCents: number;
  readonly p90Cents: number;
}

const noRandomCards = (s: GameState): GameState => ({ ...s, events: { ...s.events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER } });

const at = (sorted: readonly number[], pct: number) => sorted[Math.min(sorted.length - 1, Math.floor((sorted.length * pct) / 100))]!;

export function compareHiring(games: number, months = 24): HiringRow[] {
  return hiringBots.map((bot) => {
    const outcomes: GameOutcome[] = [];
    // Random cards are left out so the spread measures hiring timing, not which cards were drawn.
    for (let i = 0; i < games; i++) outcomes.push(playGame(bot, '2015', `hiring-${i}`, months, undefined, noRandomCards));
    const cash = outcomes.map((o) => o.endCashCents).sort((a, b) => a - b);
    return {
      bot: bot.name,
      games,
      survivalPct: Math.round((outcomes.filter((o) => o.survived).length * 100) / games),
      p10Cents: at(cash, 10),
      medianCents: at(cash, 50),
      p90Cents: at(cash, 90),
    };
  });
}

const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;

export function formatHiringTable(rows: readonly HiringRow[]): string {
  const head = ['Bot', 'Survives', 'Cash p10', 'Cash median', 'Cash p90'];
  const body = rows.map((r) => [r.bot, `${r.survivalPct}%`, dollars(r.p10Cents), dollars(r.medianCents), dollars(r.p90Cents)]);
  const widths = head.map((h, i) => Math.max(h.length, ...body.map((b) => b[i]!.length)));
  const line = (cells: readonly string[]) => `| ${cells.map((c, i) => (i === 0 ? c.padEnd(widths[i]!) : c.padStart(widths[i]!))).join(' | ')} |`;
  return [line(head), `|${widths.map((w) => '-'.repeat(w + 2)).join('|')}|`, ...body.map(line)].join('\n');
}

if (process.argv[1]?.endsWith('hiringCompare.ts')) {
  const { values } = parseArgs({ options: { games: { type: 'string', default: '200' }, months: { type: 'string', default: '24' } } });
  const rows = compareHiring(Number(values.games), Number(values.months));
  console.log(`2015 situation, ${values.games} seeds × ${values.months} months, end cash\n`);
  console.log(formatHiringTable(rows));
}
