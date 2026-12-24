import { describe, expect, it } from 'vitest';
import { CONTENT } from './index';
import type { EventDef } from './types';
import { formatContentError, validateContent, type ContentBundle } from './validate';

const messages = (b: ContentBundle) => validateContent(b).map(formatContentError);
const haze = CONTENT.events.items[0]!;
const withEvent = (e: EventDef): ContentBundle => ({ ...CONTENT, events: { ...CONTENT.events, items: [e, ...CONTENT.events.items.slice(1)] } });

describe('content validation', () => {
  it('accepts the shipped content', () => {
    expect(messages(CONTENT)).toEqual([]);
  });

  it('names the file and field of a bad dish', () => {
    const [first, ...rest] = CONTENT.dishes.items;
    const bad = { ...first!, idealSplit: { technique: 9, ingredients: 3, speed: 3, value: 1 } };
    expect(messages({ ...CONTENT, dishes: { ...CONTENT.dishes, items: [bad, ...rest] } })).toContain(
      'src/content/dishes.ts: DISHES[chickenRice].idealSplit: effort points must add up to 10, got 16',
    );
  });

  it('rejects unknown references', () => {
    const [first, ...rest] = CONTENT.staff.items;
    const out = messages({ ...CONTENT, staff: { ...CONTENT.staff, items: [{ ...first!, trait: 'nope' }, ...rest] } });
    expect(out).toContain('src/content/staff.ts: STAFF_CANDIDATES[auntieMei].trait: unknown trait "nope"');
  });

  it('rejects a twist for an unknown dish and a taster with the wrong weights', () => {
    const [twist, ...twists] = CONTENT.recipe.twists;
    const [taster, ...tasters] = CONTENT.recipe.tasters;
    const out = messages({
      ...CONTENT,
      recipe: { ...CONTENT.recipe, twists: [{ ...twist!, dish: 'nope' }, ...twists], tasters: [{ ...taster!, weights: { technique: 8, ingredients: 8, speed: 0, value: 0 } }, ...tasters] },
    });
    expect(out).toContain('src/content/recipe.ts: TWISTS[roastedSkin].dish: unknown dish "nope"');
    expect(out).toContain('src/content/recipe.ts: TASTERS[aunty].weights: weights must add up to 8, got 16');
  });

  it('rejects missing text', () => {
    const out = messages({ ...CONTENT, strings: { ...CONTENT.strings, values: { ...CONTENT.strings.values, 'dish.laksa': ' ' } } });
    expect(out).toContain('src/content/dishes.ts: DISHES[laksa].name: text "dish.laksa" is empty');
  });

  it('rejects an event with fewer than two choices', () => {
    expect(messages(withEvent({ ...haze, choices: haze.choices.slice(0, 1) }))).toContain(
      'src/content/events.ts: EVENTS[haze2015].choices: needs two or three choices, got 1',
    );
  });

  it('rejects a history note on an event that is not Sourced', () => {
    expect(messages(withEvent({ ...haze, status: 'check' }))).toContain(
      'src/content/events.ts: EVENTS[haze2015].historyNote: a history note may only be switched on for a Sourced event',
    );
  });

  it('rejects dates outside a situation', () => {
    const out = messages(withEvent({ ...haze, date: { year: 1990, month: 3 } }));
    expect(out).toContain('src/content/events.ts: EVENTS[haze2015].situations[1]: date 1990 is before situation 1997 starts in 1997');
    expect(messages(withEvent({ ...haze, date: { year: 2030, month: 1 } }))).toContain(
      'src/content/events.ts: EVENTS[haze2015].date.year: must be between 1965 and 2026, got 2030',
    );
  });

  it('rejects bad effect timing and unknown sources', () => {
    const choice = haze.choices[0]!;
    const badChoice = { ...choice, effects: [{ ...choice.effects[0]!, months: 0 }] };
    const out = messages(withEvent({ ...haze, source: 'ZZ', choices: [badChoice, ...haze.choices.slice(1)] }));
    expect(out).toContain('src/content/events.ts: EVENTS[haze2015].choices[masks].effects[0].months: must be between 1 and 240, got 0');
    expect(out).toContain('src/content/events.ts: EVENTS[haze2015].source: unknown source "ZZ"');
  });

  it('rejects a random event with one text version', () => {
    const { date: _date, historyNote: _note, ...base } = haze;
    const random: EventDef = { ...base, kind: 'random', ref: 'R99', years: { from: 2015, to: 2026 }, status: 'check' };
    expect(messages(withEvent(random))).toContain(
      'src/content/events.ts: EVENTS[haze2015].texts: random events need at least two versions of their text',
    );
  });

  it('rejects duplicate ids and era gaps', () => {
    const eras = CONTENT.eras.items;
    const gap = [eras[0]!, { ...eras[1]!, fromYear: eras[1]!.fromYear + 1 }, ...eras.slice(2)];
    expect(messages({ ...CONTENT, eras: { ...CONTENT.eras, items: gap } })).toContain(
      'src/content/eras.ts: ERAS[centres].fromYear: must be 1986 so eras have no gaps or overlaps',
    );
    const dupes = [...CONTENT.sides.items, CONTENT.sides.items[0]!];
    expect(messages({ ...CONTENT, sides: { ...CONTENT.sides, items: dupes } })).toContain(`src/content/dishes.ts: SIDES[${CONTENT.sides.items.length}].id: duplicate id "barley"`);
  });

  it('rejects a halal dish that uses pork', () => {
    const [first, ...rest] = CONTENT.dishes.items;
    const out = messages({ ...CONTENT, dishes: { ...CONTENT.dishes, items: [{ ...first!, exposure: ['chicken', 'pork'] }, ...rest] } });
    expect(out).toContain('src/content/dishes.ts: DISHES[chickenRice].canBeHalal: a halal dish cannot use pork or lard');
  });
});
