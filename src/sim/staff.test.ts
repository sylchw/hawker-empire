import { describe, expect, it } from 'vitest';
import { HIRING } from '../content/hiring';
import { applyAction } from './actions';
import { playMonth } from './autoplay';
import { monthIndex } from './calendar';
import { Stream } from './rng';
import { applicantsIn, assistantBonusPct, candidateById, crewCapacityPct, crewQualityPct, hire, monthlyWageCents, stepCrew, withBaselineAssistant, type Crew } from './staff';
import { newGame, type GameState } from './state';

const start = (seed = 'staff') => newGame('2015', seed);
const hired = (s: GameState, id: string): GameState => {
  const r = hire(s, id);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};

describe('first hire', () => {
  it('offers two different candidates drawn from the staff stream, the same way every time', () => {
    const a = start('offer-1');
    expect(a.crew.offer).toHaveLength(2);
    expect(new Set(a.crew.offer).size).toBe(2);
    expect(start('offer-1').crew.offer).toEqual(a.crew.offer);
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) start(`offer-${i}`).crew.offer.forEach((id) => seen.add(id));
    expect(seen.size).toBe(4);
  });

  it('hires and dismisses as ordinary actions, with wages at the price level', () => {
    const s = start();
    const id = s.crew.offer[0]!;
    const r = applyAction(s, { type: 'hire', candidateId: id });
    if (!r.ok) throw new Error(r.error);
    expect(r.rewards).toEqual([{ size: 'small', reason: 'reward.hired' }]);
    expect(r.state.staffWagesCents).toBe(monthlyWageCents(id, 2015));
    expect(r.state.staffWagesCents).toBe(Math.round((candidateById(id).wageCents * 72) / 100));
    expect(r.state.crew.offer).toEqual([]);
    expect(applyAction(r.state, { type: 'hire', candidateId: id })).toEqual({ ok: false, error: 'already-staffed' });
    const d = applyAction(r.state, { type: 'dismiss' });
    if (!d.ok) throw new Error(d.error);
    expect(d.state.staffWagesCents).toBe(0);
    expect(d.state.crew.assistant).toBeNull();
    expect(d.state.crew.offer).toHaveLength(2);
    expect(d.state.crew.offer).not.toContain(id);
    expect(applyAction(d.state, { type: 'dismiss' })).toEqual({ ok: false, error: 'no-assistant' });
  });

  it('refuses a candidate who is not on offer', () => {
    const s = start();
    const other = ['auntieMei', 'ahBoon', 'uncleRaj', 'siti'].find((id) => !s.crew.offer.includes(id))!;
    expect(applyAction(s, { type: 'hire', candidateId: other })).toEqual({ ok: false, error: 'not-offered' });
  });

  it('pays wages out of the month end and follows the price level', () => {
    const s = hired(start(), start().crew.offer[0]!);
    const r = playMonth(s);
    expect(r.state.lastReport!.ledger.staffCents).toBe(s.staffWagesCents);
    let t = r.state;
    while (t.month < monthIndex(2016, 1)) t = playMonth(t).state;
    expect(t.staffWagesCents).toBe(monthlyWageCents(t.crew.assistant!.id, 2016));
    expect(t.staffWagesCents).toBeGreaterThan(s.staffWagesCents);
  });
});

