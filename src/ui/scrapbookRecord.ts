import { EVENTS } from '../content/events';
import { addEntries, addPhoto, finishRun, loadScrapbook, saveScrapbook, type KeyValueStore, type Scrapbook } from '../platform';
import { legacyOf } from '../sim/legacy';
import { successionOf } from '../sim/succession';
import type { GameState } from '../sim/state';

/** Medal tiers for a launched dish, by its score in tenths. */
export const MEDALS = [
  { tier: 'gold', min: 90 },
  { tier: 'silver', min: 75 },
  { tier: 'bronze', min: 60 },
] as const;

const PAGES = new Set(EVENTS.filter((e) => e.historyNote).map((e) => e.id));

/** Adds what this run has found to the scrapbook. A run that ends also adds its ending and counts as finished. */
export function bookWith(book: Scrapbook, prev: GameState, next: GameState): Scrapbook {
  let b = addEntries(book, 'pairingsFound', next.recipe.pairingsFound);
  b = addEntries(b, 'pages', next.events.history.map((o) => o.eventId).filter((id) => PAGES.has(id)));
  b = addEntries(b, 'regulars', (next.regulars?.list ?? []).filter((r) => r.gifted).map((r) => r.id));
  const l = next.recipe.launched;
  if (l) {
    const m = MEDALS.find((x) => l.scoreTenths >= x.min);
    if (m) b = addEntries(b, 'medals', [`${l.dish}:${m.tier}`]);
  }
  for (const id of next.regulars?.photos ?? []) b = addPhoto(b, { id: `regular:${id}`, month: next.month, caption: id });
  const handed = successionOf(next);
  if (handed.successor) b = addPhoto(b, { id: `handover:${handed.successor}:${handed.since}`, month: handed.since, caption: handed.successor });
  const ended = (next.finished || next.closed) && !(prev.finished || prev.closed);
  if (ended) b = finishRun(addEntries(b, 'endings', [legacyOf(next).title]));
  return b;
}

export function recordRun(store: KeyValueStore, prev: GameState, next: GameState): void {
  const loaded = loadScrapbook(store);
  if (!loaded.ok) return;
  const book = bookWith(loaded.book, prev, next);
  if (book !== loaded.book) saveScrapbook(store, book);
}
