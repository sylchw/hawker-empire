import { describe, expect, it } from 'vitest';
import { demoGame } from './demo';
import { maxQueue, tableCount } from './layout';
import { sceneModel } from './sceneModel';
import { newGame, type GameState, type MonthReport } from '../sim/state';

function withReport(attracted: number, over: Partial<MonthReport> = {}): GameState {
  const base = demoGame('quiet');
  const report = base.lastReport;
  if (!report) throw new Error('no report');
  return { ...base, lastReport: { ...report, attracted, capacity: 4000, unserved: 0, walkedAway: 0, ...over } };
}

describe('sceneModel', () => {
  it('quiet: no queue, few tables, idle cook, no steam', () => {
    const m = sceneModel(demoGame('quiet'), 240);
    expect(m.queue).toBe(0);
    expect(m.tables).toBeLessThanOrEqual(2);
    expect(m.cook).toBe('idle');
    expect(m.steam).toBe(false);
    expect(m.walkAways).toBe(0);
  });

  it('busy: long queue, full tables, cook cooking fast', () => {
    const m = sceneModel(demoGame('busy'), 240);
    expect(m.queue).toBeGreaterThanOrEqual(Math.floor(maxQueue(240) / 2));
    expect(m.tables).toBe(tableCount(240));
    expect(m.cook).toBe('cooking');
    expect(m.cookPace).toBe(2);
    expect(m.steam).toBe(true);
  });

  it('over capacity: full queue, walk-aways, tired cook', () => {
    const m = sceneModel(demoGame('over'), 180);
    expect(m.queue).toBe(maxQueue(180));
    expect(m.walkAways).toBeGreaterThan(0);
    expect(m.cook).toBe('tired');
  });

  it('never gives a shorter queue or fewer tables for more attracted', () => {
    for (const width of [180, 240]) {
      let prev = sceneModel(withReport(0), width);
      for (let a = 0; a <= 8000; a += 100) {
        const m = sceneModel(withReport(a), width);
        expect(m.queue).toBeGreaterThanOrEqual(prev.queue);
        expect(m.seated).toBeGreaterThanOrEqual(prev.seated);
        expect(m.queue).toBeLessThanOrEqual(maxQueue(width));
        prev = m;
      }
    }
  });

  it('shows a modest default before the first report', () => {
    const m = sceneModel(newGame('2015', 'x'), 240);
    expect(m.queue).toBeGreaterThan(0);
    expect(m.queue).toBeLessThan(maxQueue(240));
    expect(m.cook).toBe('cooking');
  });

  it('is deterministic and does not touch the game state', () => {
    const g = demoGame('busy');
    const before = JSON.stringify(g);
    expect(sceneModel(g, 240)).toEqual(sceneModel(g, 240));
    expect(JSON.stringify(g)).toBe(before);
  });

  it('handles zero capacity', () => {
    const m = sceneModel(withReport(100, { capacity: 0 }), 180);
    expect(m.queue).toBe(0);
  });
});

it('carries the dish on sale and whether a helper is hired', async () => {
  const { demoFromSearch } = await import('./demo');
  const ckt = demoFromSearch('?scene=busy&dish=charKwayTeow&helper')!;
  const m = sceneModel(ckt, 180);
  expect(m.dish).toBe('charKwayTeow');
  expect(m.helper).toBe(true);
  expect(sceneModel(demoFromSearch('?scene=busy')!, 180).helper).toBe(false);
});

describe('the old-days look', () => {
  it('shows before 2015 and not from 2015 on, from the date alone', async () => {
    const { newGame } = await import('../sim/state');
    const { monthIndex } = await import('../sim/calendar');
    const g = newGame('1997', 'look');
    expect(sceneModel({ ...g, month: monthIndex(2014, 12) }, 360).oldDays).toBe(true);
    expect(sceneModel({ ...g, month: monthIndex(2015, 1) }, 360).oldDays).toBeUndefined();
    const before = JSON.stringify(g);
    sceneModel(g, 360);
    expect(JSON.stringify(g)).toBe(before);
  });
});
