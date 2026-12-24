import { RUSH, type SpecialCustomer } from '../content/lunchRush';
import { SITUATIONS } from '../content/situations';
import type { ActionResult } from './actions';
import { monthIndex } from './calendar';
import { divRound, hashText, lookup, mulPct } from './intmath';
import type { RewardMoment } from './rewards';
import { Stream } from './rng';
import type { GameState } from './state';
import { armedPrep } from './tickets';
import { rushTricks, trickBonus } from './tricks';

export type RushMode = 'normal' | 'relaxed' | 'delegate';

export interface RushTap {
  readonly plate: number;
  /** Whole milliseconds since the rush began, with paused time left out. */
  readonly ms: number;
}

export interface RushPrep {
  readonly fastRecipe: boolean;
  readonly secondWok: boolean;
  readonly helper: boolean;
  readonly quickHands: boolean;
}

export const NO_PREP: RushPrep = { fastRecipe: false, secondWok: false, helper: false, quickHands: false };
export const FULL_PREP: RushPrep = { fastRecipe: true, secondWok: true, helper: true, quickHands: true };

/** What the business has built for the rush. Tricks and staff plug in here. */
export function rushPrep(state: GameState): RushPrep {
  const t = rushTricks(state);
  const a = armedPrep(state);
  return { ...a, secondWok: t.secondWok, quickHands: t.quickHands };
}

export function prepCount(prep: RushPrep): number {
  return (prep.fastRecipe ? 1 : 0) + (prep.secondWok ? 1 : 0) + (prep.helper ? 1 : 0) + (prep.quickHands ? 1 : 0);
}

export interface RushSetup {
  readonly mode: 'normal' | 'relaxed';
  readonly plates: number;
  readonly durationMs: number;
  readonly lockMs: number;
  readonly bigTaps: number;
  readonly keepFirstWrong: boolean;
  readonly helper: boolean;
}

export function setupFor(mode: 'normal' | 'relaxed', prep: RushPrep): RushSetup {
  const relaxed = mode === 'relaxed';
  return {
    mode,
    plates: relaxed ? RUSH.platesRelaxed : RUSH.platesNormal,
    durationMs: relaxed ? RUSH.relaxedMs : RUSH.baseMs + (prep.fastRecipe ? RUSH.fastRecipeExtraMs : 0),
    lockMs: relaxed ? 0 : prep.quickHands ? RUSH.quickHandsLockMs : RUSH.lockMs,
    bigTaps: relaxed ? 1 : RUSH.bigOrderTaps,
    keepFirstWrong: prep.secondWok,
    helper: prep.helper,
  };
}

export interface RushOrder {
  readonly plate: number;
  readonly big: boolean;
  readonly special?: SpecialCustomer;
}

/** Today's special customer and their place in the queue, fixed by the seed and month. */
export function specialFor(state: Pick<GameState, 'seed' | 'month'>): { readonly kind: SpecialCustomer; readonly index: number } {
  const h = hashText(`${state.seed}/rush-special/${state.month}`);
  return { kind: RUSH.specials[h % RUSH.specials.length]!, index: RUSH.specialFirst + (Math.floor(h / 7) % RUSH.specialSpread) };
}

export function withSpecial(orders: readonly RushOrder[], special: { readonly kind: SpecialCustomer; readonly index: number }): RushOrder[] {
  return orders.map((o, i) => (i === special.index ? { ...o, special: special.kind, big: special.kind === 'tourist' ? true : o.big } : o));
}

export interface RushOrders {
  /** Index into RUSH.scenes. */
  readonly scene: number;
  readonly orders: readonly RushOrder[];
}

/** Draws a rush's scene and customers. Always uses the same number of draws for a mode. */
export function drawOrders(stream: Stream, plates: number): RushOrders {
  const scene = stream.below(RUSH.scenes.length);
  const orders: RushOrder[] = [];
  for (let i = 0; i < RUSH.orderCount; i++) {
    const plate = stream.below(plates);
    orders.push({ plate, big: stream.below(RUSH.bigOrderOneIn) === 0 });
  }
  return { scene, orders };
}

/** The orders a rush started now would get, without using up the stream. */
export function rushOrders(state: GameState, mode: 'normal' | 'relaxed', prep: RushPrep = rushPrep(state)): RushOrders {
  const drawn = drawOrders(new Stream(state.rng.rushes), setupFor(mode, prep).plates);
  return { ...drawn, orders: withSpecial(drawn.orders, specialFor(state)) };
}

