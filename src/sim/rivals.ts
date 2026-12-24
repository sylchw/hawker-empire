import { RIVALS } from '../content/centres';
import { HIRING } from '../content/hiring';
import { FIGHTER_RULES as F, MASTER_RULES as M, NEWS_MIN_CHANGE_PCT } from '../content/rivals';
import { MARKET } from '../content/market';
import { text } from '../content/strings';
import { appealOf, valuePctFor } from './demand';
import type { NewsItem } from './events';
import { divRound, lookup, mulPct } from './intmath';
import type { Stream } from './rng';

export interface RivalState {
  readonly id: string;
  readonly kind: 'priceFighter' | 'oldMaster';
  readonly pricePct: number;
  readonly qualityPct: number;
  readonly standingPct: number;
  readonly cashCents: number;
  readonly war: boolean;
  readonly warMonths: number;
  /** Months left shut after running out of cash. */
  readonly closedMonths: number;
  readonly staminaPct: number;
  /** Text key for the one-line mood. */
  readonly mood: string;
}

export interface RivalsState {
  readonly list: readonly RivalState[];
  /** Total rival appeal that applied last month. */
  readonly lastAppeal: number;
  /** Player's share of interested customers last month, in tenths of a percent. */
  readonly lastSharePm: number | null;
  /** Rival moves in effect this month, for the monthly report. */
  readonly notes: readonly string[];
}

const startPctOf = (id: string) => RIVALS.find((r) => r.id === id)?.pricePct ?? 100;

export function newRivals(startYear: number, going: number, rng: Stream): RivalsState {
  const list: RivalState[] = RIVALS.filter((r) => r.fromYear <= startYear && !r.later).map((r) =>
    r.type === 'priceFighter'
      ? {
          id: r.id,
          kind: 'priceFighter',
          pricePct: r.pricePct,
          qualityPct: F.qualityPct,
          standingPct: F.standingPct,
          cashCents: going * rng.between(F.startCashPlates[0], F.startCashPlates[1]),
          war: false,
          warMonths: 0,
          closedMonths: 0,
          staminaPct: 100,
          mood: 'rival.mood.fighter.calm',
        }
      : {
          id: r.id,
          kind: 'oldMaster',
          pricePct: r.pricePct,
          qualityPct: M.qualityPct,
          standingPct: M.standingPct,
          cashCents: 0,
          war: false,
          warMonths: 0,
          closedMonths: 0,
          staminaPct: M.startStaminaPct,
          mood: 'rival.mood.master.steady',
        },
  );
  const base = { list, lastAppeal: 0, lastSharePm: null, notes: [] };
  return { ...base, lastAppeal: totalAppeal(base, going) };
}

/** A former assistant opens a stall: a price fighter with the skill you taught them. */
export function formerAssistantRival(trained: number, going: number): RivalState {
  const r = RIVALS.find((x) => x.id === 'formerAssistant')!;
  return {
    id: r.id,
    kind: 'priceFighter',
    pricePct: r.pricePct,
    qualityPct: F.qualityPct + trained * HIRING.leaving.qualityPerLevel,
    standingPct: F.standingPct,
    cashCents: going * F.startCashPlates[0],
    war: false,
    warMonths: 0,
    closedMonths: 0,
    staminaPct: 100,
    mood: 'rival.mood.fighter.calm',
  };
}

export function addRival(s: RivalsState, r: RivalState): RivalsState {
  if (s.list.some((x) => x.id === r.id)) return s;
  return { ...s, list: [...s.list, r] };
}

export const rivalPriceCents = (r: RivalState, going: number) => mulPct(going, r.pricePct);

export function rivalAppeal(r: RivalState, going: number): number {
  if (r.closedMonths > 0) return 0;
  const quality = r.kind === 'oldMaster' ? mulPct(r.qualityPct, lookup(M.staminaQuality, r.staminaPct)) : r.qualityPct;
  return appealOf(quality, r.standingPct, valuePctFor(rivalPriceCents(r, going), going), 100);
}

export const totalAppeal = (s: Pick<RivalsState, 'list'>, going: number) => s.list.reduce((sum, r) => sum + rivalAppeal(r, going), 0);

/** What a rival earns per plate at the going rate. */
export function rivalMarginCents(r: RivalState, going: number): number {
  return r.kind === 'priceFighter' ? rivalPriceCents(r, going) - mulPct(going, F.unitCostPct) : 0;
}

/** Hook for the later recipe offer: Old Master is old enough to sell up. */
export function recipeOfferReady(s: RivalsState): boolean {
  return s.list.some((r) => r.kind === 'oldMaster' && r.staminaPct <= M.offerStaminaPct);
}

