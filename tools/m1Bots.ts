import type { SituationId } from '../src/content/situations';
import { canSwap } from '../src/sim/tickets';
import { DELIVERY } from '../src/content/delivery';
import { deliveryPct } from '../src/sim/delivery';
import { setupCostCents } from '../src/sim/bidding';
import { cityOf, outletBlocker, overseasBlocker, secondStallBlocker, stageOf, unitBlocker } from '../src/sim/branches';
import { KITCHEN, OUTLETS } from '../src/content/growth';
import { kitchenBlocker } from '../src/sim/kitchen';
import { prepareBlocker, prepareCostCents, successionOf, tiredPct } from '../src/sim/succession';
import { startMonthOf } from '../src/sim/opening';
import { CENTRES } from '../src/content/centres';
import type { IngredientQuality, Portion } from '../src/content/offer';
import { OPENING } from '../src/content/opening';
import { applyAction, type Action } from '../src/sim/actions';
import { eventById } from '../src/sim/events';
import { rushOrders, rushPrep, setupFor } from '../src/sim/lunchRush';
import { dishRateCents } from '../src/sim/month';
import { idealFor } from '../src/sim/recipe';
import type { RewardMoment } from '../src/sim/rewards';
import { seedStream, Stream } from '../src/sim/rng';
import { TAPPERS, tapRush } from '../src/sim/rushPlayers';
import { newGame, type GameState } from '../src/sim/state';
import { bidLimits } from '../src/sim/bidding';
import { firstTrickAnswer } from '../src/sim/tricks';

/** A bot that plays the real M1 start: the fair, the bid, then the business. */
export interface M1Bot {
  readonly name: string;
  readonly dish: string;
  /** Monthly bid in cents for one of the tender's centres, or null to wait a month. */
  bid(state: GameState, rng: Stream): { centre: string; cents: number } | null;
  decide(state: GameState, rng: Stream): Action[];
  choose(state: GameState, ids: readonly string[], rng: Stream): string;
  readonly playsRush: boolean;
  readonly picksTricks: boolean;
}

const offerOf = (s: GameState, centre: string) => s.tender?.centres.find((c) => c.centre === centre);
const crowdOf = (s: GameState) => CENTRES.find((c) => c.id === s.stall?.centre)?.crowd ?? null;
const round10 = (c: number) => Math.max(10, Math.round(c / 10) * 10);

function setOffer(s: GameState, pricePct: number, portion: Portion, quality: IngredientQuality): Action[] {
  const out: Action[] = [];
  const price = round10((dishRateCents(s.month, s.stall?.dish ?? 'chickenRice') * pricePct) / 100);
  if (s.priceCents !== price) out.push({ type: 'setPrice', priceCents: price });
  if (s.offer.portion !== portion) out.push({ type: 'setPortion', portion });
  if (s.offer.quality !== quality) out.push({ type: 'setQuality', quality });
  return out;
}

function recipe(s: GameState, offset: number): Action[] {
  const st = s.stall;
  if (!st || st.fair || s.recipe.launched) return [];
  if (!s.recipe.project) {
    const ideal = idealFor(st.dish, crowdOf(s), null);
    const split = { ...ideal };
    if (offset > 0) {
      const from = (['value', 'speed', 'ingredients', 'technique'] as const).find((k) => split[k] >= offset)!;
      const to = from === 'technique' ? 'speed' : 'technique';
      split[from] -= offset;
      split[to] += offset;
    }
    return [{ type: 'recipeStart', dish: st.dish, twist: null, split, side: null }];
  }
  return s.recipe.project.tastings > 0 ? [{ type: 'recipeLaunch' }] : [];
}

function hireWhenBusy(s: GameState, always: boolean): Action[] {
  if (s.crew.assistant || s.crew.offer.length === 0 || !s.stall || s.stall.fair) return [];
  const r = s.lastReport;
  if (always || (r && r.attracted > r.capacity)) return [{ type: 'hire', candidateId: s.crew.offer[0]! }];
  return [];
}

/** The lowest-cost choice in the systems added in M2: light cleaning and the cheapest supplier. */
function cheapest(s: GameState): Action[] {
  if (!s.stall || s.stall.fair) return [];
  const out: Action[] = [];
  if (s.hygiene.level < 70 && s.hygiene.cleaning !== 'normal') out.push({ type: 'setCleaning', cleaning: 'normal' });
  else if (s.hygiene.level >= 70 && s.hygiene.cleaning !== 'light') out.push({ type: 'setCleaning', cleaning: 'light' });
  if (s.supply.main !== 'importer') out.push({ type: 'setSupplier', id: 'importer' });
  return out;
}

