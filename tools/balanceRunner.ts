import type { SituationId } from '../src/content/situations';
import { playMonth, type TrickAnswer } from '../src/sim/autoplay';
import { rentFor } from '../src/sim/ledger';
import { yearOf } from '../src/sim/calendar';
import { seedStream, Stream } from '../src/sim/rng';
import { newGame, type GameState } from '../src/sim/state';
import type { Bot } from './bots.ts';

/** Other balance comparisons leave tricks out so they measure one system at a time. */
export const declineTrick: TrickAnswer = () => ({ type: 'pickTrick', id: null });

export interface GameOutcome {
  readonly seed: string;
  readonly survived: boolean;
  readonly monthsPlayed: number;
  readonly startCashCents: number;
  readonly endCashCents: number;
  readonly lowestCashCents: number;
}

export interface BalanceSummary {
  readonly bot: string;
  readonly situation: SituationId;
  readonly games: number;
  readonly months: number;
  readonly survivalPct: number;
  readonly cashCents: { readonly p10: number; readonly median: number; readonly p90: number };
  readonly growthPct: { readonly p10: number; readonly median: number; readonly p90: number };
  readonly elapsedMs: number;
}

/** A new game with the stall in another centre, at that centre's rent. */
export function newGameAt(situation: SituationId, seed: string, centre?: string): GameState {
  const state = newGame(situation, seed);
  if (!centre || !state.stall) return state;
  return { ...state, stall: { ...state.stall, centre, rentCents: rentFor(centre, yearOf(state.month)) } };
}

export function playGame(bot: Bot, situation: SituationId, seed: string, months: number, centre?: string, setup: (s: GameState) => GameState = (s) => s, trick: TrickAnswer = declineTrick): GameOutcome {
  let state: GameState = setup(newGameAt(situation, seed, centre));
  const botRng = new Stream(seedStream(`${seed}/bot/${bot.name}`, 'events'));
  const startCashCents = state.cashCents;
  let lowestCashCents = startCashCents;
  let played = 0;
  for (; played < months && !state.finished; played++) {
    state = playMonth(state, (s, e, ids) => bot.choose(s, e, ids, botRng), bot.decide(state, botRng), undefined, trick).state;
    if (state.cashCents < lowestCashCents) lowestCashCents = state.cashCents;
  }
  return { seed, survived: !state.closed, monthsPlayed: played, startCashCents, endCashCents: state.cashCents, lowestCashCents };
}

function percentile(sorted: readonly number[], pct: number): number {
  if (sorted.length === 0) return 0;
  const i = Math.min(sorted.length - 1, Math.floor((sorted.length * pct) / 100));
  return sorted[i]!;
}

function spread(values: number[]) {
  const s = [...values].sort((a, b) => a - b);
  return { p10: percentile(s, 10), median: percentile(s, 50), p90: percentile(s, 90) };
}

export function runBalance(bot: Bot, situation: SituationId, games: number, months: number, seedPrefix = 'balance', centre?: string): BalanceSummary {
  const t0 = performance.now();
  const outcomes: GameOutcome[] = [];
  for (let i = 0; i < games; i++) outcomes.push(playGame(bot, situation, `${seedPrefix}-${i}`, months, centre));
  const elapsedMs = performance.now() - t0;
  return {
    bot: bot.name,
    situation,
    games,
    months,
    survivalPct: Math.round((outcomes.filter((o) => o.survived).length * 100) / Math.max(1, games)),
    cashCents: spread(outcomes.map((o) => o.endCashCents)),
    growthPct: spread(outcomes.map((o) => Math.round(((o.endCashCents - o.startCashCents) * 100) / o.startCashCents))),
    elapsedMs,
  };
}

const dollars = (cents: number) => `$${(cents / 100).toFixed(0)}`;

export function formatSummary(s: BalanceSummary): string {
  return [
    `${s.bot} · ${s.situation} · ${s.games} games × ${s.months} months · ${(s.elapsedMs / 1000).toFixed(2)} s`,
    `  survival ${s.survivalPct}%`,
    `  cash     p10 ${dollars(s.cashCents.p10)}  median ${dollars(s.cashCents.median)}  p90 ${dollars(s.cashCents.p90)}`,
    `  growth   p10 ${s.growthPct.p10}%  median ${s.growthPct.median}%  p90 ${s.growthPct.p90}%`,
  ].join('\n');
}
