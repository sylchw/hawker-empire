import { EVENT_RULES } from '../content/eventRules';
import { BASELINE_ASSISTANT, HIRING } from '../content/hiring';
import { PRICE_LEVEL } from '../content/eras';
import { STAFF_CANDIDATES } from '../content/staff';
import type { StaffCandidate } from '../content/types';
import { yearOf } from './calendar';
import type { NewsItem } from './events';
import { clamp, divRound, lookup } from './intmath';
import { Stream } from './rng';
import type { GameState } from './state';

export interface Assistant {
  readonly id: string;
  readonly hiredMonth: number;
  readonly fatigue: number;
  readonly loyalty: number;
  readonly warned: boolean;
  /** Training levels done, 0 to 2. */
  readonly trained?: number;
}

export interface Crew {
  /** Candidate ids looking for work. */
  readonly offer: readonly string[];
  readonly assistant: Assistant | null;
  readonly ownerFatigue: number;
  readonly ownerWarned: boolean;
  /** Months left of owner time spent training. */
  readonly trainingMonths?: number;
  /** Months left of family help, and the first month it can be asked for again. */
  readonly familyMonths?: number;
  readonly familyNext?: number;
}

export function candidateById(id: string): StaffCandidate {
  const c = id === BASELINE_ASSISTANT.id ? BASELINE_ASSISTANT : STAFF_CANDIDATES.find((x) => x.id === id);
  if (!c) throw new Error(`unknown candidate ${id}`);
  return c;
}

/** How many people apply when the offer is drawn: fewer each decade, more again from 2025. */
export function applicantsIn(year: number): number {
  return lookup(HIRING.applicantsByYear, year) + (year >= HIRING.ltvpFromYear ? HIRING.ltvpExtra : 0);
}

export function drawOffer(stream: Stream, exclude: readonly string[] = [], year = 2015): string[] {
  const pool = STAFF_CANDIDATES.filter((c) => !exclude.includes(c.id)).map((c) => c.id);
  return stream.shuffle(pool).slice(0, applicantsIn(year));
}

export function newCrew(stream: Stream, year = 2015): Crew {
  return { offer: drawOffer(stream, [], year), assistant: null, ownerFatigue: 0, ownerWarned: false };
}

export function monthlyWageCents(candidateId: string, year: number): number {
  return divRound(candidateById(candidateId).wageCents * lookup(PRICE_LEVEL, year), 100);
}

export function wagesFor(crew: Crew, year: number): number {
  return crew.assistant ? monthlyWageCents(crew.assistant.id, year) : 0;
}

const trait = (c: StaffCandidate) => HIRING.traits[c.trait] ?? {};

function staminaPct(stamina: number, fatigue: number): number {
  const effective = Math.max(0, stamina - divRound(fatigue * HIRING.fatigueToStaminaPer10, 10));
  return lookup(HIRING.staminaCapacity, effective);
}

export function assistantBonusPct(c: StaffCandidate, fatigue: number, trained = 0): number {
  const t = HIRING.training;
  const raw = divRound((c.speed + trained * t.speedPerLevel) * HIRING.assistantSpeedWeight + (c.skill + trained * t.skillPerLevel) * HIRING.assistantSkillWeight, 100);
  return divRound(raw * staminaPct(c.stamina, fatigue), 100) + (trait(c).capacityPct ?? 0);
}

export function soloPct(fatigue: number): number {
  return divRound(HIRING.soloCapacityPct * staminaPct(HIRING.owner.stamina, fatigue), 100);
}

/** Counter capacity as a percentage of the dish's full-crew capacity. */
export function crewCapacityPct(crew: Crew): number {
  const a = crew.assistant;
  const base = soloPct(crew.ownerFatigue) + (a ? assistantBonusPct(candidateById(a.id), a.fatigue, a.trained ?? 0) : 0);
  const training = (crew.trainingMonths ?? 0) > 0 ? HIRING.training.capacityLossPct : 0;
  const family = (crew.familyMonths ?? 0) > 0 ? HIRING.family.capacityPct : 0;
  return base - training + family;
}