/** Returns null if the taps are possible, or the reason they are not. */
export function tapProblem(taps: readonly RushTap[], setup: RushSetup): string | null {
  if (!Array.isArray(taps)) return 'not-a-list';
  if (taps.length > RUSH.maxTaps) return 'too-many-taps';
  let last = -Infinity;
  for (const t of taps) {
    if (typeof t !== 'object' || t === null) return 'bad-tap';
    if (!Number.isSafeInteger(t.plate) || t.plate < 0 || t.plate >= setup.plates) return 'bad-plate';
    if (!Number.isSafeInteger(t.ms) || t.ms < 0) return 'bad-time';
    if (t.ms >= setup.durationMs) return 'after-time-limit';
    if (t.ms < last) return 'out-of-order';
    if (t.ms - last < RUSH.minTapGapMs) return 'too-fast';
    last = t.ms;
  }
  return null;
}

export interface RushRun {
  /** Customer at the front. */
  readonly index: number;
  /** Taps already made on a big order. */
  readonly progress: number;
  readonly streak: number;
  readonly bestStreak: number;
  readonly pointsX2: number;
  readonly served: number;
  readonly wrongs: number;
  readonly lockedUntilMs: number;
  readonly wokUsed: boolean;
  readonly caughtFire: boolean;
  /** How the special customer went: not yet met, pleased or upset. */
  readonly special?: 'pleased' | 'upset';
}

export const START_RUN: RushRun = {
  index: 0,
  progress: 0,
  streak: 0,
  bestStreak: 0,
  pointsX2: 0,
  served: 0,
  wrongs: 0,
  lockedUntilMs: 0,
  wokUsed: false,
  caughtFire: false,
};

export type TapKind = 'ignored' | 'right' | 'served' | 'wrong';

export interface TapOutcome {
  readonly run: RushRun;
  readonly kind: TapKind;
  /** Points gained, in halves. */
  readonly gainX2: number;
  /** The helper served the next customer too. */
  readonly helperServed: boolean;
  /** The streak was reset. */
  readonly streakLost: boolean;
}

const halvesAt = (streak: number): number => {
  let h = 0;
  for (const [from, halves] of RUSH.streakHalves) if (streak >= from) h = halves;
  return h;
};

export const isLastOrders = (ms: number, setup: RushSetup): boolean => ms >= setup.durationMs - RUSH.lastOrdersMs;

export const isOnFire = (streak: number): boolean => streak >= RUSH.fireStreak;

/** Applies one tap. Taps during a lock do nothing. */
export function tapRun(setup: RushSetup, orders: readonly RushOrder[], run: RushRun, tap: RushTap): TapOutcome {
  const order = orders[run.index];
  const ignored: TapOutcome = { run, kind: 'ignored', gainX2: 0, helperServed: false, streakLost: false };
  if (!order || tap.ms < run.lockedUntilMs) return ignored;
  const factor = isLastOrders(tap.ms, setup) ? 2 : 1;
  if (tap.plate !== order.plate) {
    const keep = setup.keepFirstWrong && !run.wokUsed;
    const uncle = order.special === 'uncle';
    return {
      run: {
        ...run,
        wrongs: run.wrongs + 1,
        streak: keep ? run.streak : 0,
        wokUsed: run.wokUsed || setup.keepFirstWrong,
        lockedUntilMs: tap.ms + setup.lockMs * (uncle ? RUSH.uncleLockFactor : 1),
        pointsX2: uncle ? Math.max(0, run.pointsX2 - RUSH.uncleLossHalves) : run.pointsX2,
        ...(order.special ? { special: 'upset' as const } : {}),
      },
      kind: 'wrong',
      gainX2: 0,
      helperServed: false,
      streakLost: !keep && run.streak > 0,
    };
  }
  let gain = halvesAt(run.streak) * factor;
  const progress = run.progress + 1;
  if (order.big && progress < setup.bigTaps) {
    return { run: { ...run, progress, pointsX2: run.pointsX2 + gain }, kind: 'right', gainX2: gain, helperServed: false, streakLost: false };
  }
  const bonus = order.special === 'uncle' ? RUSH.uncleBonusHalves : order.special === 'tourist' ? RUSH.touristBonusHalves : order.special === 'writer' ? gain * (RUSH.writerFactor - 1) : 0;
  gain += bonus;
  const special = order.special && run.special !== 'upset' ? ('pleased' as const) : run.special;
  let streak = run.streak + 1;
  let served = run.served + 1;
  let index = run.index + 1;
  let helperServed = false;
  let pointsX2 = run.pointsX2 + gain;
  if (setup.helper && (index + 1) % RUSH.helperEvery === 0) {
    const extra = halvesAt(streak) * factor;
    gain += extra;
    pointsX2 += extra;
    served += 1;
    index += 1;
    helperServed = true;
  }
  return {
    run: {
      ...run,
      index,
      progress: 0,
      streak,
      bestStreak: Math.max(run.bestStreak, streak),
      pointsX2,
      served,
      caughtFire: run.caughtFire || isOnFire(streak),
      ...(special ? { special } : {}),
    },
    kind: 'served',
    gainX2: gain,
    helperServed,
    streakLost: false,
  };
}

