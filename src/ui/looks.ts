import { DISHES } from '../content/dishes';
import { EVENTS } from '../content/events';
import { LEGACY_TEXT } from '../content/legacy';
import { LOOKS, type Look, type LookNeed } from '../content/looks';
import { PALETTE } from '../art/palette';
import { REGULARS } from '../content/regulars';
import type { Scrapbook } from '../platform';
import { MEDALS } from './scrapbookRecord';

export const haveFor = (book: Scrapbook, kind: LookNeed): number =>
  kind === 'pages' ? book.pages.length : kind === 'pairings' ? book.pairingsFound.length : kind === 'regulars' ? book.regulars.length : kind === 'medals' ? book.medals.length : kind === 'endings' ? book.endings.length : book.runsFinished;

export const isUnlocked = (book: Scrapbook, look: Look): boolean => haveFor(book, look.needs.kind) >= look.needs.count;

export const unlockedLooks = (book: Scrapbook): Look[] => LOOKS.filter((l) => isUnlocked(book, l));

/** How full the scrapbook is, 0 to 100. */
export function scrapbookFillPct(book: Scrapbook): number {
  const total =
    DISHES.reduce((n, d) => n + d.pairings.length, 0) +
    EVENTS.filter((e) => e.historyNote).length +
    REGULARS.length +
    DISHES.length * MEDALS.length +
    Object.keys(LEGACY_TEXT.titles).length;
  const filled = book.pairingsFound.length + book.pages.length + book.regulars.length + book.medals.length + book.endings.length;
  return Math.min(100, Math.round((filled * 100) / total));
}

/** Colours for the looks in use, for the scene; only unlocked looks count. */
export function lookColours(book: Scrapbook): { sign?: string; apron?: string; cat?: string } {
  const out: { sign?: string; apron?: string; cat?: string } = {};
  for (const [slot, id] of Object.entries(book.looks)) {
    const look = LOOKS.find((l) => l.id === id && l.slot === slot);
    if (look && isUnlocked(book, look)) out[look.slot] = PALETTE[look.colour]!;
  }
  return out;
}
