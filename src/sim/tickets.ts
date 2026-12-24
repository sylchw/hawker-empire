import { shownGrade } from './hygiene';
import { EVENTS } from '../content/events';
import { text } from '../content/strings';
import { HELPER_CARDS, TICKET_RULES as R, TICKET_SIZES, TICKET_TEMPLATES, type TicketSize, type TicketTemplate } from '../content/tickets';
import type { ActionResult } from './actions';
import { monthIndex, yearOf } from './calendar';
import { divRound } from './intmath';
import { NO_PREP, type RushPrep } from './lunchRush';
import type { RewardMoment } from './rewards';
import { Stream } from './rng';
import type { GameState, MonthReport } from './state';

export interface Ticket {
  readonly id: number;
  readonly template: string;
  readonly size: TicketSize;
  readonly startMonth: number;
  /** Planned months from the start; tickets never expire. */
  readonly months: number;
  readonly target: number;
  readonly count: number;
  /** Goal met; the stamp waits for a month when no other ticket finishes. */
  readonly ready: boolean;
}

export interface TicketState {
  readonly live: readonly Ticket[];
  readonly nextId: number;
  readonly finished: number;
  readonly cards: readonly string[];
  /** Card to use in the next Lunch Rush. */
  readonly armed: string | null;
  /** Year of the last free swap, or 0. */
  readonly swapYear: number;
}

export type TicketAction = { readonly type: 'playCard'; readonly card: string } | { readonly type: 'swapTicket'; readonly id: number };

type Rep = MonthReport;
interface Rule {
  cond(s: GameState): boolean;
  target(s: GameState): number;
  /** Count and goal after a month end. */
  measure(s: GameState, r: Rep, t: Ticket): { count: number; done: boolean };
}

const last = (s: GameState): Rep | null => s.lastReport;
export const isLosing = (s: GameState): boolean => s.lastReport !== null && (s.lastReport.profitCents <= 0 || s.cashCents < 0);
const profitable = (s: GameState): boolean => s.lastReport === null || s.lastReport.profitCents > 0;
const ceilTo = (n: number, step: number): number => Math.ceil(n / step) * step;
const platesTarget = (s: GameState, pct: number): number => {
  const r = last(s);
  return r ? ceilTo(divRound(r.plates * pct, 100), R.plateStep) : R.firstPlates;
};
const streak = (t: Ticket, ok: boolean): number => (ok ? t.count + 1 : 0);
// Newer templates wait for a real stall that has traded a month, so the opening tickets stay as they were.
const atStall = (s: GameState): boolean => s.stall !== null && !s.stall.fair && s.lastReport !== null;
const rushSince = (s: GameState, t: Ticket) => (s.rush.last && s.rush.last.month >= t.startMonth && s.rush.last.mode !== 'delegate' ? s.rush.last : null);
const storiesHeard = (s: GameState): number => s.regulars.list.reduce((n, r) => n + r.told, 0);
const giftsGiven = (s: GameState): number => s.regulars.list.filter((r) => r.gifted).length;
const mainRelationship = (s: GameState): number => s.supply.relationship[s.supply.main] ?? 0;
const trickLevels = (s: GameState): number => s.tricks.owned.reduce((n, o) => n + o.level, 0);

