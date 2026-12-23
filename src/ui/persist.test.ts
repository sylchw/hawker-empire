import { describe, expect, it } from 'vitest';
import { loadScrapbook, memoryStore, SCRAPBOOK_KEY } from '../platform';
import { recordPairings } from './persist';

describe('recording pairings', () => {
  it('adds new pairings to the scrapbook once', () => {
    const store = memoryStore();
    recordPairings(store, ['chickenRice:barley']);
    recordPairings(store, ['chickenRice:barley', 'charKwayTeow:otah']);
    const book = loadScrapbook(store);
    expect(book.ok && book.book.pairingsFound).toEqual(['charKwayTeow:otah', 'chickenRice:barley']);
  });

  it('never overwrites a scrapbook it cannot read', () => {
    const store = memoryStore();
    store.set(SCRAPBOOK_KEY, '{broken');
    recordPairings(store, ['chickenRice:barley']);
    expect(store.data.get(SCRAPBOOK_KEY)).toBe('{broken');
  });
});
