import { describe, expect, it } from 'vitest';
import { DISHES } from '../content/dishes';
import { idealFor, newGame, pairingId, applyAction } from '../sim';
import { addPairing, emptyScrapbook, loadScrapbook, memoryStore, saveScrapbook } from './index';

describe('scrapbook', () => {
  it('a pairing found in one run is known in the next', () => {
    const store = memoryStore();
    const side = DISHES[0]!.pairings[0]!;
    const found = applyAction(newGame('2015', 'one'), { type: 'recipeStart', dish: 'chickenRice', twist: null, split: idealFor('chickenRice', 'estate', null), side });
    if (!found.ok) throw new Error(found.error);
    const run1 = found.state;
    let book = loadScrapbook(store);
    if (!book.ok) throw new Error(book.error);
    expect(book.book.pairingsFound).toEqual([]);
    for (const id of run1.recipe.pairingsFound) book = { ok: true, book: addPairing(book.book, id) };
    expect(saveScrapbook(store, book.book)).toEqual({ ok: true });

    const run2 = newGame('2015', 'two');
    expect(run2.recipe.pairingsFound).toEqual([]);
    const next = loadScrapbook(store);
    if (!next.ok) throw new Error(next.error);
    expect(next.book.pairingsFound).toContain(pairingId('chickenRice', side));
    expect(emptyScrapbook().pairingsFound).toEqual([]);
  });
});