const RULES: Readonly<Record<string, Rule>> = {
  quickProfit: { cond: (s) => isLosing(s) && last(s)!.profitCents <= 0, target: () => 0, measure: (_s, r) => ({ count: 0, done: r.profitCents > 0 }) },
  quickCosts: {
    cond: (s) => last(s) !== null && last(s)!.profitCents <= 0 && last(s)!.costCents > 0,
    target: (s) => divRound(last(s)!.costCents * R.costDownPct, 100),
    measure: (_s, r, t) => ({ count: 0, done: r.costCents <= t.target }),
  },
  quickPlates: {
    cond: (s) => profitable(s),
    target: (s) => platesTarget(s, R.platesUpPct),
    measure: (_s, r, t) => ({ count: Math.max(t.count, r.plates), done: r.plates >= t.target }),
  },
  mediumSteady: {
    cond: (s) => isLosing(s),
    target: () => R.steadyMonths,
    measure: (_s, r, t) => {
      const count = streak(t, r.profitCents > 0);
      return { count, done: count >= R.steadyMonths };
    },
  },
  mediumShare: {
    cond: (s) => last(s) !== null && profitable(s) && s.rivals.list.some((x) => x.kind === 'priceFighter') && s.rivals.lastSharePm !== null && s.rivals.lastSharePm < R.sharePm,
    target: () => R.shareMonths,
    measure: (s, _r, t) => {
      const count = streak(t, s.rivals.lastSharePm !== null && s.rivals.lastSharePm >= R.sharePm);
      return { count, done: count >= R.shareMonths };
    },
  },
  mediumDish: { cond: (s) => profitable(s) && s.recipe.launched === null, target: () => 1, measure: (s) => ({ count: 0, done: s.recipe.launched !== null }) },
  mediumPlates: {
    cond: (s) => profitable(s),
    target: (s) => platesTarget(s, R.mediumPlatesUpPct),
    measure: (_s, r, t) => {
      const count = streak(t, r.plates >= t.target);
      return { count, done: count >= R.platesMonths };
    },
  },
  longBank: {
    cond: (s) => isLosing(s),
    target: () => R.bankMonths,
    measure: (_s, r, t) => {
      const count = t.count + (r.profitCents > 0 ? 1 : 0);
      return { count, done: count >= R.bankMonths };
    },
  },
  longCash: {
    cond: (s) => profitable(s) && s.cashCents > 0,
    target: (s) => ceilTo(Math.max(divRound(s.cashCents * R.cashUpPct, 100), s.cashCents + R.cashStepCents), R.cashStepCents),
    measure: (s, _r, t) => ({ count: 0, done: s.cashCents >= t.target }),
  },
  longReputation: {
    cond: (s) => profitable(s) && s.reputation <= 100 - 5,
    target: (s) => Math.min(100, s.reputation + R.reputationUp),
    measure: (s, _r, t) => ({ count: 0, done: s.reputation >= t.target }),
  },
  quickClean: {
    cond: (s) => atStall(s) && s.hygiene.level <= 100 - R.cleanUp,
    target: (s) => Math.min(100, ceilTo(s.hygiene.level + R.cleanUp, R.cleanUp)),
    measure: (s, _r, t) => ({ count: s.hygiene.level, done: s.hygiene.level >= t.target }),
  },
  quickStars: {
    cond: (s) => atStall(s) && profitable(s),
    target: () => R.rushStars,
    measure: (s, _r, t) => ({ count: 0, done: rushSince(s, t) !== null && rushSince(s, t)!.stars >= R.rushStars }),
  },
  quickStory: {
    cond: (s) => s.regulars.list.length > 0,
    target: (s) => storiesHeard(s) + 1,
    measure: (s, _r, t) => ({ count: storiesHeard(s), done: storiesHeard(s) >= t.target }),
  },
  mediumRelationship: {
    cond: (s) => atStall(s) && mainRelationship(s) <= 100 - R.relationshipUp,
    target: (s) => mainRelationship(s) + R.relationshipUp,
    measure: (s, _r, t) => ({ count: mainRelationship(s), done: mainRelationship(s) >= t.target }),
  },
  mediumGradeA: {
    cond: (s) => atStall(s) && shownGrade(s.hygiene, s.month) !== null,
    target: () => R.gradeMonths,
    measure: (s, _r, t) => {
      const count = streak(t, shownGrade(s.hygiene, s.month - 1) === 'A');
      return { count, done: count >= R.gradeMonths };
    },
  },
  mediumPerfect: {
    cond: (s) => atStall(s) && profitable(s),
    target: () => 1,
    measure: (s, _r, t) => ({ count: 0, done: rushSince(s, t)?.perfect === true }),
  },
  mediumTrick: {
    cond: (s) => atStall(s),
    target: (s) => trickLevels(s) + 1,
    measure: (s, _r, t) => ({ count: trickLevels(s), done: trickLevels(s) >= t.target }),
  },
  longPlates: {
    cond: (s) => last(s) !== null && profitable(s),
    target: (s) => platesTarget(s, R.bigMonthPct),
    measure: (_s, r, t) => ({ count: Math.max(t.count, r.plates), done: r.plates >= t.target }),
  },
  longGift: {
    cond: (s) => s.regulars.list.length > 0 && s.regulars.list.some((x) => !x.gifted),
    target: (s) => giftsGiven(s) + 1,
    measure: (s, _r, t) => ({ count: giftsGiven(s), done: giftsGiven(s) >= t.target }),
  },
  longGradeYear: {
    cond: (s) => atStall(s) && shownGrade(s.hygiene, s.month) !== null,
    target: () => R.gradeYear,
    measure: (s, _r, t) => {
      const count = streak(t, shownGrade(s.hygiene, s.month - 1) === 'A');
      return { count, done: count >= R.gradeYear };
    },
  },
};

