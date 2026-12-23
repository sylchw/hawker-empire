import { describe, expect, it } from 'vitest';
import { applyAction, type Action } from './actions';
import { playMonth } from './autoplay';
import { canSwap, comingUp, isLosing, isRecovery, ticketCondHolds, ticketLabel, ticketProgress, type Ticket } from './tickets';
import { Stream } from './rng';
import { seedStream } from './rng';
import { newGame, type GameState } from './state';

const RUNS = 200;
const MONTHS = 24;

type Pick = (s: GameState, rng: Stream) => Action[];
const random: Pick = (s, rng) => {
  if (!rng.chance(30)) return [];
  const next = Math.max(1, s.priceCents + Math.trunc((s.priceCents * rng.between(-10, 10)) / 100));
  return [{ type: 'setPrice', priceCents: next }];
};
const loser: Pick = (s) => (s.priceCents === 1 ? [] : [{ type: 'setPrice', priceCents: 1 }]);

interface Seen {
  readonly state: GameState;
  readonly drawn: readonly Ticket[];
}

function run(seed: string, pick: Pick): Seen[] {
  const rng = new Stream(seedStream(seed, 'tricks'));
  let s = newGame('2015', seed);
  const out: Seen[] = [{ state: s, drawn: s.tickets.live }];
  const known = new Set(s.tickets.live.map((t) => t.id));
  for (let i = 0; i < MONTHS && !s.finished; i++) {
    s = playMonth(s, (_st, _e, ids) => ids[rng.below(ids.length)]!, pick(s, rng)).state;
    const drawn = s.tickets.live.filter((t) => !known.has(t.id));
    drawn.forEach((t) => known.add(t.id));
    out.push({ state: s, drawn });
  }
  return out;
}

const cache = new Map<string, Seen[][]>();
function runs(name: string, pick: Pick): Seen[][] {
  if (!cache.has(name)) cache.set(name, Array.from({ length: RUNS }, (_, i) => run(`${name}-${i}`, pick)));
  return cache.get(name)!;
}

