import type { LookNeed } from './looks';

/** Starting twists, docs/game_design.md section 17. A twisted run is never a leaderboard run. */
export interface Twist {
  readonly id: string;
  readonly name: string;
  readonly text: string;
  readonly needs: { readonly kind: LookNeed; readonly count: number };
}

export const TWISTS: readonly Twist[] = [
  { id: 'halalFromDayOne', name: 'Halal from day one', text: 'Your stall is halal-certified from the first day. Needs a dish that can be halal.', needs: { kind: 'pages', count: 3 } },
  { id: 'grandmothersRule', name: "Grandmother's rule", text: 'Prices never rise above where you started.', needs: { kind: 'runs', count: 1 } },
  { id: 'leanStart', name: 'Lean start', text: 'You start with half the savings.', needs: { kind: 'endings', count: 1 } },
  { id: 'familySavings', name: 'Family savings', text: 'You start with half as much again in savings.', needs: { kind: 'pages', count: 8 } },
  { id: 'familyRecipe', name: 'Family recipe', text: 'You start knowing the secret chilli.', needs: { kind: 'pairings', count: 5 } },
  { id: 'nightMarket', name: 'Night market roots', text: 'You start knowing how to work late as a night owl.', needs: { kind: 'medals', count: 1 } },
  { id: 'helpingHand', name: 'A helping hand', text: 'A trained helper joins you on the first day.', needs: { kind: 'regulars', count: 1 } },
  { id: 'knownName', name: 'A known name', text: "People already know your family's cooking: reputation starts at 60.", needs: { kind: 'runs', count: 3 } },
];

export const TWIST_TEXT = {
  heading: 'Starting twist',
  none: 'Standard start',
  noneText: 'The usual start. Only standard runs go on leaderboards.',
  locked: 'Locked: {need}',
  notRanked: 'Twisted run · not for leaderboards',
  needs: {
    pages: 'fill {n} scrapbook pages',
    pairings: 'find {n} perfect pairings',
    regulars: 'meet {n} regulars',
    medals: 'win {n} dish medals',
    endings: 'reach {n} endings',
    runs: 'finish {n} runs',
  } as Record<LookNeed, string>,
} as const;
