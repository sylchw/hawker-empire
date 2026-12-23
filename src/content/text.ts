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
  people: {
    heading: 'Who will work the second wok?',
    intro: 'You are cooking alone. A lone cook tires when the queue is long, and a tired cook sells fewer plates.',
    hire: 'Hire',
    dismiss: 'Let go',
    wage: 'Wage',
    perMonth: 'a month',
    teamHeading: 'Your team',
    you: 'You, cooking alone',
    tiredness: 'Tiredness',
    loyalty: 'Loyalty',
    capacity: 'Counter capacity',
    labels: { skill: 'Cooking', speed: 'Speed', stamina: 'Stamina', loyalty: 'Loyalty' },
    meter: (label: string, value: number, words: string) => `${label}: ${words} (${value} out of 100)`,
  },
  openDemoSheet: 'Open demo decision',
  eventOutcome: {
    continue: 'Carry on',
    historyHeading: 'What really happened',
  },
  newGame: 'Start a new game',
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
