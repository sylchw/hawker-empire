import { applySuccession, type SuccessionAction } from './succession';
import { COSTS } from '../content/costs';
import { OFFER, PORTIONS, QUALITIES, STORAGES, type IngredientQuality, type Portion, type Storage } from '../content/offer';
import { updateBests } from './bests';
import { FINAL_MONTH, yearOf } from './calendar';
import { applyBidding, renewLease } from './biddingActions';
import { choose, eventById, modifiersAt, startMonth } from './events';
import { HYGIENE } from '../content/hygiene';
import { fameLines, stepFame } from './fame';
import { stepMilestones } from './milestones';
import { applyKitchen, kitchenCostCents, stepKitchen, type KitchenAction } from './kitchen';
import { DELIVERY } from '../content/delivery';
import { applyPayment, commissionCents, paymentDemandPct, type PaymentAction } from './delivery';
import { applyUnit, branchMonth, openOutlet, openOverseas, openSecondStall, signSuburbMall, stageOf, stepOverseas, type BranchAction, type OutletAction, type OverseasAction, type UnitAction } from './branches';
import { stepRegulars, talkToRegular, type RegularAction } from './regulars';
import { applySupply, backupCostCents, contractWith, stepSupply, supplyCostPct, supplyDemandPct, supplyNote, type SupplyAction } from './supply';
import { applyHygiene, cleaningCostCents, shownGrade, stepHygiene, type HygieneAction } from './hygiene';
import { computeLedger, topReasons } from './ledger';
import { applyOpening, fairTender, type OpeningAction } from './opening';
import { applyRush, offerRush, type RushAction } from './lunchRush';
import { canBeHalal, halalMonthlyCents, offerCostPct } from './offer';
import { priceCap } from './twists';
import { monthDemand, nextReputation } from './month';
import { applyRecipeAction, type RecipeAction } from './recipe';
import { divRound } from './intmath';
import { type NewsItem } from './events';
import { EVENT_RULES } from '../content/eventRules';
import { dishRateCents, goingRateCents, rivalAppealOf } from './month';
import { dismiss, familyHelp, hire, stepCrew, train, wagesFor } from './staff';
import type { RewardMoment } from './rewards';
import { addRival, formerAssistantRival, stepRivals } from './rivals';
import { Stream } from './rng';
import { applyTicketAction, spendArmed, stepTickets, type TicketAction } from './tickets';
import { applyTrick, firstTrickAnswer, isQuiet, stepTricks, trickBonus, trickIngredientPct, trickTirePct, type TrickAction } from './tricks';
import { HISTORY_MONTHS, type GameState, type MonthReport } from './state';

export type Action =
  | { readonly type: 'endMonth' }
  | { readonly type: 'setPrice'; readonly priceCents: number }
  | { readonly type: 'setPortion'; readonly portion: Portion }
  | { readonly type: 'setQuality'; readonly quality: IngredientQuality }
  | { readonly type: 'setStorage'; readonly storage: Storage }
  | { readonly type: 'setHalal'; readonly on: boolean }
  | { readonly type: 'hire'; readonly candidateId: string }
  | { readonly type: 'dismiss' }
  | { readonly type: 'trainAssistant' }
  | { readonly type: 'familyHelp' }
  | { readonly type: 'choose'; readonly eventId: string; readonly choiceId: string }
  | { readonly type: 'openTender' }
  | { readonly type: 'placeBid'; readonly centre: string; readonly bidCents: number }
  | { readonly type: 'closeTender' }
  | TicketAction
  | RecipeAction
  | RushAction
  | TrickAction
  | OpeningAction
  | { readonly type: 'borrowFamily' }
  | HygieneAction
  | SupplyAction
  | RegularAction
  | BranchAction
  | UnitAction
  | PaymentAction
  | KitchenAction
  | OutletAction
  | OverseasAction
  | SuccessionAction;

export type ActionResult =
  | { readonly ok: true; readonly state: GameState; readonly rewards: readonly RewardMoment[] }
  | { readonly ok: false; readonly error: string };

const MAX_PRICE_CENTS = 100_000;

