import { EVENTS } from '../content/events';
import { EVENT_RULES } from '../content/eventRules';
import { SITUATIONS, type SituationId } from '../content/situations';
import type { EffectTarget, EventDef, Stage } from '../content/types';
import { monthIndex, yearOf } from './calendar';
import { clamp } from './intmath';
import type { Stream } from './rng';

export interface PendingEvent {
  readonly eventId: string;
  readonly textIndex: number;
  readonly month: number;
}

export interface ActiveEffect {
  readonly eventId: string;
  readonly choiceId: string;
  readonly target: EffectTarget;
  readonly amount: number;
  /** First month the effect applies. */
  readonly fromMonth: number;
  /** First month it no longer applies. */
  readonly toMonth: number;
}

export interface NewsItem {
  readonly month: number;
  readonly text: string;
}

export interface EventOutcome {
  readonly eventId: string;
  readonly choiceId: string;
  readonly month: number;
  readonly result: string;
  /** Only set for Sourced events. */
  readonly historyNote?: string;
}

export interface EventState {
  readonly deck: readonly string[];
  readonly nextRandomMonth: number;
  readonly pending: readonly PendingEvent[];
  readonly active: readonly ActiveEffect[];
  readonly news: readonly NewsItem[];
  readonly history: readonly EventOutcome[];
  /** Choices that come back: the event and the month it returns. */
  readonly returns: readonly { readonly eventId: string; readonly month: number }[];
}

export interface MonthModifiers {
  readonly demandPct: number;
  readonly ingredientCostPct: number;
  readonly utilityCostPct: number;
  readonly rentCents: number;
  readonly cashCents: number;
  readonly reputation: number;
  readonly fame: number;
  readonly sources: readonly ActiveEffect[];
}

const byId = new Map(EVENTS.map((e) => [e.id, e] as const));

export function eventById(id: string): EventDef {
  const e = byId.get(id);
  if (!e) throw new Error(`unknown event ${id}`);
  return e;
}

const randomIds = () => EVENTS.filter((e) => e.kind === 'random').map((e) => e.id);

const scheduledMonth = (e: EventDef) => (e.date ? monthIndex(e.date.year, e.date.month) : -1);

export function newEventState(situation: SituationId, rng: Stream): EventState {
  const start = monthIndex(SITUATIONS[situation].startYear, 1);
  return {
    deck: rng.shuffle(randomIds()),
    nextRandomMonth: start + EVENT_RULES.firstRandomDelay + rng.between(0, EVENT_RULES.randomGapMax - EVENT_RULES.randomGapMin),
    pending: [],
    active: [],
    news: [],
    history: [],
    returns: [],
  };
}

export function modifiersAt(ev: EventState, month: number): MonthModifiers {
  const live = ev.active.filter((a) => a.fromMonth <= month && month < a.toMonth);
  const sum = (t: EffectTarget) => live.filter((a) => a.target === t).reduce((s, a) => s + a.amount, 0);
  return {
    demandPct: clamp(100 + sum('demandPct'), 0, 400),
    ingredientCostPct: clamp(100 + sum('ingredientCostPct'), 10, 400),
    utilityCostPct: clamp(100 + sum('utilityCostPct'), 10, 400),
    rentCents: sum('rentCents'),
    cashCents: sum('cashCents'),
    reputation: sum('reputation'),
    fame: sum('fame'),
    sources: live,
  };
}

const made = (ev: EventState, c: { readonly event: string; readonly choice?: string }): boolean =>
  ev.history.some((o) => o.eventId === c.event && (c.choice === undefined || o.choiceId === c.choice));

/** Draw context: who is playing, when, at what stage, and what they have already done. */
export interface DrawContext {
  readonly situation: SituationId;
  readonly month: number;
  readonly stage: Stage;
  /** Business stage, 1 to 7, and whether any outlet is franchised. */
  readonly business?: { readonly stage: number; readonly franchise: boolean; readonly reputation?: number };
}

export function eligible(e: EventDef, ev: EventState, ctx: DrawContext): boolean {
  const year = yearOf(ctx.month);
  if (!e.situations.includes(ctx.situation) || !e.years || year < e.years.from || year > e.years.to) return false;
  if (e.stages && !e.stages.includes(ctx.stage)) return false;
  if (e.minStage !== undefined && (ctx.business?.stage ?? 1) < e.minStage) return false;
  if (e.needsFranchise && !ctx.business?.franchise) return false;
  if (e.after && !made(ev, e.after)) return false;
  if (e.notAfter && made(ev, e.notAfter)) return false;
  return ev.history.filter((o) => o.eventId === e.id).length < EVENT_RULES.maxPerRun;
}