export function crewQualityPct(crew: Crew): number {
  const a = crew.assistant;
  const c = a ? candidateById(a.id) : null;
  const skill = c ? divRound(c.skill + (a!.trained ?? 0) * HIRING.training.skillPerLevel - 50, HIRING.skillQualityDivisor) + (trait(c).qualityPct ?? 0) : 0;
  const tired = lookup(HIRING.fatigueToQuality, Math.max(crew.ownerFatigue, a ? a.fatigue : 0));
  return 100 + skill - tired;
}

export function crewDemandPct(crew: Crew): number {
  const c = crew.assistant ? candidateById(crew.assistant.id) : null;
  return 100 + (c ? trait(c).demandPct ?? 0 : 0);
}

export type CrewResult = { readonly ok: true; readonly state: GameState } | { readonly ok: false; readonly error: string };

const addNews = (state: GameState, items: readonly NewsItem[]): GameState['events'] => ({
  ...state.events,
  news: [...state.events.news, ...items].slice(-EVENT_RULES.newsKept),
});

export function hire(state: GameState, candidateId: string): CrewResult {
  const crew = state.crew;
  if (crew.assistant) return { ok: false, error: 'already-staffed' };
  if (!crew.offer.includes(candidateId)) return { ok: false, error: 'not-offered' };
  const c = candidateById(candidateId);
  const assistant: Assistant = { id: c.id, hiredMonth: state.month, fatigue: 0, loyalty: c.loyalty, warned: false };
  const next: Crew = { ...crew, offer: [], assistant };
  return {
    ok: true,
    state: {
      ...state,
      crew: next,
      staffWagesCents: wagesFor(next, yearOf(state.month)),
      events: addNews(state, [{ month: state.month, text: 'staff.news.hired' }]),
    },
  };
}

export function dismiss(state: GameState): CrewResult {
  if (!state.crew.assistant) return { ok: false, error: 'no-assistant' };
  const stream = new Stream(state.rng.staff);
  const offer = drawOffer(stream, [state.crew.assistant.id], yearOf(state.month));
  return {
    ok: true,
    state: {
      ...state,
      crew: { ...state.crew, assistant: null, offer },
      staffWagesCents: 0,
      rng: { ...state.rng, staff: stream.state() },
      events: addNews(state, [{ month: state.month, text: 'staff.news.dismissed' }]),
    },
  };
}

export interface CrewStep {
  readonly crew: Crew;
  readonly news: readonly NewsItem[];
  readonly staffRng: Stream;
  /** A trained assistant left this month to open a rival stall. */
  readonly rivalOpened?: { readonly trained: number };
}