export function applyAction(state: GameState, action: Action): ActionResult {
  if (state.finished) return { ok: false, error: 'run-finished' };
  switch (action.type) {
    case 'setPrice': {
      const p = action.priceCents;
      if (!Number.isSafeInteger(p) || p < 1 || p > MAX_PRICE_CENTS) return { ok: false, error: 'bad-price' };
      if (p > priceCap(state)) return { ok: false, error: 'grandmothers-rule' };
      return { ok: true, state: { ...state, priceCents: p }, rewards: [] };
    }
    case 'setPortion':
      if (!PORTIONS.includes(action.portion)) return { ok: false, error: 'bad-portion' };
      return { ok: true, state: { ...state, offer: { ...state.offer, portion: action.portion } }, rewards: [] };
    case 'setQuality':
      if (!QUALITIES.includes(action.quality)) return { ok: false, error: 'bad-quality' };
      return { ok: true, state: { ...state, offer: { ...state.offer, quality: action.quality } }, rewards: [] };
    case 'setSupplier':
    case 'setBackup':
    case 'negotiate':
    case 'answerCounter':
      return applySupply(state, action);
    case 'setCleaning':
    case 'buyHygieneEquipment':
    case 'hygieneCourse':
      return applyHygiene(state, action);
    case 'prepareSuccessor':
    case 'handOver':
      return applySuccession(state, action);
    case 'openOverseas':
      return openOverseas(state, action);
    case 'openOutlet':
      return openOutlet(state, action);
    case 'openKitchen':
    case 'setKitchenShare':
      return applyKitchen(state, action);
    case 'setDelivery':
    case 'goCashless':
      return applyPayment(state, action);
    case 'openUnit':
    case 'closeSite':
    case 'setOrders':
      return applyUnit(state, action);
    case 'openSecondStall':
      return openSecondStall(state, action);
    case 'talkToRegular':
      return talkToRegular(state, action.id);
    case 'setHalal':
      if (action.on && (!state.stall || !canBeHalal(state.stall.dish))) return { ok: false, error: 'not-halal-dish' };
      return { ok: true, state: { ...state, halal: action.on }, rewards: action.on && !state.halal ? [{ size: 'small', reason: 'reward.halal' }] : [] };
    case 'setStorage':
      if (!STORAGES.includes(action.storage)) return { ok: false, error: 'bad-storage' };
      return { ok: true, state: { ...state, offer: { ...state.offer, storage: action.storage } }, rewards: [] };
    case 'trainAssistant':
    case 'familyHelp': {
      const r = action.type === 'trainAssistant' ? train(state) : familyHelp(state);
      return r.ok ? { ok: true, state: r.state, rewards: [] } : r;
    }
    case 'hire': {
      const r = hire(state, action.candidateId);
      return r.ok ? { ok: true, state: r.state, rewards: [{ size: 'small', reason: 'reward.hired' }] } : r;
    }
    case 'dismiss': {
      const r = dismiss(state);
      return r.ok ? { ok: true, state: r.state, rewards: [] } : r;
    }
    case 'choose': {
      const r = choose(state.events, state.month, action.eventId, action.choiceId, state.seed);
      if (!r.ok) return r;
      const delta = eventById(action.eventId).choices.find((c) => c.id === action.choiceId)?.priceDeltaCents ?? 0;
      const priceCents = Math.min(Math.max(state.priceCents, priceCap(state)), Math.max(OFFER.priceStepCents, state.priceCents + delta));
      // Going on the apps in a dine-in stop, or accepting QR payment, switches those on for good.
      const delivery = state.delivery || (action.choiceId === 'delivery' && (DELIVERY.dineInStopEvents as readonly string[]).includes(action.eventId));
      const cashless = state.cashless || (action.eventId === 'cashless2020' && action.choiceId === 'accept');
      // Ending a franchisee's contract closes their outlet.
      const gone = action.eventId === 'franchiseCorners' && action.choiceId === 'endContract' ? (state.branches ?? []).findIndex((b) => b.franchise) : -1;
      const branches = gone >= 0 ? [...state.branches.slice(0, gone), ...state.branches.slice(gone + 1)] : state.branches;
      const chosen: GameState = { ...state, events: r.events, priceCents, delivery, cashless, branches };
      return { ok: true, state: action.eventId === 'overseasMall' && action.choiceId === 'signQuickly' ? signSuburbMall(chosen) : chosen, rewards: [{ size: 'medium', reason: 'reward.eventResult' }] };
    }
    case 'openTender':
    case 'placeBid':
    case 'closeTender':
      return applyBidding(state, action);
    case 'recipeStart':
    case 'recipeRefine':
    case 'recipeLaunch':
    case 'recipeDrop':
      return applyRecipeAction(state, action);
    case 'rush': {
      const r = applyRush(state, action);
      return r.ok ? { ...r, state: spendArmed(r.state) } : r;
    }
    case 'playCard':
    case 'swapTicket':
      return applyTicketAction(state, action);
    case 'pickTrick':
      return applyTrick(state, action);
    case 'openRun':
      return applyOpening(state, action);
    case 'borrowFamily':
      if (state.loan) return { ok: false, error: 'already-borrowed' };
      return {
        ok: true,
        state: { ...state, cashCents: state.cashCents + COSTS.familyLoanCents, loan: { owedCents: COSTS.familyLoanCents, fromMonth: state.month + COSTS.familyLoanGraceMonths } },
        rewards: [],
      };
    case 'endMonth':
      if (state.events.pending.length > 0 || state.rush.offer || state.tricks.offer) return { ok: false, error: 'decision-pending' };
      return endMonth(state);
  }
}

