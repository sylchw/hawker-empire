import type { SuccessionState } from './succession';
import type { Branch, SiteLine, StandingOrders } from './branches';
import type { KitchenState } from './kitchen';
import { newRegulars, type RegularsState } from './regulars';
import { newFame, type FameLine, type FameState } from './fame';
import { newSupply, type SupplyNote, type SupplyState } from './supply';
import { newHygiene, type HygieneNote, type HygieneState } from './hygiene';
import { MARKET } from '../content/market';
import { DEFAULT_OFFER, type Offer } from '../content/offer';
import { SITUATIONS, type SituationId } from '../content/situations';
import { BIDDING } from '../content/bidding';
import type { BidResult, Tender } from './bidding';
import { monthIndex, yearOf } from './calendar';
import { NO_BESTS, type Bests } from './bests';
import { newRushState, type RushState } from './lunchRush';
import { rentFor, type Ledger, type Reason } from './ledger';
import { newEventState, startMonth, type ActiveEffect, type EventState } from './events';
import { newRecipeState, type RecipeState } from './recipe';
import { goingRateCents } from './month';
import { newRivals, type RivalsState } from './rivals';
import { seedRng, Stream, type RngState } from './rng';
import { newCrew, type Crew } from './staff';
import { EMPTY_TICKETS, initTickets, type TicketState } from './tickets';
import { newTricks, type TricksState } from './tricks';

export const RULES_VERSION = 39;

export interface Stall {
  readonly centre: string;
  readonly dish: string;
  readonly rentCents: number;
  /** The rent bid that won the stall, or the renewed rent. */
  readonly bidCents: number;
  readonly leaseEndMonth: number;
  /** Set while selling at the opening fair, before a stall is won. */
  readonly fair?: true;
  /** Month a won stall opened; unset for a stall that is already known. */
  readonly openedMonth?: number;
}

export interface MonthReport {
  readonly month: number;
  readonly plates: number;
  readonly interested: number;
  readonly attracted: number;
  readonly capacity: number;
  readonly unserved: number;
  readonly walkedAway: number;
  readonly queueOverPct: number;
  readonly reputationChange: number;
  readonly revenueCents: number;
  readonly costCents: number;
  readonly profitCents: number;
  readonly ledger: Ledger;
  /** Why profit changed since last month; adds up to the change. */
  readonly reasons: readonly Reason[];
  readonly cashBeforeCents: number;
  readonly cashAfterCents: number;
  /** Event effects that applied this month. */
  readonly effects: readonly ActiveEffect[];
  /** Rival moves that were in effect this month. */
  readonly rivalNotes: readonly string[];
  /** Inspection, points and suspension this month; absent in reports from before hygiene. */
  readonly hygiene?: HygieneNote;
  /** Deliveries this month; absent in reports from before suppliers. */
  readonly supply?: SupplyNote;
  /** Fame channels that moved demand this month. */
  readonly fame?: readonly FameLine[];
  /** Each site's month, home stall first, once there is more than one. */
  readonly sites?: readonly SiteLine[];
}

/** One month in the books, across every site. */
export interface BookLine {
  readonly month: number;
  readonly plates: number;
  readonly takingsCents: number;
  readonly costsCents: number;
  readonly profitCents: number;
  /** Cash at the end of the month, after family costs and loans. */
  readonly cashCents: number;
}

export const HISTORY_MONTHS = 36;

