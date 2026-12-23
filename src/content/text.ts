export const GAME_TITLE = 'Hawker Empire';

export const TABS = [
  { id: 'stall', label: 'Stall' },
  { id: 'menu', label: 'Menu' },
  { id: 'people', label: 'People' },
  { id: 'supplies', label: 'Supplies' },
  { id: 'empire', label: 'Empire' },
] as const;

export type TabId = (typeof TABS)[number]['id'];

export const UI_TEXT = {
  tabsLabel: 'Screens',
  statsLabel: 'Business summary',
  stats: {
    date: 'Date',
    cash: 'Cash',
    reputation: 'Reputation',
  },
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  clockLabel: 'Game speed',
  speeds: {
    paused: { label: 'Pause', key: 'Space' },
    1: { label: '1×', key: '1' },
    2: { label: '2×', key: '2' },
    4: { label: '4×', key: '3' },
  },
  sceneLabel: 'Your stall',
  tickerLabel: 'News',
  placeholderTicker: 'Quiet morning at the centre. The first customers are arriving.',
  panelPlaceholder: 'Coming soon.',
  panelTitles: {
    stall: 'Stall',
    menu: 'Menu',
    people: 'People',
    supplies: 'Supplies',
    empire: 'Empire',
  },
  openDemoSheet: 'Open demo decision',
  eventOutcome: {
    continue: 'Carry on',
    historyHeading: 'What really happened',
  },
  newGame: 'Start a new game',
  bidding: {
    title: 'Bid for a stall',
    intro: 'Bids are sealed. The highest bid wins, and that bid is your rent for three years.',
    footfall: 'Customers a month',
    assessed: 'Assessed rent',
    lastWin: 'Last winning bid',
    yourBid: 'Your monthly bid',
    less: 'Bid $50 less',
    more: 'Bid $50 more',
    term: 'You pay this every month for 3 years.',
    breakEven: 'To cover rent and living costs you need about {plates} plates a day.',
    risk: { fair: 'A careful bid.', high: 'Above the assessed rent. You will feel it every month.', wild: 'A very high bid. This could sink the business.' },
    setup: 'Setting up a new stall costs {cost}.',
    place: 'Place sealed bid',
    opening: 'Opening envelopes',
    yourEnvelope: 'Your bid',
    rivalEnvelope: 'Bidder {n}',
    won: 'You won the stall by {gap}.',
    lost: 'You lost the bid by {gap}.',
    tryAnother: 'Bid somewhere else',
    tried: 'Already bid this month',
    close: 'Not now',
    skip: 'Show all',
    openStall: 'Open my stall',
    findStall: 'Find a stall',
    noStall: 'You do not have a stall yet.',
  },
  demoSheet: {
    title: 'A supplier wants more money',
    body: 'Your chicken supplier is raising prices. The clock is paused until you choose.',
    choices: ['Accept the new price', 'Look for another supplier'],
  },
  demoSheetTwo: {
    title: 'The landlord knocks',
    body: 'The centre wants to talk about next year. The clock stays paused until you choose.',
    choices: ['Hear them out', 'Ask for a week'],
  },
} as const;