export const priceLabel = (cents: number) => `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;

export function rivalLine(key: string, r: RivalState, going: number): string {
  return text(key).replace('{name}', text(RIVALS.find((x) => x.id === r.id)?.name ?? r.id)).replace('{price}', priceLabel(rivalPriceCents(r, going)));
}

export interface RivalStepInput {
  readonly rivals: RivalsState;
  readonly stream: Stream;
  /** Going rate this month and next. */
  readonly going: number;
  readonly nextGoing: number;
  readonly nextMonth: number;
  readonly playerPriceCents: number;
  /** Customers interested this month, and the player's appeal and share of them. */
  readonly interested: number;
  readonly playerAppeal: number;
  readonly sharePm: number | null;
}

export interface RivalStep {
  readonly rivals: RivalsState;
  readonly news: readonly NewsItem[];
}

/** Ends the month for the rivals; they react to what the player did this month, so their moves land next month. */
export function stepRivals(i: RivalStepInput): RivalStep {
  const { rivals, going } = i;
  const total = totalAppeal(rivals, going);
  const pool = i.playerAppeal + total + MARKET.elsewhereAppeal;
  const playerPct = divRound(i.playerPriceCents * 100, going);
  const jumpPm = i.sharePm !== null && rivals.lastSharePm !== null ? i.sharePm - rivals.lastSharePm : 0;
  const news: NewsItem[] = [];
  const notes: string[] = [];
  const list = rivals.list.map((r) => {
    const plates = pool > 0 ? divRound(i.interested * rivalAppeal(r, going), pool) : 0;
    const next = r.kind === 'priceFighter' ? stepFighter(r, { going, playerPct, plates, jumpPm }) : stepMaster(r, { playerPct, jumpPm, stream: i.stream });
    const line = next.news ? rivalLine(next.news, next.state, i.nextGoing) : null;
    if (line) {
      news.push({ month: i.nextMonth, text: line });
      notes.push(line);
    }
    return next.state;
  });
  return { rivals: { list, lastAppeal: total, lastSharePm: i.sharePm, notes }, news };
}

interface Step {
  readonly state: RivalState;
  readonly news: string | null;
}

function stepFighter(r: RivalState, c: { going: number; playerPct: number; plates: number; jumpPm: number }): Step {
  const start = startPctOf(r.id);
  if (r.closedMonths > 0) {
    if (r.closedMonths > 1) return { state: { ...r, closedMonths: r.closedMonths - 1 }, news: null };
    const state = { ...r, closedMonths: 0, pricePct: start, standingPct: F.standingPct - mulPct(F.standingPct, F.reopenStandingLossPct), cashCents: c.going * F.reopenCashPlates, mood: 'rival.mood.fighter.calm' };
    return { state, news: 'rival.news.reopen' };
  }
  const profit = c.plates * (mulPct(c.going, r.pricePct) - mulPct(c.going, F.unitCostPct)) - c.going * F.fixedPlates;
  const cash = Math.min(c.going * F.cashCapPlates, r.cashCents + profit);
  if (cash < 0) {
    const state = { ...r, cashCents: 0, war: false, warMonths: 0, closedMonths: F.closedMonths, pricePct: start, mood: 'rival.mood.fighter.closed' };
    return { state, news: 'rival.news.closed' };
  }
  const p = c.playerPct;
  const clampFloor = (v: number) => Math.max(F.floorPct, v);
  let pct = r.pricePct;
  let war = r.war;
  let mood = r.mood;
  let kind: 'match' | 'undercut' | 'raise' | null = null;
  if (p <= F.warTriggerPct || (war && p <= F.ceaseFirePct)) {
    war = true;
    pct = clampFloor(p);
    mood = cash < c.going * F.strainedPlates ? 'rival.mood.fighter.strained' : 'rival.mood.fighter.match';
    kind = pct < r.pricePct ? 'match' : null;
  } else {
    war = false;
    if (p < pct) {
      pct = clampFloor(p - 1);
      mood = 'rival.mood.fighter.undercut';
      kind = pct < r.pricePct ? 'undercut' : null;
    } else if (c.jumpPm >= F.shareJumpPm) {
      pct = clampFloor(pct - F.undercutStepPct);
      mood = 'rival.mood.fighter.undercut';
      kind = pct < r.pricePct ? 'undercut' : null;
    } else if (pct < start) {
      pct = Math.min(start, pct + F.recoverStepPct);
      mood = pct < start ? 'rival.mood.fighter.recover' : 'rival.mood.fighter.calm';
      kind = 'raise';
    } else {
      mood = 'rival.mood.fighter.calm';
    }
  }
  const moved = Math.abs(pct - r.pricePct) >= NEWS_MIN_CHANGE_PCT;
  const state = { ...r, pricePct: pct, cashCents: cash, war, warMonths: war ? r.warMonths + 1 : 0, mood };
  return { state, news: moved && kind ? `rival.news.${kind}` : null };
}

function stepMaster(r: RivalState, c: { playerPct: number; jumpPm: number; stream: Stream }): Step {
  const start = startPctOf(r.id);
  const staminaPct = Math.max(0, r.staminaPct - c.stream.between(0, M.staminaLossMax));
  let pct = r.pricePct;
  let mood = staminaPct < M.slowsAt[0]! ? 'rival.mood.master.tired' : 'rival.mood.master.steady';
  if (c.jumpPm >= M.shareJumpPm && pct > M.minPricePct) {
    pct -= 1;
    mood = 'rival.mood.master.ease';
  } else if (pct < start) pct += 1;
  const slowed = M.slowsAt.some((t) => r.staminaPct > t && staminaPct <= t);
  return { state: { ...r, pricePct: pct, staminaPct, mood }, news: slowed ? 'rival.news.masterSlows' : null };
}