const templateOf = (id: string): TicketTemplate => TICKET_TEMPLATES.find((t) => t.id === id)!;

export const ticketCondHolds = (templateId: string, s: GameState): boolean => RULES[templateId]!.cond(s);
export const ticketTarget = (templateId: string, s: GameState): number => RULES[templateId]!.target(s);
export const isRecovery = (t: Ticket): boolean => templateOf(t.template).recovery;

export const EMPTY_TICKETS: TicketState = { live: [], nextId: 1, finished: 0, cards: [], armed: null, swapYear: 0 };

const group = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const dollars = (cents: number): string => `$${group(divRound(cents, 100))}`;

export function ticketLabel(t: Ticket): string {
  const vars: Record<string, string> = { n: group(t.target), m: String(R.platesMonths) };
  if (t.template === 'quickCosts' || t.template === 'longCash') vars.n = dollars(t.target);
  return text(templateOf(t.template).title).replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');
}

function plannedMonths(stream: Stream, size: TicketSize, start: number, others: readonly Ticket[]): number {
  const [lo, hi] = R.months[size];
  const taken = new Set(others.map((o) => o.startMonth + o.months));
  const first = stream.between(lo, hi);
  for (let i = 0; i <= hi - lo; i++) {
    const m = lo + ((first - lo + i) % (hi - lo + 1));
    if (!taken.has(start + m)) return m;
  }
  return first;
}

function draw(s: GameState, size: TicketSize, others: readonly Ticket[], exclude: string | null, stream: Stream, id: number): Ticket | null {
  let pool = TICKET_TEMPLATES.filter((t) => t.size === size && t.id !== exclude && RULES[t.id]!.cond(s));
  if (isLosing(s) && pool.some((t) => t.recovery)) pool = pool.filter((t) => t.recovery);
  if (pool.length === 0) return null;
  const t = pool[stream.below(pool.length)]!;
  return { id, template: t.id, size, startMonth: s.month, months: plannedMonths(stream, size, s.month, others), target: RULES[t.id]!.target(s), count: 0, ready: false };
}

/** The first three tickets, drawn when a run starts. */
export function initTickets(s: GameState): { tickets: TicketState; tricks: GameState['rng']['tricks'] } {
  const stream = new Stream(s.rng.tricks);
  let live: Ticket[] = [];
  let nextId = 1;
  for (const size of TICKET_SIZES) {
    const t = draw(s, size, live, null, stream, nextId);
    if (t) {
      live = [...live, t];
      nextId += 1;
    }
  }
  return { tickets: { ...EMPTY_TICKETS, live, nextId }, tricks: stream.state() };
}

function replace(live: readonly Ticket[], old: Ticket, next: Ticket): Ticket[] {
  return live.map((t) => (t.id === old.id ? next : t));
}

