import { describe, expect, it } from 'vitest';
import { REGULAR_RULES } from '../content/regulars';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { monthIndex } from './calendar';
import { waving } from './regulars';
import { newGame, type GameState } from './state';

const stall = (): GameState => {
  const s = newGame('2015', 'regulars');
  const month = monthIndex(2016, 1);
  return { ...s, month, cashCents: 100_000_000, stall: { ...s.stall!, dish: 'chickenRice', leaseEndMonth: month + 60 }, events: { ...s.events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER } };
};

describe('regulars', () => {
  it('a fixed game fills a heart meter through three story parts and receives the gift', () => {
    let s = stall();
    const tan = () => s.regulars.list.find((r) => r.id === 'mdmTan')!;
    for (let i = 0; i < 40 && !(tan()?.gifted ?? false); i++) {
      const w = waving(s);
      if (w) {
        const r = applyAction(s, { type: 'talkToRegular', id: w.id });
        if (!r.ok) throw new Error(r.error);
        s = r.state;
      }
      s = playMonth(s).state;
    }
    expect(tan().told).toBe(3);
    expect(tan().heart).toBe(100);
    expect(tan().gifted).toBe(true);
    expect(s.regulars.hints.length).toBe(1);
  });

  it('a waving regular waits up to three months, then is a little hurt', () => {
    let s = stall();
    for (let i = 0; i < 12 && !waving(s); i++) s = playMonth(s).state;
    const w = waving(s)!;
    expect(w).not.toBeNull();
    const heart = w.heart;
    for (let i = 0; i < REGULAR_RULES.waitMonths; i++) s = playMonth(s).state;
    const after = s.regulars.list.find((r) => r.id === w.id)!;
    expect(after.wavingSince).toBeNull();
    expect(after.told).toBe(0);
    expect(after.heart).toBeLessThan(heart);
  });

  it('new regulars arrive every two months, and none at the fair', () => {
    let s = stall();
    for (let i = 0; i < 6; i++) s = playMonth(s).state;
    expect(s.regulars.list).toHaveLength(3);
    const fair = newGame('2015', 'fair');
    const opened = applyAction(fair, { type: 'openRun', dish: 'laksa' });
    if (!opened.ok) throw new Error(opened.error);
    expect(playMonth(opened.state).state.regulars.list).toHaveLength(0);
  });

  it('only a waving regular can be talked to', () => {
    expect(applyAction(stall(), { type: 'talkToRegular', id: 'mdmTan' }).ok).toBe(false);
  });
});