function activeRandomCount(ev: EventState, month: number): number {
  const ids = new Set(ev.active.filter((a) => a.toMonth > month && eventById(a.eventId).kind === 'random').map((a) => a.eventId));
  return ids.size;
}

/** Runs at the start of `month`: queues scheduled events, posts warnings, draws a random card. */
export function startMonth(ev: EventState, situation: SituationId, month: number, rng: Stream, dish?: string, stage: Stage = 'stall', hintExtra = 0, business?: DrawContext['business']): EventState {
  const ctx: DrawContext = { situation, month, stage, ...(business ? { business } : {}) };
  const pending: PendingEvent[] = [...ev.pending];
  const news: NewsItem[] = [...ev.news];
  const back = (ev.returns ?? []).filter((r) => r.month <= month);
  for (const r of back) {
    pending.push({ eventId: r.eventId, textIndex: 0, month });
    news.push({ month, text: eventById(r.eventId).warning });
  }
  for (const e of EVENTS) {
    if (e.kind !== 'scheduled' || !e.situations.includes(situation)) continue;
    if (e.dishes && !(dish && e.dishes.includes(dish))) continue;
    if (e.minReputation !== undefined && (business?.reputation ?? 0) < e.minReputation) continue;
    if (e.stages && !e.stages.includes(stage)) continue;
    const at = scheduledMonth(e);
    if (at === month) pending.push({ eventId: e.id, textIndex: 0, month });
    if (e.warningMonths > 0 && at - e.warningMonths - hintExtra === month) news.push({ month, text: e.warning });
  }

  let deck = ev.deck;
  let nextRandomMonth = ev.nextRandomMonth;
  if (month >= nextRandomMonth && activeRandomCount(ev, month) < EVENT_RULES.maxActiveRandom) {
    let index = deck.findIndex((id) => eligible(eventById(id), ev, ctx));
    if (index < 0) {
      const last = [...ev.history].reverse().find((o) => eventById(o.eventId).kind === 'random')?.eventId ?? '';
      const fresh = rng.shuffle(randomIds());
      deck = fresh;
      // A fresh deck never opens with the card just played, if another one is eligible.
      const ok = (id: string) => eligible(eventById(id), ev, ctx);
      index = deck.findIndex((id) => id !== last && ok(id));
      if (index < 0) index = deck.findIndex(ok);
    }
    if (index >= 0) {
      const id = deck[index]!;
      deck = [...deck.slice(0, index), ...deck.slice(index + 1)];
      const e = eventById(id);
      pending.push({ eventId: id, textIndex: rng.below(e.texts.length), month });
      if (e.warning) news.push({ month, text: e.warning });
    }
    nextRandomMonth = month + rng.between(EVENT_RULES.randomGapMin, EVENT_RULES.randomGapMax);
  }

  return {
    ...ev,
    returns: (ev.returns ?? []).filter((r) => r.month > month),
    deck,
    nextRandomMonth,
    pending,
    news: news.slice(-EVENT_RULES.newsKept),
    active: ev.active.filter((a) => a.toMonth > month),
  };
}

/** FNV-1a: a fixed number from a string, so a return month needs no draw from the event stream. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

function returnOf(choice: EventDef['choices'][number], month: number, key: string): { eventId: string; month: number }[] {
  const r = choice.returns;
  if (!r) return [];
  return [{ eventId: r.event, month: month + r.minMonths + (hash(`${key}/${month}`) % (r.maxMonths - r.minMonths + 1)) }];
}

export type ChooseResult = { readonly ok: true; readonly events: EventState; readonly outcome: EventOutcome } | { readonly ok: false; readonly error: string };

export function choose(ev: EventState, month: number, eventId: string, choiceId: string, seed = ''): ChooseResult {
  const first = ev.pending[0];
  if (!first) return { ok: false, error: 'no-decision' };
  if (first.eventId !== eventId) return { ok: false, error: 'wrong-decision' };
  const e = eventById(eventId);
  const choice = e.choices.find((c) => c.id === choiceId);
  if (!choice) return { ok: false, error: 'bad-choice' };
  const added: ActiveEffect[] = choice.effects.map((f) => ({
    eventId,
    choiceId,
    target: f.target,
    amount: f.amount,
    fromMonth: month + f.startOffset,
    toMonth: month + f.startOffset + f.months,
  }));
  const outcome: EventOutcome = {
    eventId,
    choiceId,
    month,
    result: choice.result,
    ...(e.status === 'sourced' && e.historyNote ? { historyNote: e.historyNote } : {}),
  };
  return {
    ok: true,
    outcome,
    events: { ...ev, pending: ev.pending.slice(1), active: [...ev.active, ...added], history: [...ev.history, outcome], returns: [...(ev.returns ?? []), ...returnOf(choice, month, `${seed}/${eventId}/${choiceId}`)] },
  };
}