describe('order tickets', () => {
  it('starts every run with three tickets, one of each size', () => {
    const t = newGame('2015', 'a').tickets.live;
    expect(t.map((x) => x.size)).toEqual(['quick', 'medium', 'long']);
    expect(new Set(t.map((x) => x.template)).size).toBe(3);
  });

  for (const [name, pick] of [['random', random], ['loser', loser]] as const) {
    describe(`${name} bot over ${RUNS} runs`, () => {
      it('draws every ticket while its conditions hold', () => {
        let drawn = 0;
        for (const r of runs(name, pick)) {
          for (const seen of r) {
            for (const t of seen.drawn) {
              drawn += 1;
              expect(t.startMonth).toBe(seen.state.month);
              expect(ticketCondHolds(t.template, seen.state), `${t.template} at month ${seen.state.month}`).toBe(true);
            }
          }
        }
        expect(drawn).toBeGreaterThan(RUNS * 3);
      });

      it('always has three live tickets, one of each size', () => {
        for (const r of runs(name, pick)) for (const { state } of r) expect(state.tickets.live.map((t) => t.size)).toEqual(['quick', 'medium', 'long']);
      });

      it('shows two or three Coming up entries every month', () => {
        for (const r of runs(name, pick)) {
          for (const { state } of r) {
            const c = comingUp(state);
            expect(c.length).toBeGreaterThanOrEqual(2);
            expect(c.length).toBeLessThanOrEqual(3);
            for (const x of c) expect(x.months).toBeGreaterThanOrEqual(x.kind === 'ticket' ? 0 : 1);
          }
        }
      });

      it('never finishes two tickets in one month', () => {
        let months = 0;
        let doubles = 0;
        for (const r of runs(name, pick)) {
          for (let i = 1; i < r.length; i++) {
            const finished = r[i]!.state.tickets.finished - r[i - 1]!.state.tickets.finished;
            months += 1;
            if (finished > 1) doubles += 1;
          }
        }
        expect(months).toBeGreaterThan(0);
        expect(doubles).toBe(0);
      });
    });
  }

  it('gives a losing player a recovery ticket every month', () => {
    let losingMonths = 0;
    for (const r of [...runs('loser', loser), ...runs('random', random)]) {
      for (const { state } of r) {
        if (!isLosing(state)) continue;
        losingMonths += 1;
        const recovery = state.tickets.live.filter(isRecovery);
        expect(recovery.length, `month ${state.month}`).toBeGreaterThan(0);
        expect(state.tickets.live.map(ticketLabel).join('|')).not.toMatch(/second|stall/i);
      }
    }
    expect(losingMonths).toBeGreaterThan(RUNS);
  });

  it('gets the money-losing bot real recovery goals by name', () => {
    const s = runs('loser', loser)[0]![2]!.state;
    expect(s.tickets.live.map(ticketLabel).join('|')).toMatch(/Get back above zero|Cut costs|profit/);
  });

  it('stamps a finished ticket once, pays it, and slides in a replacement', () => {
    let found = 0;
    for (const r of runs('random', random)) {
      for (let i = 1; i < r.length; i++) {
        const before = r[i - 1]!.state;
        const after = r[i]!.state;
        if (after.tickets.finished > before.tickets.finished) {
          found += 1;
          expect(after.tickets.finished - before.tickets.finished).toBe(1);
          expect(after.tickets.live).toHaveLength(3);
        }
      }
    }
    expect(found).toBeGreaterThan(0);
  });

  it('swaps one ticket free each year and keeps the size', () => {
    const s = newGame('2015', 'swap');
    const old = s.tickets.live[1]!;
    const a = applyAction(s, { type: 'swapTicket', id: old.id });
    expect(a.ok).toBe(true);
    if (!a.ok) return;
    const now = a.state.tickets.live[1]!;
    expect(now.size).toBe(old.size);
    expect(now.template).not.toBe(old.template);
    expect(canSwap(s, old.id)).toBe(true);
    expect(canSwap(a.state, old.id)).toBe(false);
    expect(ticketCondHolds(now.template, a.state)).toBe(true);
    expect(applyAction(a.state, { type: 'swapTicket', id: a.state.tickets.live[2]!.id })).toEqual({ ok: false, error: 'swap-used' });
  });

  it('plays a helper card once and spends it on the next Lunch Rush', () => {
    const s = { ...newGame('2015', 'card'), tickets: { ...newGame('2015', 'card').tickets, cards: ['kopiBreak', 'auntieStepsIn'] } };
    const a = applyAction(s, { type: 'playCard', card: 'kopiBreak' });
    expect(a.ok && a.state.tickets.armed).toBe('kopiBreak');
    expect(a.ok && a.state.tickets.cards).toEqual(['auntieStepsIn']);
    if (!a.ok) return;
    expect(applyAction(a.state, { type: 'playCard', card: 'auntieStepsIn' }).ok).toBe(false);
    expect(applyAction(s, { type: 'playCard', card: 'nope' }).ok).toBe(false);
    const withOffer = { ...a.state, rush: { ...a.state.rush, offer: { month: a.state.month } } };
    const r = applyAction(withOffer, { type: 'rush', mode: 'delegate', taps: [] });
    expect(r.ok && r.state.tickets.armed).toBeNull();
  });
});

describe('ticket progress and Coming up', () => {
  it('shows plate progress and stops counting down an overdue ticket', () => {
    let s = newGame('2015', 'progress');
    s = applyAction(s, { type: 'openRun', dish: 'chickenRice' }).ok ? (applyAction(s, { type: 'openRun', dish: 'chickenRice' }) as { state: GameState }).state : s;
    const quick = s.tickets.live.find((t) => t.size === 'quick')!;
    expect(quick.target).toBe(1600);
    s = playMonth(s).state;
    const t = s.tickets.live.find((x) => x.id === quick.id);
    if (t) {
      const p = ticketProgress(s, t)!;
      expect(p.have).toBe(s.lastReport!.plates);
      expect(p.need).toBe(1600);
    }
    const late = { ...s, month: s.month + 40 };
    for (const item of comingUp(late).filter((i) => i.kind === 'ticket')) expect(item.months).toBe(0);
  });
});