/** Uses the free yearly swap on a ticket that has sat for two years. */
function swapStale(s: GameState): Action[] {
  const stale = [...s.tickets.live].sort((a, b) => (a.size === 'long' ? -1 : 0) - (b.size === 'long' ? -1 : 0)).find((t) => s.month - t.startMonth >= 24 && canSwap(s, t.id));
  return stale ? [{ type: 'swapTicket', id: stale.id }] : [];
}

/** Keeps the stall clean: thorough cleaning when the level slips, normal once it is high. */
function keepClean(s: GameState, always = false): Action[] {
  if (!s.stall || s.stall.fair) return [];
  const want = always || s.hygiene.level < 75 ? 'thorough' : s.hygiene.level > 90 ? 'normal' : s.hygiene.cleaning;
  const out: Action[] = want !== s.hygiene.cleaning ? [{ type: 'setCleaning', cleaning: want }] : [];
  if (!s.hygiene.course && s.cashCents >= 300_000) out.push({ type: 'hygieneCourse' });
  else if (!s.hygiene.equipment && s.cashCents >= 800_000) out.push({ type: 'buyHygieneEquipment' });
  return out;
}

export const M1_BOTS: readonly M1Bot[] = [
  {
    name: 'passive',
    dish: 'chickenRice',
    bid: (s) => {
      const o = offerOf(s, 'estateMarket');
      return o ? { centre: o.centre, cents: o.assessedRentCents } : null;
    },
    decide: () => [],
    choose: (_s, ids) => ids[0]!,
    playsRush: false,
    picksTricks: false,
  },
  {
    name: 'random',
    dish: 'chickenRice',
    bid: (s, rng) => {
      const list = s.tender!.centres.filter((c) => !s.tender!.triedCentres.includes(c.centre));
      if (list.length === 0) return null;
      const o = list[rng.below(list.length)]!;
      const { min, max } = bidLimits(o);
      return { centre: o.centre, cents: round10(min + rng.below(Math.min(max, o.assessedRentCents * 4) - min)) };
    },
    decide: (s, rng) => {
      const out: Action[] = [];
      if (rng.chance(30)) out.push({ type: 'setPrice', priceCents: round10((s.priceCents * rng.between(60, 160)) / 100) });
      if (rng.chance(10)) out.push({ type: 'setPortion', portion: (['small', 'normal', 'large'] as const)[rng.below(3)]! });
      if (rng.chance(10)) out.push({ type: 'setQuality', quality: (['budget', 'standard', 'premium'] as const)[rng.below(3)]! });
      if (rng.chance(10)) out.push(...hireWhenBusy(s, true));
      return out;
    },
    choose: (_s, ids, rng) => ids[rng.below(ids.length)]!,
    playsRush: false,
    picksTricks: true,
  },
  {
    name: 'cheapskate',
    dish: 'chickenRice',
    bid: (s) => {
      const o = offerOf(s, 'quietNewTown') ?? s.tender!.centres[0]!;
      if (s.tender!.triedCentres.includes(o.centre)) return null;
      return { centre: o.centre, cents: round10(o.lastWinningBidCents) };
    },
    decide: (s) => [...setOffer(s, 100, 'small', 'budget'), ...recipe(s, 2), ...cheapest(s)],
    choose: (_s, ids) => ids[ids.length - 1]!,
    playsRush: true,
    picksTricks: true,
  },
  {
    name: 'qualityFirst',
    dish: 'charKwayTeow',
    bid: (s) => {
      const o = offerOf(s, 'cbdFoodCentre') ?? s.tender!.centres[0]!;
      if (s.tender!.triedCentres.includes(o.centre)) {
        const e = offerOf(s, 'estateMarket')!;
        return s.tender!.triedCentres.includes(e.centre) ? null : { centre: e.centre, cents: round10(e.lastWinningBidCents * 1.15) };
      }
      return { centre: o.centre, cents: round10(o.lastWinningBidCents * 1.15) };
    },
    decide: (s, rng) => {
      const r = s.lastReport;
      const pct = Math.round((s.priceCents * 100) / dishRateCents(s.month, s.stall?.dish ?? 'chickenRice'));
      const quarter = (s.month - 600) % 2 === 1 ? 5 : 0;
      const raise = r !== null && r.attracted > r.capacity && rng.chance(50) ? 5 : quarter;
      return [...setOffer(s, Math.min(140, Math.max(100, pct + raise)), 'large', 'premium'), ...recipe(s, 0), ...hireWhenBusy(s, false), ...keepClean(s, true)];
    },
    choose: (_s, ids) => ids[0]!,
    playsRush: true,
    picksTricks: true,
  },
  {
    name: 'balanced',
    dish: 'chickenRice',
    bid: (s) => {
      for (const id of ['estateMarket', 'quietNewTown', 'cbdFoodCentre']) {
        const o = offerOf(s, id);
        if (o && !s.tender!.triedCentres.includes(id)) return { centre: id, cents: round10(o.lastWinningBidCents * 1.05) };
      }
      return null;
    },
    decide: (s) => {
      const r = s.lastReport;
      const busy = r ? r.attracted > r.capacity : false;
      const quiet = r ? r.attracted * 100 < r.capacity * 80 : false;
      const pct = busy ? 108 : quiet ? 95 : 100;
      return [...setOffer(s, pct, 'normal', 'standard'), ...recipe(s, 1), ...hireWhenBusy(s, false), ...keepClean(s), ...swapStale(s), ...grow(s), ...succeed(s)];
    },
    choose: (_s, ids) => ids[0]!,
    playsRush: true,
    picksTricks: true,
  },
];