function endMonth(state: GameState): ActionResult {
  const customers = new Stream(state.rng.customers);
  const mods = modifiersAt(state.events, state.month);
  const supply = supplyNote(state);
  const demandPct = paymentDemandPct(state, mods);
  const d = monthDemand(state, customers, demandPct, undefined, supplyDemandPct(supply));
  const lastRivals = state.rivals.lastAppeal;
  const held = d && rivalAppealOf(state) !== lastRivals ? monthDemand(state, new Stream(state.rng.customers), demandPct, lastRivals, supplyDemandPct(supply)) : d;
  const rivalPlates = d && held ? d.sold - held.sold : 0;
  const year = yearOf(state.month);
  const ledger = computeLedger({
    year,
    plates: d ? d.sold : 0,
    priceCents: state.priceCents,
    rentCents: state.stall ? Math.max(0, state.stall.rentCents + mods.rentCents) : 0,
    staffWagesCents: state.staffWagesCents,
    ingredientCostPct: divRound(divRound(mods.ingredientCostPct * trickIngredientPct(state, d ? isQuiet(d.sold, d.capacity) : false), 100) * supplyCostPct(state, supply), 100),
    offerCostPct: offerCostPct(state.offer),
    utilityCostPct: mods.utilityCostPct,
    cleaningCents: state.stall ? kitchenCostCents(state) + cleaningCostCents(state.hygiene) + backupCostCents(state) + (state.halal ? halalMonthlyCents(year) : 0) + commissionCents(state, demandPct, (d ? d.sold : 0) * state.priceCents) : 0,
  });
  const fatigue = Math.max(state.crew.ownerFatigue, state.crew.assistant ? state.crew.assistant.fatigue : 0);
  const hygieneStep = d
    ? stepHygiene(state.hygiene, { seed: state.seed, month: state.month, busyPct: d.capacity > 0 ? divRound(d.sold * 100, d.capacity) : 0, fatigue, bonus: trickBonus(state, 'hygieneChange') })
    : { hygiene: state.hygiene, note: { inspected: false, points: 0, suspendedDays: 0, levelChange: 0 } };
  const repay = state.loan && state.month >= state.loan.fromMonth ? Math.min(state.loan.owedCents, COSTS.familyLoanRepayCents) : 0;
  const siteLines = (state.branches ?? []).map((b) => branchMonth(state, b));
  const branchProfit = siteLines.reduce((n, l) => n + l.profitCents, 0);
  const cashAfterCents = state.cashCents + ledger.leftCents + mods.cashCents - repay + branchProfit;
  const loan = state.loan ? { ...state.loan, owedCents: state.loan.owedCents - repay } : null;
  const report: MonthReport = {
    month: state.month,
    plates: ledger.plates,
    interested: d ? d.interested : 0,
    attracted: d ? d.attracted : 0,
    capacity: d ? d.capacity : 0,
    unserved: d ? d.unserved : 0,
    walkedAway: d ? d.walkedAway : 0,
    queueOverPct: d ? d.queueOverPct : 0,
    reputationChange: (d ? d.reputationChange : 0) + mods.reputation + (hygieneStep.note.suspendedDays > 0 ? HYGIENE.suspendReputation : 0),
    revenueCents: ledger.revenueCents,
    costCents: ledger.revenueCents - ledger.profitCents,
    profitCents: ledger.profitCents,
    ledger,
    reasons: state.lastReport ? topReasons(state.lastReport.ledger, ledger, 3, rivalPlates) : [],
    cashBeforeCents: state.cashCents,
    cashAfterCents,
    effects: mods.sources,
    rivalNotes: state.rivals.notes,
    hygiene: hygieneStep.note,
    supply,
    fame: fameLines(state.fame, state.month),
    ...(siteLines.length > 0
      ? { sites: [{ centre: state.stall?.centre ?? '', dish: state.stall?.dish ?? '', plates: ledger.plates, revenueCents: ledger.revenueCents, profitCents: ledger.profitCents }, ...siteLines] }
      : {}),
  };
  const negativeMonths = cashAfterCents < 0 ? state.negativeMonths + 1 : 0;
  const closed = negativeMonths > COSTS.cashWarningMonths || hygieneStep.note.licenceLost === true;
  const nextMonth = state.month + 1;
  const lease = renewLease(state.stall, nextMonth);
  const finished = closed || state.month >= FINAL_MONTH;
  const eventRng = new Stream(state.rng.events);
  const rivalRng = new Stream(state.rng.rivals);
  const step = stepRivals({
    rivals: state.rivals,
    stream: rivalRng,
    going: goingRateCents(state.month),
    nextGoing: goingRateCents(nextMonth),
    nextMonth,
    playerPriceCents: state.priceCents,
    interested: d ? d.interested : 0,
    playerAppeal: d ? d.appeal : 0,
    sharePm: d && d.interested > 0 ? divRound(d.attracted * 1000, d.interested) : null,
  });
  const started = finished ? state.events : startMonth(state.events, state.situation, nextMonth, eventRng, state.stall?.dish, !state.stall || state.stall.fair ? 'fair' : 'stall', trickBonus(state, 'hintMonths'), { stage: stageOf(state), franchise: (state.branches ?? []).some((b) => b.franchise), reputation: state.reputation });
  const news: readonly NewsItem[] = finished ? started.news : [...started.news, ...step.news].slice(-EVENT_RULES.newsKept);
  const staffRng = new Stream(state.rng.staff);
  const crewStep = stepCrew(state.crew, state.month, d ? d.attracted : 0, d ? d.capacity : 0, staffRng, trickTirePct(state));
  const trickStep = stepTricks(state, ledger.plates);
  const leaseNews: readonly NewsItem[] = [...(lease.news ? [{ month: nextMonth, text: lease.news }] : []), ...crewStep.news];
  const events = { ...started, news: finished ? news : [...news, ...leaseNews].slice(-EVENT_RULES.newsKept) };
  const best = updateBests(state.bests, ledger);
  const next: GameState = {
    ...state,
    month: nextMonth,
    cashCents: cashAfterCents,
    stall: lease.stall,
    tender: state.tender ? { ...state.tender, month: nextMonth, triedCentres: [] } : null,
    reputation: nextReputation(state.reputation, report.reputationChange),
    crew: crewStep.crew,
    staffWagesCents: wagesFor(crewStep.crew, yearOf(nextMonth)),
    lastReport: report,
    bests: best.bests,
    negativeMonths,
    loan,
    closed,
    finished,
    events,
    rivals: crewStep.rivalOpened ? addRival(step.rivals, formerAssistantRival(crewStep.rivalOpened.trained, goingRateCents(nextMonth))) : step.rivals,
    knowHow: trickStep.knowHow,
    tricks: trickStep.tricks,
    hygiene: hygieneStep.hygiene,
    supply: stepSupply(state.supply, nextMonth, trickBonus(state, 'relationshipGain')),
    regulars: stepRegulars(state),
    kitchen: stepKitchen(state.kitchen),
    branches: stepOverseas(state),
    history: [
      ...(state.history ?? []),
      {
        month: state.month,
        plates: ledger.plates + siteLines.reduce((n, l) => n + l.plates, 0),
        takingsCents: ledger.revenueCents + siteLines.reduce((n, l) => n + l.revenueCents, 0),
        costsCents: ledger.revenueCents - ledger.profitCents + siteLines.reduce((n, l) => n + l.revenueCents - l.profitCents, 0),
        profitCents: ledger.profitCents + branchProfit,
        cashCents: cashAfterCents,
      },
    ].slice(-HISTORY_MONTHS),
    profitStreak: ledger.profitCents + branchProfit > 0 ? (state.profitStreak ?? 0) + 1 : 0,
    fame: state.stall ? stepFame(state.fame, { seed: state.seed, month: state.month, reputation: state.reputation, eventFame: mods.fame, grade: shownGrade(state.hygiene, state.month), bonus: trickBonus(state, 'buzz') }) : state.fame,
    rng: { ...state.rng, tricks: trickStep.tricksRng.state(), customers: customers.state(), events: eventRng.state(), rivals: rivalRng.state(), staff: staffRng.state() },
  };
  const improved = state.lastReport !== null && report.profitCents > state.lastReport.profitCents;
  // A profitable month counts the whole business, not just the home stall.
  const wholeProfit = ledger.profitCents + branchProfit;
  const rewards: RewardMoment[] =
    wholeProfit > 0
      ? [{ size: 'small', reason: 'reward.profitableMonth', amountCents: wholeProfit }]
      : improved
        ? [{ size: 'small', reason: 'reward.betterMonth', amountCents: report.profitCents - state.lastReport!.profitCents }]
        : [];
  const ticketed = finished ? { state: next, rewards: [] } : stepTickets(next, report);
  const marked = stepMilestones(state, ticketed.state, ledger.plates + siteLines.reduce((n, l) => n + l.plates, 0));
  // The books show cash after ticket and milestone payouts, as the top bar does.
  const h = marked.state.history;
  const booked: GameState = { ...marked.state, history: [...h.slice(0, -1), { ...h[h.length - 1]!, cashCents: marked.state.cashCents }] };
  return { ok: true, state: finished ? booked : followOrders(fairTender(offerRush(booked))), rewards: [...rewards, ...best.rewards, ...ticketed.rewards, ...marked.rewards] };
}