/** Month end: tiredness follows the load, loyalty follows tiredness, and a worn-out assistant quits. */
export function stepCrew(crew: Crew, month: number, attracted: number, capacity: number, staffRng: Stream, tirePct = 100): CrewStep {
  const load = capacity > 0 ? divRound(attracted * 100, capacity) : attracted > 0 ? 200 : 0;
  const delta = lookup(HIRING.fatigueByLoad, load);
  const gain = (stamina: number, gainPct: number) => (delta > 0 ? divRound(divRound(divRound(delta * (130 - stamina), 70) * gainPct, 100) * tirePct, 100) : delta);
  const news: NewsItem[] = [];
  const year = yearOf(month);
  const timed = { trainingMonths: Math.max(0, (crew.trainingMonths ?? 0) - 1), familyMonths: Math.max(0, (crew.familyMonths ?? 0) - 1) };
  const ownerFatigue = clamp(crew.ownerFatigue + gain(HIRING.owner.stamina, 100), 0, 100);
  const ownerWarned = crew.assistant ? false : ownerFatigue >= 60 ? true : ownerFatigue < 30 ? false : crew.ownerWarned;
  if (!crew.assistant && ownerWarned && !crew.ownerWarned) news.push({ month, text: 'staff.news.ownerTired' });
  const a = crew.assistant;
  if (!a) return { crew: { ...crew, ...timed, ownerFatigue, ownerWarned }, news, staffRng };
  const c = candidateById(a.id);
  const trained = a.trained ?? 0;
  if (trained > 0 && month - a.hiredMonth >= HIRING.leaving.minTenureMonths && staffRng.below(100) < HIRING.leaving.chancePct) {
    const offer = drawOffer(staffRng, [a.id], year);
    news.push({ month, text: 'staff.news.leftToCompete' });
    return { crew: { ...crew, ...timed, offer, assistant: null, ownerFatigue, ownerWarned }, news, staffRng, rivalOpened: { trained } };
  }
  const fatigue = clamp(a.fatigue + gain(c.stamina, trait(c).fatigueGainPct ?? 100), 0, 100);
  const wear = fatigue > HIRING.loyaltyWearFatigue ? HIRING.loyaltyWearPerStep * (1 + Math.floor((fatigue - HIRING.loyaltyWearFatigue) / HIRING.loyaltyWearStep)) : 0;
  const loyalty = clamp(wear > 0 ? a.loyalty - wear : fatigue < 30 ? Math.min(c.loyalty, a.loyalty + HIRING.loyaltyRecover) : a.loyalty, 0, 100);
  if (loyalty < HIRING.quitLoyalty) {
    const offer = drawOffer(staffRng, [a.id], year);
    news.push({ month, text: 'staff.news.quit' });
    return { crew: { ...crew, ...timed, offer, assistant: null, ownerFatigue, ownerWarned }, news, staffRng };
  }
  const warned = loyalty < HIRING.warnLoyalty ? true : loyalty >= HIRING.warnLoyalty + 10 ? false : a.warned;
  if (warned && !a.warned) news.push({ month, text: 'staff.news.warning' });
  return { crew: { ...crew, ...timed, ownerFatigue, ownerWarned, assistant: { ...a, fatigue, loyalty, warned } }, news, staffRng };
}

/** Test and balance helper: an average assistant who has been there a while, as in the established baseline stall. */
export function withBaselineAssistant(state: GameState, candidateId = BASELINE_ASSISTANT.id): GameState {
  const c = candidateById(candidateId);
  const crew: Crew = { ...state.crew, offer: [], assistant: { id: c.id, hiredMonth: state.month, fatigue: 0, loyalty: c.loyalty, warned: false } };
  return { ...state, crew, staffWagesCents: wagesFor(crew, yearOf(state.month)) };
}

/** Owner time now for a quicker, more skilled assistant later. */
export function train(state: GameState): CrewResult {
  const a = state.crew.assistant;
  const t = HIRING.training;
  if (!a) return { ok: false, error: 'no-assistant' };
  if ((a.trained ?? 0) >= t.maxLevel) return { ok: false, error: 'fully-trained' };
  if ((state.crew.trainingMonths ?? 0) > 0) return { ok: false, error: 'already-training' };
  if (state.cashCents < t.cents) return { ok: false, error: 'not-enough-cash' };
  const crew: Crew = { ...state.crew, trainingMonths: t.months, assistant: { ...a, trained: (a.trained ?? 0) + 1 } };
  return { ok: true, state: { ...state, cashCents: state.cashCents - t.cents, crew, events: addNews(state, [{ month: state.month, text: 'staff.news.trained' }]) } };
}

/** Family steps in for a couple of months, once a year. */
export function familyHelp(state: GameState): CrewResult {
  const f = HIRING.family;
  if (state.month < (state.crew.familyNext ?? 0)) return { ok: false, error: 'family-busy' };
  const crew: Crew = { ...state.crew, familyMonths: f.months, familyNext: state.month + f.everyMonths };
  return { ok: true, state: { ...state, crew, events: addNews(state, [{ month: state.month, text: 'staff.news.family' }]) } };
}