/** Once the cook starts to tire, prepare an apprentice and hand over, keeping the two strongest tricks. */
export function succeed(s: GameState): Action[] {
  const p = successionOf(s).preparing;
  if (p) {
    if (s.month < p.readyMonth) return [];
    const keep = [...s.tricks.owned].sort((a, b) => b.level - a.level).slice(0, 2).map((o) => o.id);
    return [{ type: 'handOver', keep }];
  }
  if (tiredPct(s) === 0 || prepareBlocker(s) !== null || s.cashCents < prepareCostCents(s) + 1_000_000) return [];
  return [{ type: 'prepareSuccessor', kind: 'apprentice' }];
}

/** Sensible growth after the first two years: train the assistant, open a second stall, then a coffee shop. */
function grow(s: GameState): Action[] {
  if (!s.stall || s.stall.fair || s.month - startMonthOf(s) < OPENING.runMonths) return [];
  // Delivery pays while dine-in is stopped; back to the counter afterwards.
  if (s.delivery && deliveryPct(s) === DELIVERY.normalBoostPct) return [{ type: 'setDelivery', on: false }];
  const losing = s.lastReport?.sites?.slice(1).find((l) => l.profitCents < 0);
  if (losing && s.cashCents < 1_000_000) return [{ type: 'closeSite', centre: losing.centre }];
  const a = s.crew.assistant;
  const setup = setupCostCents(s.month);
  if (a && (a.trained ?? 0) === 0 && s.cashCents >= 1_500_000 && (s.crew.trainingMonths ?? 0) === 0) return [{ type: 'trainAssistant' }];
  if (secondStallBlocker(s) === null && s.cashCents >= setup + 3_000_000) return [{ type: 'openSecondStall', centre: s.stall.centre === 'cbdFoodCentre' ? 'estateMarket' : 'cbdFoodCentre', dish: s.stall.dish }];
  const settled = s.branches.some((b) => !b.kind && s.month - b.openedMonth >= 12);
  if (settled && unitBlocker(s, 'estateCoffeeShop') === null && s.cashCents >= setup + 6_000_000 && !s.branches.some((b) => b.centre === 'estateCoffeeShop')) {
    return [{ type: 'openUnit', centre: 'estateCoffeeShop', dish: s.stall.dish }];
  }
  return empireStep(s, EMPIRE_BUFFER.balanced);
}

/** Cash a bot keeps back before each step past the first unit. */
export const EMPIRE_BUFFER = { balanced: 20_000_000, foresight: 6_000_000 } as const;

/** Past stage 4: a second unit, the central kitchen, a franchised outlet, then Johor Bahru, each once it is settled and affordable. */
export function empireStep(s: GameState, buffer: number, streak = 6): Action[] {
  if (!s.stall || s.stall.fair || s.profitStreak < streak) return [];
  const b = s.branches;
  const settled = (pred: (x: GameState['branches'][number]) => boolean, months = 12) => b.some((x) => pred(x) && s.month - x.openedMonth >= months);
  const setup = setupCostCents(s.month);
  if (settled((x) => x.kind === 'coffeeShop') && unitBlocker(s, 'mallFoodCourt') === null && s.cashCents >= setup + buffer) return [{ type: 'openUnit', centre: 'mallFoodCourt', dish: s.stall.dish }];
  if (!s.kitchen && settled((x) => x.kind === 'foodCourt') && kitchenBlocker(s) === null && s.cashCents >= KITCHEN.setupCents + buffer) return [{ type: 'openKitchen' }, { type: 'setKitchenShare', sharePct: 100 }];
  if (s.kitchen && !b.some((x) => x.kind === 'outlet') && outletBlocker(s, 'heartlandMall', true) === null && s.cashCents >= OUTLETS.franchiseFeeCents + buffer) return [{ type: 'openOutlet', centre: 'heartlandMall', franchise: true }];
  if (settled((x) => x.kind === 'outlet', 6) && overseasBlocker(s, 'johorBahru') === null && s.cashCents >= cityOf('johorBahru').setupCents + buffer) return [{ type: 'openOverseas', city: 'johorBahru' }];
  return [];
}

