export type TicketSize = 'quick' | 'medium' | 'long';
export const TICKET_SIZES: readonly TicketSize[] = ['quick', 'medium', 'long'];

export const TICKET_RULES = {
  /** Planned months from drawing to finishing, by size. */
  months: { quick: [1, 3], medium: [6, 12], long: [24, 36] },
  /** Cash reward as a percentage of a normal month's profit, and know-how. */
  reward: { quick: { pct: 8, knowHow: 2 }, medium: { pct: 15, knowHow: 3 }, long: { pct: 40, knowHow: 0 } },
  minBasisCents: 20_000,
  maxCards: 3,
  /** First plate target, about what the fair sells in a month. */
  firstPlates: 1600,
  platesUpPct: 110,
  plateStep: 50,
  mediumPlatesUpPct: 105,
  costDownPct: 95,
  cashUpPct: 150,
  cashStepCents: 10_000,
  reputationUp: 10,
  steadyMonths: 3,
  bankMonths: 12,
  shareMonths: 2,
  sharePm: 500,
  platesMonths: 2,
  cleanUp: 5,
  relationshipUp: 20,
  gradeMonths: 3,
  gradeYear: 12,
  bigMonthPct: 125,
  rushStars: 2,
} as const;

export interface TicketTemplate {
  readonly id: string;
  readonly size: TicketSize;
  /** Offered to a player who is losing money. */
  readonly recovery: boolean;
  /** Text key; {n} is the target. */
  readonly title: string;
}

export const TICKET_TEMPLATES: readonly TicketTemplate[] = [
  { id: 'quickProfit', size: 'quick', recovery: true, title: 'ticket.quickProfit' },
  { id: 'quickCosts', size: 'quick', recovery: true, title: 'ticket.quickCosts' },
  { id: 'quickPlates', size: 'quick', recovery: false, title: 'ticket.quickPlates' },
  { id: 'mediumSteady', size: 'medium', recovery: true, title: 'ticket.mediumSteady' },
  { id: 'mediumShare', size: 'medium', recovery: false, title: 'ticket.mediumShare' },
  { id: 'mediumDish', size: 'medium', recovery: false, title: 'ticket.mediumDish' },
  { id: 'mediumPlates', size: 'medium', recovery: false, title: 'ticket.mediumPlates' },
  { id: 'longBank', size: 'long', recovery: true, title: 'ticket.longBank' },
  { id: 'longCash', size: 'long', recovery: false, title: 'ticket.longCash' },
  { id: 'longReputation', size: 'long', recovery: false, title: 'ticket.longReputation' },
  { id: 'quickClean', size: 'quick', recovery: false, title: 'ticket.quickClean' },
  { id: 'quickStars', size: 'quick', recovery: false, title: 'ticket.quickStars' },
  { id: 'quickStory', size: 'quick', recovery: false, title: 'ticket.quickStory' },
  { id: 'mediumRelationship', size: 'medium', recovery: false, title: 'ticket.mediumRelationship' },
  { id: 'mediumGradeA', size: 'medium', recovery: false, title: 'ticket.mediumGradeA' },
  { id: 'mediumPerfect', size: 'medium', recovery: false, title: 'ticket.mediumPerfect' },
  { id: 'mediumTrick', size: 'medium', recovery: false, title: 'ticket.mediumTrick' },
  { id: 'longPlates', size: 'long', recovery: false, title: 'ticket.longPlates' },
  { id: 'longGift', size: 'long', recovery: false, title: 'ticket.longGift' },
  { id: 'longGradeYear', size: 'long', recovery: false, title: 'ticket.longGradeYear' },
];

export interface HelperCard {
  readonly id: string;
  readonly name: string;
  readonly blurb: string;
}

export const HELPER_CARDS: readonly HelperCard[] = [
  { id: 'kopiBreak', name: 'card.kopiBreak.name', blurb: 'card.kopiBreak.blurb' },
  { id: 'auntieStepsIn', name: 'card.auntieStepsIn.name', blurb: 'card.auntieStepsIn.blurb' },
];

export const TICKET_TEXT_KEYS: readonly string[] = [
  ...TICKET_TEMPLATES.map((t) => t.title),
  ...HELPER_CARDS.flatMap((c) => [c.name, c.blurb]),
  'reward.ticketQuick',
  'reward.ticketMedium',
  'reward.ticketLong',
  'coming.rush',
  'coming.lease',
  'coming.ticket',
  'coming.event',
  'coming.fallback',
];
