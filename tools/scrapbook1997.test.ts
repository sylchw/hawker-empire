import { expect, it } from 'vitest';
import { emptyScrapbook } from '../src/platform';
import { legacyOf } from '../src/sim/legacy';
import type { GameState } from '../src/sim/state';
import { successionOf } from '../src/sim/succession';
import { bookWith } from '../src/ui/scrapbookRecord';
import { M1_BOTS, playM1 } from './m1Bots';

it('a finished 1997 run adds its history pages, its handover and its ending to the scrapbook', () => {
  const bot = M1_BOTS.find((b) => b.name === 'balanced')!;
  let prev: GameState | null = null;
  let last: GameState | null = null;
  for (let i = 0; i < 10 && !(last as GameState | null)?.finished; i++) {
    playM1(bot, `book97-${i}`, Number.POSITIVE_INFINITY, (s) => {
      prev = last;
      last = s;
    }, '1997');
    if ((last as GameState | null)?.closed) last = null;
  }
  const end = last as GameState | null;
  expect(end?.finished).toBe(true);
  const book = bookWith(emptyScrapbook(), prev!, end!);
  for (const page of ['haze1997', 'grades1998', 'sars2003', 'gst2007', 'haze2013', 'covid2020']) expect(book.pages).toContain(page);
  expect(successionOf(end!).handovers).toBe(1);
  expect(book.photos.some((p) => p.id.startsWith('handover:'))).toBe(true);
  expect(book.endings).toEqual([legacyOf(end!).title]);
  expect(book.runsFinished).toBe(1);
}, 60_000);