export interface M1Outcome {
  readonly survived: boolean;
  readonly endCashCents: number;
  readonly months: number;
  /** Month index and size of every non-tick reward. */
  readonly rewards: readonly { readonly month: number; readonly size: RewardMoment['size']; readonly reason: string }[];
  readonly stallMonth: number | null;
  readonly start: number;
  /** Month the opening quick ticket was finished, if it was; a replaced ticket never counts. */
  readonly firstQuickMonth: number | null;
  /** Month the business reached stage 4, a coffee shop or food court, if it did. */
  readonly stage4Month: number | null;
  /** Month the business first opened overseas, stage 7, if it did. */
  readonly stage7Month: number | null;
  /** Highest stage reached. */
  readonly topStage: number;
}

export function playM1(bot: M1Bot, seed: string, months: number = OPENING.runMonths, watch?: (s: GameState) => void, situation: SituationId = '2015'): M1Outcome {
  let s = newGame(situation, seed);
  const rng = new Stream(seedStream(`${seed}/m1/${bot.name}`, 'events'));
  const rewards: { month: number; size: RewardMoment['size']; reason: string }[] = [];
  let stallMonth: number | null = null;
  let firstQuick: number | null = null;
  let firstQuickMonth: number | null = null;
  let stage4Month: number | null = null;
  let stage7Month: number | null = null;
  let topStage = 1;
  const apply = (a: Action): boolean => {
    const r = applyAction(s, a);
    if (!r.ok) return false;
    const gone = firstQuick !== null && firstQuickMonth === null && !r.state.tickets.live.some((t) => t.id === firstQuick);
    if (gone && r.rewards.some((m) => m.reason === 'reward.ticketQuick')) firstQuickMonth = s.month;
    for (const m of r.rewards) if (m.size !== 'tick') rewards.push({ month: s.month, size: m.size, reason: m.reason });
    s = r.state;
    return true;
  };
  apply({ type: 'openRun', dish: bot.dish });
  const start = s.month;
  firstQuick = s.tickets.live.find((t) => t.size === 'quick')?.id ?? null;
  while (s.month - start < months && !s.finished) {
    while (s.events.pending.length > 0) {
      const p = s.events.pending[0]!;
      apply({ type: 'choose', eventId: p.eventId, choiceId: bot.choose(s, eventById(p.eventId).choices.map((c) => c.id), rng) });
    }
    if (s.rush.offer) {
      if (bot.playsRush) {
        const setup = setupFor('normal', rushPrep(s));
        const taps = tapRush(TAPPERS.typical, setup, rushOrders(s, 'normal').orders, seedStream(`${seed}/${s.month}`, 'rushes'));
        apply({ type: 'rush', mode: 'normal', taps });
      } else apply({ type: 'rush', mode: 'delegate', taps: [] });
    }
    if (s.tricks.offer) apply(bot.picksTricks ? firstTrickAnswer(s) : { type: 'pickTrick', id: null });
    while (s.tender) {
      const b = bot.bid(s, rng);
      if (!b || !apply({ type: 'placeBid', centre: b.centre, bidCents: b.cents })) {
        apply({ type: 'closeTender' });
        break;
      }
      if (s.stall && !s.stall.fair && stallMonth === null) stallMonth = s.month - start;
    }
    if (s.cashCents < 0 && !s.loan && bot.name !== 'passive') apply({ type: 'borrowFamily' });
    for (const a of bot.decide(s, rng)) apply(a);
    if (!apply({ type: 'endMonth' })) break;
    if (stage4Month === null && stageOf(s) >= 4) stage4Month = s.month;
    if (stage7Month === null && stageOf(s) >= 7) stage7Month = s.month;
    topStage = Math.max(topStage, stageOf(s));
    watch?.(s);
  }
  return { survived: !s.closed, endCashCents: s.cashCents, months: s.month - start, rewards, stallMonth, start, firstQuickMonth, stage4Month, stage7Month, topStage };
}

/** Longest stretch without a reward of this size or larger, in months, from the run start. */
export function longestGap(o: M1Outcome, size: 'small' | 'medium' | 'big', start = 0): number {
  const rank = { tick: 0, small: 1, medium: 2, big: 3 } as const;
  const months = [...new Set(o.rewards.filter((r) => rank[r.size] >= rank[size]).map((r) => r.month))].sort((a, b) => a - b);
  let last = start;
  let gap = 0;
  for (const m of months) {
    gap = Math.max(gap, m - last);
    last = m;
  }
  return Math.max(gap, start + o.months - last);
}