describe('capacity and quality', () => {
  it('a solo cook has lower capacity than a cook with an assistant', () => {
    const solo = start().crew;
    for (const c of ['auntieMei', 'ahBoon', 'uncleRaj', 'siti']) {
      const crew = hired({ ...start(), crew: { ...solo, offer: [c] } }, c).crew;
      expect(crewCapacityPct(crew)).toBeGreaterThan(crewCapacityPct(solo));
    }
  });

  it('a faster and more skilled assistant adds more capacity', () => {
    expect(assistantBonusPct(candidateById('ahBoon'), 0)).toBeGreaterThan(assistantBonusPct(candidateById('auntieMei'), 0));
  });

  it('skill nudges quality and tiredness lowers it', () => {
    const fresh = (id: string): Crew => hired({ ...start(), crew: { ...start().crew, offer: [id] } }, id).crew;
    expect(crewQualityPct(fresh('auntieMei'))).toBeGreaterThan(crewQualityPct(fresh('ahBoon')));
    const crew = fresh('siti');
    expect(crewQualityPct({ ...crew, ownerFatigue: 90 })).toBeLessThan(crewQualityPct(crew));
  });

  it('the established baseline stall has an assistant who keeps it near 4,000 plates', () => {
    const crew = withBaselineAssistant(start()).crew;
    expect(crewQualityPct(crew)).toBe(100);
    expect(crewCapacityPct(crew)).toBeGreaterThanOrEqual(100);
  });
});

describe('fatigue, loyalty and quitting', () => {
  const rng = () => new Stream(start().rng.staff);
  const worked = (id: string): Crew => hired({ ...start(), crew: { ...start().crew, offer: [id] } }, id).crew;

  it('rises with overwork and falls in quiet months', () => {
    let crew = worked('siti');
    for (let i = 0; i < 4; i++) crew = stepCrew(crew, i, 150, 100, rng()).crew;
    expect(crew.ownerFatigue).toBeGreaterThan(30);
    expect(crew.assistant!.fatigue).toBeGreaterThan(30);
    const tired = crew;
    for (let i = 0; i < 3; i++) crew = stepCrew(crew, i, 40, 100, rng()).crew;
    expect(crew.ownerFatigue).toBeLessThan(tired.ownerFatigue);
    expect(crew.assistant!.fatigue).toBeLessThan(tired.assistant!.fatigue);
  });

  it('lowers stamina first, then quality, then loyalty', () => {
    let crew = worked('siti');
    const base = { capacity: crewCapacityPct(crew), quality: crewQualityPct(crew) };
    let firstQuality = -1;
    let firstLoyalty = -1;
    let firstCapacity = -1;
    for (let i = 0; i < 20; i++) {
      crew = stepCrew(crew, i, 118, 100, rng()).crew;
      if (firstCapacity < 0 && crewCapacityPct(crew) < base.capacity) firstCapacity = i;
      if (firstQuality < 0 && crewQualityPct(crew) < base.quality) firstQuality = i;
      if (firstLoyalty < 0 && crew.assistant && crew.assistant.loyalty < candidateById('siti').loyalty) firstLoyalty = i;
    }
    expect(firstCapacity).toBeGreaterThanOrEqual(0);
    expect(firstQuality).toBeGreaterThan(firstCapacity);
    expect(firstLoyalty).toBeGreaterThan(firstQuality);
  });

  it('warns once, then quits, and the owner is alone with a fresh offer', () => {
    let crew = worked('ahBoon');
    const news: string[] = [];
    let quitAt = -1;
    for (let i = 0; i < 40 && quitAt < 0; i++) {
      // A 2015 month, so the fresh offer has the 2015 number of applicants.
      const step = stepCrew(crew, monthIndex(2015, 1) + i, 200, 100, rng());
      news.push(...step.news.map((n) => n.text));
      crew = step.crew;
      if (!crew.assistant) quitAt = i;
    }
    expect(quitAt).toBeGreaterThan(0);
    expect(news.filter((t) => t === 'staff.news.warning')).toHaveLength(1);
    expect(news[news.length - 1]).toBe('staff.news.quit');
    expect(news.indexOf('staff.news.warning')).toBeLessThan(news.indexOf('staff.news.quit'));
    expect(crew.offer).toHaveLength(2);
    expect(crew.offer).not.toContain('ahBoon');
  });

  it('a steady load never costs loyalty', () => {
    let crew = worked('ahBoon');
    for (let i = 0; i < 36; i++) crew = stepCrew(crew, i, 85, 100, rng()).crew;
    expect(crew.assistant!.loyalty).toBe(candidateById('ahBoon').loyalty);
    expect(crew.assistant!.fatigue).toBeLessThan(HIRING.loyaltyWearFatigue);
  });

  it('a solo owner is told once when they are worn out', () => {
    let crew = start().crew;
    const news: string[] = [];
    for (let i = 0; i < 12; i++) {
      const step = stepCrew(crew, i, 150, 100, rng());
      news.push(...step.news.map((n) => n.text));
      crew = step.crew;
    }
    expect(news).toEqual(['staff.news.ownerTired']);
  });
});