export interface RushResult {
  readonly mode: RushMode;
  readonly served: number;
  readonly bestStreak: number;
  readonly wrongs: number;
  readonly pointsX2: number;
  /** Whole points, rounded down. */
  readonly points: number;
  readonly stars: number;
  readonly perfect: boolean;
  readonly caughtFire: boolean;
  /** Share of usual pay, including the Perfect bonus and the relaxed cap. */
  readonly payPct: number;
  readonly special?: 'pleased' | 'upset';
}

export const stars = (pointsX2: number): number =>
  pointsX2 >= RUSH.threeStarHalves ? 3 : pointsX2 >= RUSH.twoStarHalves ? 2 : pointsX2 >= RUSH.oneStarHalves ? 1 : 0;

export const isPerfect = (run: RushRun): boolean => run.served >= RUSH.perfectMinServed && run.wrongs === 0;

export function payPct(run: RushRun, mode: RushMode): number {
  if (mode === 'delegate') return RUSH.delegatePct;
  let pct = lookup(RUSH.payCurveHalves, run.pointsX2);
  if (isPerfect(run)) pct = divRound(pct * (100 + RUSH.perfectBonusPct), 100);
  return Math.min(mode === 'relaxed' ? Math.min(pct, RUSH.relaxedCapPct) : pct, RUSH.maxPayPct);
}

export function resultOf(run: RushRun, mode: RushMode): RushResult {
  return {
    mode,
    served: run.served,
    bestStreak: run.bestStreak,
    wrongs: run.wrongs,
    pointsX2: run.pointsX2,
    points: Math.floor(run.pointsX2 / 2),
    stars: stars(run.pointsX2),
    perfect: isPerfect(run),
    caughtFire: run.caughtFire,
    payPct: payPct(run, mode),
    ...(run.special ? { special: run.special } : {}),
  };
}

/** The result of a rush, from its taps alone. Throws if the taps are not possible. */
export function scoreRush(setup: RushSetup, orders: readonly RushOrder[], taps: readonly RushTap[]): RushResult {
  const problem = tapProblem(taps, setup);
  if (problem) throw new RangeError(problem);
  let run = START_RUN;
  for (const t of taps) run = tapRun(setup, orders, run, t).run;
  return resultOf(run, setup.mode);
}

export const DELEGATED: RushResult = {
  mode: 'delegate',
  served: 0,
  bestStreak: 0,
  wrongs: 0,
  pointsX2: 0,
  points: 0,
  stars: 0,
  perfect: false,
  caughtFire: false,
  payPct: RUSH.delegatePct,
};

/** Usual pay for a rush: a share of a normal month's profit, more with each upgrade. */
export function usualPayCents(state: GameState, prep: RushPrep): number {
  const r = state.lastReport;
  // A rush is judged against the whole business's month, all sites together.
  const profit = r?.sites ? r.sites.reduce((n, x) => n + x.profitCents, 0) : (r?.profitCents ?? 0);
  const basis = Math.max(profit, RUSH.minBasisCents);
  return divRound(basis * (RUSH.usualPayTenths + RUSH.upgradeTenths * prepCount(prep)), 1000);
}

export interface RushSummary {
  readonly month: number;
  readonly mode: RushMode;
  readonly served: number;
  readonly bestStreak: number;
  readonly points: number;
  readonly stars: number;
  readonly perfect: boolean;
  readonly payCents: number;
  readonly special?: { readonly kind: SpecialCustomer; readonly outcome: 'pleased' | 'upset' };
}

