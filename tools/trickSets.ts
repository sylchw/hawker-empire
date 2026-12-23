import { parseArgs } from 'node:util';
import { playMonth, type TrickAnswer } from '../src/sim/autoplay';
import { seedStream, Stream } from '../src/sim/rng';
import { firstTrickAnswer, slotsFull, trickLevel } from '../src/sim/tricks';
import type { GameState } from '../src/sim/state';
import { declineTrick, newGameAt } from './balanceRunner.ts';
import { holdBot, type Bot } from './bots.ts';
import { hiringBots } from './hiringBots.ts';

/** Holds the going rate and hires help when the queue builds. */
const hirer = hiringBots[1]!;
export const trickBot: Bot = {
  name: 'hold-and-hire',
  decide: (state, rng) => [...holdBot.decide(state, rng), ...hirer.decide(state, rng)],
  choose: (s, e, ids, rng) => holdBot.choose(s, e, ids, rng),
};

export const declineAll: TrickAnswer = declineTrick;

/** Takes the first offered trick on the list; levels it up when owned; declines when none of the list is offered. */
export function pickFrom(list: readonly string[]): TrickAnswer {
  return (state: GameState) => {
    const offer = state.tricks.offer ?? [];
    const id = list.find((t) => offer.includes(t) && (trickLevel(state, t) > 0 || !slotsFull(state)));
    if (id === undefined) return { type: 'pickTrick', id: null };
    return { type: 'pickTrick', id };
  };
}

export const SET_A = ['secondWok', 'quickHands', 'kopiQueue'] as const;
export const SET_B = ['nightOwl', 'earlyMarket', 'nothingWasted'] as const;

export interface TrickSet {
  readonly name: string;
  readonly answer: TrickAnswer;
}

export const TRICK_SETS: readonly TrickSet[] = [
  { name: 'none (picks refused)', answer: declineAll },
  { name: `A: ${SET_A.join(', ')}`, answer: pickFrom(SET_A) },
  { name: `B: ${SET_B.join(', ')}`, answer: pickFrom(SET_B) },
  { name: 'greedy first pick', answer: firstTrickAnswer },
];

export interface SetRow {
  readonly name: string;
  readonly games: number;
  readonly survivalPct: number;
  readonly medianCents: number;
  readonly p10Cents: number;
  readonly p90Cents: number;
  readonly picks: number;
}

const at = (sorted: readonly number[], pct: number) => sorted[Math.min(sorted.length - 1, Math.floor((sorted.length * pct) / 100))]!;

export function playTrickGame(seed: string, answer: TrickAnswer, months: number): { cash: number; survived: boolean; owned: number } {
  let state = newGameAt('2015', seed);
  const botRng = new Stream(seedStream(`${seed}/bot/${trickBot.name}`, 'events'));
  for (let i = 0; i < months && !state.finished; i++) {
    state = playMonth(state, (s, e, ids) => trickBot.choose(s, e, ids, botRng), trickBot.decide(state, botRng), undefined, answer).state;
  }
  return { cash: state.cashCents, survived: !state.closed, owned: state.tricks.owned.length };
}

export function compareTrickSets(games: number, months = 24, sets: readonly TrickSet[] = TRICK_SETS): SetRow[] {
  return sets.map((set) => {
    const out = Array.from({ length: games }, (_, i) => playTrickGame(`tricks-${i}`, set.answer, months));
    const cash = out.map((o) => o.cash).sort((a, b) => a - b);
    return {
      name: set.name,
      games,
      survivalPct: Math.round((out.filter((o) => o.survived).length * 100) / games),
      medianCents: at(cash, 50),
      p10Cents: at(cash, 10),
      p90Cents: at(cash, 90),
      picks: Math.round((out.reduce((n, o) => n + o.owned, 0) * 10) / games) / 10,
    };
  });
}

const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;

export function formatTrickTable(rows: readonly SetRow[]): string {
  const none = rows[0]?.medianCents ?? 0;
  const head = ['Set', 'Survives', 'Cash p10', 'Cash median', 'Cash p90', 'vs none', 'Tricks held'];
  const body = rows.map((r) => [r.name, `${r.survivalPct}%`, dollars(r.p10Cents), dollars(r.medianCents), dollars(r.p90Cents), none > 0 ? `${r.medianCents >= none ? '+' : ''}${Math.round(((r.medianCents - none) * 100) / none)}%` : 'n/a', String(r.picks)]);
  const widths = head.map((h, i) => Math.max(h.length, ...body.map((b) => b[i]!.length)));
  const line = (cells: readonly string[]) => `| ${cells.map((c, i) => (i === 0 ? c.padEnd(widths[i]!) : c.padStart(widths[i]!))).join(' | ')} |`;
  return [line(head), `|${widths.map((w) => '-'.repeat(w + 2)).join('|')}|`, ...body.map(line)].join('\n');
}

if (process.argv[1]?.endsWith('trickSets.ts')) {
  const { values } = parseArgs({ options: { games: { type: 'string', default: '200' }, months: { type: 'string', default: '24' } } });
  console.log(`2015 situation, ${values.games} seeds × ${values.months} months, end cash\n`);
  console.log(formatTrickTable(compareTrickSets(Number(values.games), Number(values.months))));
}
