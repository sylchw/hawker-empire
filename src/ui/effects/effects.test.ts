import { describe, expect, it } from 'vitest';
import { memoryStore } from '../../platform';
import { playMonth, stateHash } from '../../sim';
import { dispatch, endMonth, newModel, takeRewards } from '../game';
import { audioAllowed, coinFreq, TUNE_BIG } from './audio';
import { rewardItems, tallyItem, tickGapMs } from './feed';
import { addParticles, burst, confettiDrop, MAX_PARTICLES, shakeOffset, stepParticles, visualRng } from './particles';
import { DURATION_MS, FlashLimiter, FxQueue, MAX_WAITING, type FxItem } from './queue';
import { DEFAULT_FX_SETTINGS, FX_SETTINGS_KEY, loadFxSettings, saveFxSettings } from './settings';

const item = (kind: FxItem['kind'], reason?: string): FxItem => (reason ? { kind, reason } : { kind });
const drain = (q: FxQueue): FxItem[] => {
  const order: FxItem[] = [];
  for (let t = 0; t < 100; t++) {
    const { started } = q.update(t * 10_000);
    if (started) order.push(started.item);
  }
  return order;
};

describe('effects queue', () => {
  it('plays the month result first, then big before medium before small, keeping arrival order within a size', () => {
    const q = new FxQueue();
    q.push(item('small', 'a'));
    q.push(item('medium', 'b'));
    q.push(item('small', 'c'));
    q.push(item('big', 'd'));
    q.push(item('tally'));
    expect(drain(q).map((i) => i.reason ?? i.kind)).toEqual(['tally', 'd', 'b', 'a', 'c']);
  });

  it('plays one effect at a time and ends each at its duration', () => {
    const q = new FxQueue();
    q.push(item('medium', 'x'));
    q.push(item('small', 'y'));
    expect(q.update(0).started?.item.reason).toBe('x');
    expect(q.update(DURATION_MS.medium - 1).started).toBeNull();
    const step = q.update(DURATION_MS.medium);
    expect(step.ended?.item.reason).toBe('x');
    expect(step.started?.item.reason).toBe('y');
  });

  it('drops ticks while anything bigger plays or waits, and caps waiting ticks', () => {
    const q = new FxQueue();
    expect(q.push(item('tick'))).toBe(true);
    expect(q.push(item('tick'))).toBe(true);
    expect(q.push(item('tick'))).toBe(false);
    q.push(item('small', 's'));
    expect(q.waiting.map((w) => w.kind)).toEqual(['small']);
    expect(q.push(item('tick'))).toBe(false);
    q.update(0);
    expect(q.push(item('tick'))).toBe(false);
  });

  it('cuts a playing tick short when something bigger arrives', () => {
    const q = new FxQueue();
    q.push(item('tick'));
    q.update(0);
    q.push(item('small', 's'));
    const step = q.update(10);
    expect(step.ended?.item.kind).toBe('tick');
    expect(step.started?.item.kind).toBe('small');
  });

  it('keeps the larger of two rewards with the same reason', () => {
    const q = new FxQueue();
    q.push(item('small', 'r'));
    q.push(item('medium', 'r'));
    q.push(item('small', 'r'));
    expect(q.waiting.map((w) => w.kind)).toEqual(['medium']);
  });

  it('keeps one waiting month result, the latest, and remembers a best', () => {
    const q = new FxQueue();
    const t = (profitCents: number, best: boolean): FxItem => ({
      kind: 'banner',
      tally: { plates: 1, takingsCents: 1, costsCents: 1, profitCents, best, label: 'm' },
    });
    q.push(t(1, true));
    q.push(t(2, false));
    expect(q.waiting).toHaveLength(1);
    expect(q.waiting[0]?.tally).toMatchObject({ profitCents: 2, best: true });
  });

  it('limits the waiting line but never drops medium or big', () => {
    const q = new FxQueue();
    for (let i = 0; i < 20; i++) q.push(item('small', `s${i}`));
    expect(q.waiting).toHaveLength(MAX_WAITING);
    for (let i = 0; i < 10; i++) q.push(item('big', `b${i}`));
    expect(q.waiting.filter((w) => w.kind === 'big')).toHaveLength(10);
    expect(q.waiting.some((w) => w.kind === 'small')).toBe(false);
  });

  it('skip ends the active effect at once and the next one follows', () => {
    const q = new FxQueue();
    q.push(item('big', 'a'));
    q.push(item('small', 'b'));
    q.update(0);
    expect(q.skip()?.item.reason).toBe('a');
    expect(q.update(5).started?.item.reason).toBe('b');
  });
});