/** Month end: measure progress, stamp at most one ticket, then keep three live and at least one recovery ticket for a losing stall. */
export function stepTickets(s: GameState, report: MonthReport): { state: GameState; rewards: RewardMoment[] } {
  const rewards: RewardMoment[] = [];
  let tk = s.tickets;
  let live = tk.live.map((t) => {
    const m = RULES[t.template]!.measure(s, report, t);
    return { ...t, count: m.count, ready: t.ready || m.done };
  });
  let cash = s.cashCents;
  let knowHow = s.knowHow;
  const stream = new Stream(s.rng.tricks);
  const doneOne = [...live].filter((t) => t.ready).sort((a, b) => a.startMonth - b.startMonth || a.id - b.id)[0];
  let cards = tk.cards;
  let finished = tk.finished;
  if (doneOne) {
    const reward = R.reward[doneOne.size];
    const cashReward = divRound(Math.max(report.profitCents, R.minBasisCents) * reward.pct, 100);
    cash += cashReward;
    knowHow += reward.knowHow;
    finished += 1;
    if (doneOne.size === 'medium' && cards.length < R.maxCards) cards = [...cards, HELPER_CARDS[stream.below(HELPER_CARDS.length)]!.id];
    const reason = doneOne.size === 'quick' ? 'reward.ticketQuick' : doneOne.size === 'medium' ? 'reward.ticketMedium' : 'reward.ticketLong';
    rewards.push({ size: doneOne.size === 'quick' ? 'small' : doneOne.size === 'medium' ? 'medium' : 'big', reason, amountCents: cashReward });
  }
  const base: GameState = { ...s, cashCents: cash, knowHow };
  let nextId = tk.nextId;
  if (doneOne) {
    const others = live.filter((t) => t.id !== doneOne.id);
    const t = draw(base, doneOne.size, others, null, stream, nextId) ?? draw({ ...base }, doneOne.size, others, doneOne.template, stream, nextId) ?? { ...doneOne, id: nextId, startMonth: s.month, count: 0, ready: false };
    nextId += 1;
    live = replace(live, doneOne, t);
  }
  if (isLosing(base) && !live.some((t) => isRecovery(t))) {
    for (const size of ['quick', 'medium', 'long'] as const) {
      const old = live.find((t) => t.size === size && !t.ready);
      if (!old) continue;
      const t = draw(base, size, live.filter((x) => x.id !== old.id), old.template, stream, nextId);
      if (t && isRecovery(t)) {
        nextId += 1;
        live = replace(live, old, t);
        break;
      }
    }
  }
  tk = { ...tk, live, nextId, finished, cards };
  return { state: { ...base, tickets: tk, rng: { ...s.rng, tricks: stream.state() } }, rewards };
}

/** True when a free swap is available for this ticket and another template fits. */
export function canSwap(state: GameState, id: number): boolean {
  const old = state.tickets.live.find((t) => t.id === id);
  if (!old || state.tickets.swapYear === yearOf(state.month)) return false;
  return TICKET_TEMPLATES.some((t) => t.size === old.size && t.id !== old.template && RULES[t.id]!.cond(state));
}

export function applyTicketAction(state: GameState, a: TicketAction): ActionResult {
  const tk = state.tickets;
  if (a.type === 'playCard') {
    if (tk.armed !== null) return { ok: false, error: 'card-armed' };
    const i = tk.cards.indexOf(a.card);
    if (i < 0) return { ok: false, error: 'no-card' };
    return { ok: true, state: { ...state, tickets: { ...tk, cards: [...tk.cards.slice(0, i), ...tk.cards.slice(i + 1)], armed: a.card } }, rewards: [] };
  }
  const year = yearOf(state.month);
  const old = tk.live.find((t) => t.id === a.id);
  if (!old) return { ok: false, error: 'no-ticket' };
  if (tk.swapYear === year) return { ok: false, error: 'swap-used' };
  const stream = new Stream(state.rng.tricks);
  const t = draw(state, old.size, tk.live.filter((x) => x.id !== old.id), old.template, stream, tk.nextId);
  if (!t) return { ok: false, error: 'no-other' };
  const live = replace(tk.live, old, t);
  return {
    ok: true,
    state: { ...state, tickets: { ...tk, live, nextId: tk.nextId + 1, swapYear: year }, rng: { ...state.rng, tricks: stream.state() } },
    rewards: [],
  };
}