/** Managers carry out the standing orders: rush offers to the staff, random cards answered with their first choice. */
function followOrders(state: GameState): GameState {
  if (stageOf(state) < 4) return state;
  let s = state;
  const o = s.orders;
  if (o.cardsToManager) {
    for (let p = s.events.pending[0]; p && eventById(p.eventId).kind === 'random'; p = s.events.pending[0]) {
      const r = choose(s.events, s.month, p.eventId, eventById(p.eventId).choices[0]!.id, s.seed);
      if (!r.ok) break;
      s = { ...s, events: r.events };
    }
  }
  if (o.rushToStaff && s.rush.offer) {
    const r = applyRush(s, { type: 'rush', mode: 'delegate', taps: [] });
    if (r.ok) s = r.state;
  }
  if (o.priceToRate && s.stall) {
    const rate = Math.min(priceCap(s), Math.round(dishRateCents(s.month, s.stall.dish) / OFFER.priceStepCents) * OFFER.priceStepCents);
    if (rate !== s.priceCents) s = { ...s, priceCents: rate };
  }
  if (o.keepClean) {
    const h = s.hygiene;
    const want = h.level < 75 ? 'thorough' : h.level > 90 ? 'normal' : h.cleaning;
    if (want !== h.cleaning) s = { ...s, hygiene: { ...h, cleaning: want } };
  }
  if (o.renewDeals && !contractWith(s, s.supply.main)) {
    const r = applySupply(s, { type: 'negotiate', supplier: s.supply.main, months: 12, volume: 'large', ask: 'price' });
    if (r.ok && r.state.supply.counter) {
      const t = applySupply(r.state, { type: 'answerCounter', accept: true });
      if (t.ok) s = t.state;
    } else if (r.ok) s = r.state;
  }
  if (o.pickTricks && s.tricks.offer) {
    const r = applyTrick(s, firstTrickAnswer(s));
    if (r.ok) s = r.state;
  }
  return s;
}