describe('safety limits', () => {
  it('allows at most three flashes in any second', () => {
    const l = new FlashLimiter(3);
    const allowed = Array.from({ length: 40 }, (_, i) => i * 50).filter((t) => l.allow(t));
    for (const t of allowed) expect(allowed.filter((u) => u >= t && u < t + 1000).length).toBeLessThanOrEqual(3);
    expect(l.peak).toBe(3);
  });

  it('never holds more than 60 particles', () => {
    const rng = visualRng(1);
    let ps = addParticles([], []);
    for (let i = 0; i < 300; i++) {
      ps = addParticles(ps, [confettiDrop(rng, 0, 300, 0), ...burst(rng, 10, 10, 12)]);
      ps = stepParticles(ps, 16);
      expect(ps.length).toBeLessThanOrEqual(MAX_PARTICLES);
    }
  });

  it('shakes at most 3 px, and not at all with reduced motion', () => {
    for (let t = 0; t <= 1; t += 0.01) {
      const s = shakeOffset(t, false);
      expect(Math.abs(s.x)).toBeLessThanOrEqual(3);
      expect(Math.abs(s.y)).toBeLessThanOrEqual(3);
      expect(shakeOffset(t, true)).toEqual({ x: 0, y: 0 });
    }
  });

  it('keeps tick coins to one a second or slower, and none when paused or at 4x', () => {
    expect(tickGapMs(500, 1)).toBe(1000);
    expect(tickGapMs(4, 1)).toBe(2000);
    expect(tickGapMs(500, 'paused')).toBeNull();
    expect(tickGapMs(500, 4)).toBeNull();
    expect(tickGapMs(0, 1)).toBeNull();
  });

  it('keeps effect durations inside the art guide', () => {
    expect(DURATION_MS.tick).toBeLessThan(400);
    expect(DURATION_MS.small).toBe(600);
    expect(DURATION_MS.medium).toBeGreaterThanOrEqual(2000);
    expect(DURATION_MS.medium).toBeLessThanOrEqual(4000);
    expect(DURATION_MS.big).toBeGreaterThanOrEqual(4000);
    expect(DURATION_MS.big).toBeLessThanOrEqual(6000);
    expect(DURATION_MS.tally).toBe(2000);
  });
});

describe('feed and sound tables', () => {
  it('builds the tally from the ledger and a banner at 2x and 4x', () => {
    const m = endMonth(newModel());
    const report = m.state.lastReport!;
    const best = [{ size: 'small', reason: 'reward.bestProfit' }] as const;
    const t = tallyItem(report, best, 1);
    expect(t.kind).toBe('tally');
    expect(t.tally).toMatchObject({ plates: report.ledger.plates, takingsCents: report.ledger.revenueCents, profitCents: report.ledger.profitCents, best: true });
    expect(t.tally!.costsCents).toBe(report.ledger.revenueCents - report.ledger.profitCents);
    expect(tallyItem(report, [], 2).kind).toBe('banner');
    expect(tallyItem(report, [], 4).tally?.best).toBe(false);
  });

  it('turns rewards into items without losing size, reason or amount', () => {
    expect(rewardItems([{ size: 'medium', reason: 'r', amountCents: 5 }, { size: 'small', reason: 's' }])).toEqual([
      { kind: 'medium', reason: 'r', amountCents: 5 },
      { kind: 'small', reason: 's' },
    ]);
  });

  it('climbs the coin note with each step', () => {
    for (let i = 1; i < 10; i++) expect(coinFreq(i)).toBeGreaterThan(coinFreq(i - 1));
    expect(coinFreq(99)).toBe(coinFreq(9));
    expect(TUNE_BIG.length).toBeGreaterThan(8);
  });
});

describe('audio guard', () => {
  it('stays silent under browser automation', () => {
    expect(audioAllowed({ webdriver: true })).toBe(false);
    expect(audioAllowed({ webdriver: false })).toBe(true);
    expect(audioAllowed({})).toBe(true);
    expect(audioAllowed(undefined)).toBe(true);
  });
});

describe('effects settings', () => {
  it('defaults on, saves under its own key and survives bad data', () => {
    const store = memoryStore();
    expect(loadFxSettings(store)).toEqual(DEFAULT_FX_SETTINGS);
    saveFxSettings(store, { effects: false, sound: true });
    expect([...store.data.keys()]).toEqual([FX_SETTINGS_KEY]);
    expect(loadFxSettings(store)).toEqual({ effects: false, sound: true });
    store.set(FX_SETTINGS_KEY, '{nope');
    expect(loadFxSettings(store)).toEqual(DEFAULT_FX_SETTINGS);
    store.set(FX_SETTINGS_KEY, '{"effects":"no"}');
    expect(loadFxSettings(store)).toEqual(DEFAULT_FX_SETTINGS);
  });
});

describe('effects change no result', () => {
  const run = (effects: boolean) => {
    let model = newModel('fx-seed');
    const q = new FxQueue();
    let shown = 0;
    for (let i = 0; i < 24 && !model.state.finished; i++) {
      for (const action of playMonth(model.state).actions) model = dispatch(model, action);
      const taken = takeRewards(model);
      model = taken.model;
      if (effects) {
        for (const it of rewardItems(taken.rewards)) q.push(it);
        if (model.state.lastReport) q.push(tallyItem(model.state.lastReport, taken.rewards, 1));
        if (q.update(i * 700).started) shown += 1;
        if (i % 3 === 0) q.skip();
      }
    }
    return { model, shown };
  };

  it('gives the same final state and actions with effects on and off', () => {
    const on = run(true);
    const off = run(false);
    expect(on.shown).toBeGreaterThan(0);
    expect(off.shown).toBe(0);
    expect(on.model.state.month).toBeGreaterThan(newModel('fx-seed').state.month + 12);
    expect(stateHash(on.model.state)).toBe(stateHash(off.model.state));
    expect(on.model.actions).toEqual(off.model.actions);
    expect(on.model.state).toEqual(off.model.state);
  });

  it('gives the same state whether or not the reward queue is drained', () => {
    let a = newModel('fx-seed-2');
    let b = newModel('fx-seed-2');
    for (let i = 0; i < 6; i++) {
      for (const action of playMonth(a.state).actions) {
        a = dispatch(a, action);
        b = takeRewards(dispatch(b, action)).model;
      }
    }
    expect(a.rewards.length).toBeGreaterThan(0);
    expect(b.rewards).toHaveLength(0);
    expect(stateHash(a.state)).toBe(stateHash(b.state));
  });
});