export interface GameState {
  readonly rulesVersion: number;
  readonly situation: SituationId;
  readonly seed: string;
  readonly month: number;
  readonly cashCents: number;
  readonly priceCents: number;
  readonly offer: Offer;
  readonly reputation: number;
  readonly stall: Stall | null;
  readonly staffWagesCents: number;
  readonly crew: Crew;
  readonly lastReport: MonthReport | null;
  readonly bests: Bests;
  /** Family loan still owed, and the month repayments start; null before borrowing. */
  readonly loan: { readonly owedCents: number; readonly fromMonth: number } | null;
  readonly rush: RushState;
  /** Month ends in a row with cash below zero. */
  readonly negativeMonths: number;
  readonly closed: boolean;
  readonly finished: boolean;
  readonly events: EventState;
  readonly tender: Tender | null;
  readonly lastBid: BidResult | null;
  /** Know-how points toward tricks; every recipe tasting and launch earns some. */
  readonly knowHow: number;
  readonly tricks: TricksState;
  readonly recipe: RecipeState;
  readonly rivals: RivalsState;
  readonly tickets: TicketState;
  readonly hygiene: HygieneState;
  readonly supply: SupplyState;
  readonly fame: FameState;
  /** Halal certified; only dishes without pork or lard can be. */
  readonly halal: boolean;
  /** The starting twist, if any; a twisted run is not for leaderboards. */
  readonly twist?: string;
  /** Who runs the home stall, and any successor being prepared; absent until the first change. */
  readonly succession?: SuccessionState;
  /** Grandmother's rule: prices never rise above this. */
  readonly priceCapCents?: number;
  readonly regulars: RegularsState;
  /** Second and later stalls. */
  readonly branches: readonly Branch[];
  /** Months in a row with a profit. */
  readonly profitStreak: number;
  readonly orders: StandingOrders;
  /** Selling through the delivery apps. */
  readonly delivery: boolean;
  /** Taking cashless payment. */
  readonly cashless: boolean;
  /** Plates sold across every site over the run. */
  readonly platesServed: number;
  /** The last three years of month ends, oldest first, for the books. */
  readonly history: readonly BookLine[];
  /** Central kitchen, from stage 5; null until opened. */
  readonly kitchen: KitchenState | null;
  readonly rng: RngState;
}

function startStall(centre: string, dish: string, month: number): Stall {
  const rentCents = rentFor(centre, yearOf(month));
  return { centre, dish, rentCents, bidCents: rentCents, leaseEndMonth: month + BIDDING.leaseMonths };
}

export function newGame(situation: SituationId, seed: string): GameState {
  const s = SITUATIONS[situation];
  const rng = seedRng(seed);
  const eventRng = new Stream(rng.events);
  const rivalRng = new Stream(rng.rivals);
  const staffRng = new Stream(rng.staff);
  const rushRng = new Stream(rng.rushes);
  const month = monthIndex(s.startYear, 1);
  const events = startMonth(newEventState(situation, eventRng), situation, month, eventRng);
  const game: GameState = {
    rulesVersion: RULES_VERSION,
    situation,
    seed,
    month,
    cashCents: s.startCashCents,
    priceCents: s.startPriceCents,
    offer: DEFAULT_OFFER,
    reputation: MARKET.startReputation,
    stall: startStall(s.startCentre, s.startDish, month),
    staffWagesCents: 0,
    crew: newCrew(staffRng, SITUATIONS[situation].startYear),
    lastReport: null,
    bests: NO_BESTS,
    loan: null,
    negativeMonths: 0,
    closed: false,
    finished: false,
    events,
    tender: null,
    lastBid: null,
    knowHow: 0,
    tricks: newTricks(),
    recipe: newRecipeState(),
    rivals: newRivals(s.startYear, goingRateCents(month), rivalRng),
    rush: newRushState(situation, rushRng),
    tickets: EMPTY_TICKETS,
    hygiene: newHygiene(),
    supply: newSupply(),
    fame: newFame(),
    halal: false,
    regulars: newRegulars(),
    branches: [],
    profitStreak: 0,
    orders: { rushToStaff: false, cardsToManager: false },
    delivery: false,
    cashless: false,
    platesServed: 0,
    history: [],
    kitchen: null,
    rng: { ...rng, events: eventRng.state(), rivals: rivalRng.state(), staff: staffRng.state(), rushes: rushRng.state() },
  };
  const first = initTickets(game);
  return { ...game, tickets: first.tickets, rng: { ...game.rng, tricks: first.tricks } };
}
