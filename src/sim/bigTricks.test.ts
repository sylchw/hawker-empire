import { describe, expect, it } from 'vitest';
import { TRICKS, TRICK_COMBOS } from '../content/tricks';
import { applyAction } from './actions';
import { branchMonth, stageOf, stepOverseas } from './branches';
import { monthIndex } from './calendar';
import { withBaselineAssistant } from './staff';
import { seedStream } from './rng';
import { newGame, type GameState } from './state';
import { stepTricks, trickSlots } from './tricks';

const ok = (s: GameState, a: Parameters<typeof applyAction>[1]): GameState => {
  const r = applyAction(s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
};

const BIG = ['trainingSchool', 'areaManager', 'bottledSauce', 'exportDesk'];

/** One state per stage, 2 to 7, in 2022. */
function byStage(): GameState[] {
  const s0 = withBaselineAssistant(newGame('2015', 'big-tricks'));
  const month = monthIndex(2022, 1);
  let s: GameState = { ...s0, month, priceCents: 430, reputation: 85, cashCents: 80_000_000, stall: { ...s0.stall!, leaseEndMonth: month + 60 }, crew: { ...s0.crew, assistant: { ...s0.crew.assistant!, trained: 1, loyalty: 80 } }, profitStreak: 5 };
  const out = [s];
  s = ok(s, { type: 'openSecondStall', centre: 'cbdFoodCentre', dish: s.stall!.dish });
  out.push(s);
  s = ok(ok(s, { type: 'openUnit', centre: 'estateCoffeeShop', dish: s.stall!.dish }), { type: 'openUnit', centre: 'mallFoodCourt', dish: s.stall!.dish });
  out.push(s);
  s = ok(s, { type: 'openKitchen' });
  out.push(s);
  s = ok(s, { type: 'openOutlet', centre: 'cityMall', franchise: false });
  out.push(s);
  s = ok(s, { type: 'openOverseas', city: 'johorBahru' });
  out.push(s);
  return out;
}

const own = (s: GameState, id: string): GameState => ({ ...s, tricks: { ...s.tricks, owned: [{ id, level: 1 }] } });

describe('tricks for a bigger business', () => {
  it('slots follow the stage: three, then one more a stage, up to seven', () => {
    const states = byStage();
    expect(states.map(stageOf)).toEqual([2, 3, 4, 5, 6, 7]);
    expect(states.map(trickSlots)).toEqual([3, 4, 5, 6, 7, 7]);
    expect(trickSlots(newGame('2015', 'fair'))).toBe(3);
  });

  it('each new trick names a combination and is offered only from its stage', () => {
    const states = byStage();
    for (const id of BIG) {
      const def = TRICKS.find((t) => t.id === id)!;
      expect(TRICK_COMBOS[id]).toBeDefined();
      expect(TRICKS.some((t) => t.id === TRICK_COMBOS[id])).toBe(true);
      for (const s of states) {
        let seen = false;
        for (let i = 0; i < 40 && !seen; i++) {
          const step = stepTricks({ ...s, knowHow: 10_000, rng: { ...s.rng, tricks: seedStream(`t${i}`, 'tricks') }, tricks: { ...s.tricks, offer: null } }, 0);
          seen = step.tricks.offer!.includes(id);
        }
        expect(seen).toBe(stageOf(s) >= def.minStage!);
      }
    }
  });

  it('each new trick helps the other sites', () => {
    const s = byStage()[5]!;
    const unit = s.branches.find((b) => b.centre === 'estateCoffeeShop')!;
    const base = branchMonth(s, unit);
    for (const id of ['trainingSchool', 'areaManager', 'bottledSauce']) expect(branchMonth(own(s, id), unit).profitCents).toBeGreaterThan(base.profitCents);
    const jb = (x: GameState) => stepOverseas(x).find((b) => b.city === 'johorBahru')!.localReputation!;
    expect(jb(own(s, 'exportDesk'))).toBe(jb(s) + 1);
  });
});