/** The prep a played card gives the next Lunch Rush. */
export function armedPrep(state: GameState): RushPrep {
  const c = state.tickets.armed;
  return c === 'kopiBreak' ? { ...NO_PREP, fastRecipe: true } : c === 'auntieStepsIn' ? { ...NO_PREP, helper: true } : NO_PREP;
}

export const spendArmed = (state: GameState): GameState => (state.tickets.armed === null ? state : { ...state, tickets: { ...state.tickets, armed: null } });

/** Progress on a ticket with a number, or null for yes-or-no tickets. */
export function ticketProgress(s: GameState, t: Ticket): { readonly have: number; readonly need: number; readonly unit: 'plates' | 'months' | 'cents' | 'points' } | null {
  switch (t.template) {
    case 'quickPlates':
      return { have: t.count, need: t.target, unit: 'plates' };
    case 'quickCosts':
      return s.lastReport ? { have: s.lastReport.costCents, need: t.target, unit: 'cents' } : null;
    case 'mediumSteady':
    case 'mediumShare':
    case 'longBank':
      return { have: t.count, need: t.target, unit: 'months' };
    case 'mediumPlates':
      return { have: t.count, need: R.platesMonths, unit: 'months' };
    case 'longCash':
      return { have: Math.max(0, s.cashCents), need: t.target, unit: 'cents' };
    case 'longReputation':
      return { have: s.reputation, need: t.target, unit: 'points' };
    case 'quickClean':
      return { have: s.hygiene.level, need: t.target, unit: 'points' };
    case 'mediumRelationship':
      return { have: s.supply.relationship[s.supply.main] ?? 0, need: t.target, unit: 'points' };
    case 'mediumGradeA':
    case 'longGradeYear':
      return { have: t.count, need: t.target, unit: 'months' };
    case 'longPlates':
      return { have: t.count, need: t.target, unit: 'plates' };
    default:
      return null;
  }
}

export interface ComingItem {
  readonly kind: 'rush' | 'lease' | 'ticket' | 'event';
  readonly label: string;
  /** Whole months left; at least 1. */
  readonly months: number;
}

/** The next two or three things, soonest first. Never empty: the three live tickets always count. */
export function comingUp(state: GameState): ComingItem[] {
  const m = state.month;
  const items: ComingItem[] = [];
  for (const t of state.tickets.live) {
    items.push({ kind: 'ticket', label: text('coming.ticket').replace('{title}', ticketLabel(t)), months: Math.max(0, t.startMonth + t.months - m) });
  }
  items.push({ kind: 'rush', label: text('coming.rush'), months: Math.max(1, state.rush.nextOfferMonth - m) });
  if (state.stall) items.push({ kind: 'lease', label: text('coming.lease'), months: Math.max(1, state.stall.leaseEndMonth - m) });
  for (const e of EVENTS) {
    if (e.kind !== 'scheduled' || !e.date || !e.situations.includes(state.situation)) continue;
    const at = monthIndex(e.date.year, e.date.month) - m;
    if (at >= 1) items.push({ kind: 'event', label: text(e.title), months: at });
  }
  const order = { rush: 0, event: 1, lease: 2, ticket: 3 } as const;
  const sorted = items.map((x, i) => ({ x, i })).sort((a, b) => a.x.months - b.x.months || order[a.x.kind] - order[b.x.kind] || a.i - b.i).map((e) => e.x);
  const out = sorted.slice(0, 3);
  return out.length > 0 ? out : [{ kind: 'rush', label: text('coming.fallback'), months: 1 }];
}