export interface RushState {
  readonly nextOfferMonth: number;
  /** An offer waiting for the player. */
  readonly offer: { readonly month: number } | null;
  readonly played: number;
  readonly last: RushSummary | null;
}

function gapFor(months: number, stream: Stream): number {
  const years = Math.floor(months / 12);
  const band = RUSH.cadence.find((c) => years < c.untilYear) ?? RUSH.cadence[RUSH.cadence.length - 1]!;
  return stream.between(band.min, band.max);
}

const startOf = (state: Pick<GameState, 'situation'>): number => monthIndex(SITUATIONS[state.situation].startYear, 1);

export function newRushState(situation: GameState['situation'], stream: Stream): RushState {
  const start = monthIndex(SITUATIONS[situation].startYear, 1);
  return { nextOfferMonth: start + gapFor(0, stream), offer: null, played: 0, last: null };
}

function blocked(state: GameState): boolean {
  const ids = RUSH.blockedEvents as readonly string[];
  const ev = state.events;
  return ev.pending.some((p) => ids.includes(p.eventId)) || ev.active.some((a) => ids.includes(a.eventId) && a.toMonth > state.month);
}

/** Runs once the new month has begun: puts an offer in front of the player when one is due. */
export function offerRush(state: GameState): GameState {
  const r = state.rush;
  if (r.offer || state.month < r.nextOfferMonth) return state;
  if (blocked(state)) return { ...state, rush: { ...r, nextOfferMonth: state.month + 1 } };
  const stream = new Stream(state.rng.rushes);
  const next = state.month + gapFor(state.month - startOf(state), stream);
  return { ...state, rush: { ...r, offer: { month: state.month }, nextOfferMonth: next }, rng: { ...state.rng, rushes: stream.state() } };
}

export type RushAction = { readonly type: 'rush'; readonly mode: RushMode; readonly taps: readonly RushTap[] };

export function applyRush(state: GameState, action: RushAction): ActionResult {
  if (!state.rush.offer) return { ok: false, error: 'no-offer' };
  const prep = rushPrep(state);
  let result: RushResult;
  let rng = state.rng;
  if (action.mode === 'delegate') {
    if (!Array.isArray(action.taps) || action.taps.length > 0) return { ok: false, error: 'bad-taps' };
    result = DELEGATED;
  } else if (action.mode === 'normal' || action.mode === 'relaxed') {
    const setup = setupFor(action.mode, prep);
    const problem = tapProblem(action.taps, setup);
    if (problem) return { ok: false, error: problem };
    const stream = new Stream(state.rng.rushes);
    const drawn = drawOrders(stream, setup.plates);
    rng = { ...state.rng, rushes: stream.state() };
    result = scoreRush(setup, withSpecial(drawn.orders, specialFor(state)), action.taps);
  } else {
    return { ok: false, error: 'bad-mode' };
  }
  let payCents = mulPct(usualPayCents(state, prep), result.payPct);
  if (action.mode === 'relaxed') payCents = Math.min(payCents, usualPayCents(state, prep));
  const rewards: RewardMoment[] = payCents > 0 ? [{ size: 'medium', reason: 'reward.lunchRush', amountCents: payCents }] : [];
  const summary: RushSummary = {
    month: state.month,
    mode: action.mode,
    served: result.served,
    bestStreak: result.bestStreak,
    points: result.points,
    stars: result.stars,
    perfect: result.perfect,
    payCents,
    ...(result.special ? { special: { kind: specialFor(state).kind, outcome: result.special } } : {}),
  };
  const writer = specialFor(state).kind === 'writer' ? result.special : undefined;
  return {
    ok: true,
    state: {
      ...state,
      cashCents: state.cashCents + payCents,
      rng,
      fame: { ...state.fame, buzz: Math.min(100, state.fame.buzz + (writer === 'pleased' ? RUSH.writerBuzz : 0) + (result.perfect ? trickBonus(state, 'perfectBuzz') : 0)) },
      reputation: writer === 'upset' ? Math.max(0, state.reputation + RUSH.writerReputation) : state.reputation,
      rush: { ...state.rush, offer: null, played: state.rush.played + 1, last: summary },
    },
    rewards,
  };
}