describe('training, leaving and the manpower shortage', () => {
  it('fewer people apply each decade, and more again from January 2025', () => {
    const counts = [1965, 1997, 2015, 2021, 2024, 2025].map(applicantsIn);
    expect(counts).toEqual([4, 3, 2, 1, 1, 2]);
  });

  it('training costs capacity for two months, then leaves a better assistant', () => {
    const s = { ...withBaselineAssistant(newGame('2015', 'train')), cashCents: 1_000_000 };
    const before = crewCapacityPct(s.crew);
    const r = applyAction(s, { type: 'trainAssistant' });
    if (!r.ok) throw new Error(r.error);
    expect(r.state.cashCents).toBe(s.cashCents - 50_000);
    expect(crewCapacityPct(r.state.crew)).toBeLessThan(before);
    let t = r.state;
    for (let i = 0; i < 2; i++) t = playMonth(t).state;
    expect(t.crew.trainingMonths).toBe(0);
    expect(crewCapacityPct({ ...t.crew, ownerFatigue: 0, assistant: { ...t.crew.assistant!, fatigue: 0 } })).toBeGreaterThan(before);
    expect(crewQualityPct({ ...t.crew, ownerFatigue: 0, assistant: { ...t.crew.assistant!, fatigue: 0 } })).toBeGreaterThan(crewQualityPct(s.crew));
  });

  it('a trained assistant who leaves opens a rival stall in a fixed game', () => {
    let s: GameState = { ...withBaselineAssistant(newGame('2015', 'leaver')), cashCents: 100_000_000 };
    s = { ...s, crew: { ...s.crew, assistant: { ...s.crew.assistant!, trained: 2 } }, events: { ...s.events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER } };
    let left = -1;
    for (let i = 0; i < 120 && left < 0; i++) {
      // Keep the assistant rested and loyal, so the only way out is leaving to compete.
      if (s.crew.assistant) s = { ...s, crew: { ...s.crew, assistant: { ...s.crew.assistant, fatigue: 0, loyalty: 100 } } };
      s = playMonth(s).state;
      if (!s.crew.assistant) left = s.month;
    }
    expect(left).toBeGreaterThanOrEqual(monthIndex(2015, 1) + 18);
    expect(s.rivals.list.map((r) => r.id)).toContain('formerAssistant');
    expect(s.events.news.map((n) => n.text)).toContain('staff.news.leftToCompete');
  });

  it('an untrained assistant never leaves to compete', () => {
    let s: GameState = { ...withBaselineAssistant(newGame('2015', 'stayer')), cashCents: 100_000_000 };
    s = { ...s, events: { ...s.events, deck: [], nextRandomMonth: Number.MAX_SAFE_INTEGER } };
    for (let i = 0; i < 60; i++) s = playMonth(s).state;
    expect(s.rivals.list.map((r) => r.id)).not.toContain('formerAssistant');
  });

  it('family helps once a year', () => {
    const s = newGame('2015', 'family');
    const r = applyAction(s, { type: 'familyHelp' });
    if (!r.ok) throw new Error(r.error);
    expect(crewCapacityPct(r.state.crew)).toBe(crewCapacityPct(s.crew) + 8);
    expect(applyAction(r.state, { type: 'familyHelp' }).ok).toBe(false);
    expect(applyAction({ ...r.state, month: s.month + 12 }, { type: 'familyHelp' }).ok).toBe(true);
  });
});
