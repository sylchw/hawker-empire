import { describe, expect, it } from 'vitest';
import { emptyScrapbook, parseScrapbook } from '../platform';
import { monthIndex } from '../sim/calendar';
import { newGame, type GameState } from '../sim/state';
import { isUnlocked, lookColours, scrapbookFillPct } from './looks';
import { LOOKS } from '../content/looks';
import { bookWith } from './scrapbookRecord';

const lived = (): GameState => {
  const s = newGame('2015', 'book');
  return {
    ...s,
    month: monthIndex(2017, 1),
    events: { ...s.events, history: [{ eventId: 'haze2015', choiceId: 'masks', month: monthIndex(2015, 9), result: '' }, { eventId: 'waitArgument', choiceId: 'joke', month: 0, result: '' }] },
    recipe: { ...s.recipe, pairingsFound: ['chickenRice:barley'], launched: { dish: 'chickenRice', scoreTenths: 80 } as never },
  };
};

describe('scrapbook across runs', () => {
  it('a lost run keeps its pages, and adds its ending once', () => {
    const prev = lived();
    const closed = { ...prev, closed: true, finished: true };
    const b = bookWith(emptyScrapbook(), prev, closed);
    expect(b.pages).toEqual(['haze2015']);
    expect(b.pairingsFound).toEqual(['chickenRice:barley']);
    expect(b.medals).toEqual(['chickenRice:silver']);
    expect(b.endings).toEqual(['closedWithDignity']);
    expect(b.runsFinished).toBe(1);
    expect(bookWith(b, closed, closed).runsFinished).toBe(1);
  });

  it('a version 1 scrapbook loads with empty new pages', () => {
    const v1 = { version: 1, pairingsFound: ['a:b'], medals: [], photos: [], runsFinished: 2 };
    expect(parseScrapbook(v1)).toMatchObject({ version: 2, pairingsFound: ['a:b'], pages: [], regulars: [], endings: [], looks: {}, runsFinished: 2 });
  });

  it('fills up, and unlocks looks; a chosen look only counts once unlocked', () => {
    const empty = emptyScrapbook();
    expect(scrapbookFillPct(empty)).toBe(0);
    const ended = { ...empty, endings: ['steadyHand'], looks: { cat: 'catGinger', sign: 'signGold' } };
    expect(isUnlocked(ended, LOOKS.find((l) => l.id === 'catGinger')!)).toBe(true);
    expect(Object.keys(lookColours(ended))).toEqual(['cat']);
    expect(scrapbookFillPct(ended)).toBeGreaterThan(0);
  });
});
