/** Looks unlocked by filling the scrapbook. Cosmetic only: no look changes any simulation number. */
export type LookSlot = 'sign' | 'apron' | 'cat';
export type LookNeed = 'pages' | 'pairings' | 'regulars' | 'medals' | 'endings' | 'runs';

export interface Look {
  readonly id: string;
  readonly slot: LookSlot;
  readonly name: string;
  /** Palette letter for the look's colour. */
  readonly colour: string;
  readonly needs: { readonly kind: LookNeed; readonly count: number };
}

export const LOOKS: readonly Look[] = [
  { id: 'signTeal', slot: 'sign', name: 'Teal shop sign', colour: 'p', needs: { kind: 'pages', count: 5 } },
  { id: 'signGold', slot: 'sign', name: 'Gold shop sign', colour: 'x', needs: { kind: 'pairings', count: 10 } },
  { id: 'apronRed', slot: 'apron', name: 'Red apron', colour: 'k', needs: { kind: 'regulars', count: 2 } },
  { id: 'apronBlue', slot: 'apron', name: 'Blue apron', colour: 's', needs: { kind: 'medals', count: 2 } },
  { id: 'catGinger', slot: 'cat', name: 'Ginger stall cat', colour: 'l', needs: { kind: 'endings', count: 1 } },
  { id: 'catBlack', slot: 'cat', name: 'Black stall cat', colour: 'a', needs: { kind: 'runs', count: 3 } },
];

export const LOOK_TEXT = {
  fill: 'Scrapbook {pct}% full',
  looks: 'Looks',
  unlocked: '{n} looks unlocked',
  locked: {
    pages: 'Live through {n} history pages',
    pairings: 'Find {n} perfect pairings',
    regulars: 'Receive gifts from {n} regulars',
    medals: 'Win {n} dish medals',
    endings: 'Reach {n} ending',
    runs: 'Finish {n} runs',
  } satisfies Record<LookNeed, string>,
  wear: 'Use',
  off: 'Stop using',
} as const;
