import { CROWDS, OFFER, PORTIONS, QUALITIES } from './offer';
import { AREAS, DIRECTIONS, reasonKeys, type Crowd, type Taster, type Twist } from './recipe';
import { FIRST_YEAR, LAST_YEAR, SITUATIONS, type SituationId } from './situations';
import type { FIGHTER_RULES, MASTER_RULES } from './rivals';
import type { HelperCard, TicketTemplate } from './tickets';
import type { Centre, Dish, EffortSplit, Era, EventDef, Ingredient, PriceCurve, Rival, Side, SourceRef, StaffCandidate, Supplier, Trait } from './types';

export interface ContentFile<T> {
  readonly file: string;
  readonly name: string;
  readonly items: readonly T[];
}

export interface ContentBundle {
  readonly eras: ContentFile<Era>;
  readonly priceLevel: { readonly file: string; readonly name: string; readonly curve: PriceCurve };
  readonly ingredients: ContentFile<Ingredient>;
  readonly sides: ContentFile<Side>;
  readonly dishes: ContentFile<Dish>;
  readonly suppliers: ContentFile<Supplier>;
  readonly traits: ContentFile<Trait>;
  readonly staff: ContentFile<StaffCandidate>;
  readonly centres: ContentFile<Centre>;
  readonly rivals: ContentFile<Rival>;
  readonly rivalRules: { readonly file: string; readonly fighter: typeof FIGHTER_RULES; readonly master: typeof MASTER_RULES; readonly textKeys: readonly string[] };
  readonly sources: ContentFile<SourceRef>;
  readonly events: ContentFile<EventDef>;
  readonly recipe: { readonly file: string; readonly tasters: readonly Taster[]; readonly twists: readonly Twist[]; readonly crowdShift: Readonly<Record<Crowd, EffortSplit>> };
  readonly tickets: { readonly file: string; readonly templates: readonly TicketTemplate[]; readonly cards: readonly HelperCard[]; readonly textKeys: readonly string[] };
  readonly strings: { readonly file: string; readonly values: Readonly<Record<string, string>> };
}

export interface ContentError {
  readonly file: string;
  readonly field: string;
  readonly message: string;
}

export function formatContentError(e: ContentError): string {
  return `${e.file}: ${e.field}: ${e.message}`;
}

const ID = /^[a-z][A-Za-z0-9]*$/;

class Checker {
  readonly errors: ContentError[] = [];

  constructor(private readonly strings: Readonly<Record<string, string>>) {}

  at(file: string, field: string, message: string): void {
    this.errors.push({ file, field, message });
  }

  int(file: string, field: string, value: unknown, min: number, max: number): void {
    if (typeof value !== 'number' || !Number.isSafeInteger(value)) this.at(file, field, `must be a whole number, got ${String(value)}`);
    else if (value < min || value > max) this.at(file, field, `must be between ${min} and ${max}, got ${value}`);
  }

  text(file: string, field: string, key: unknown): void {
    if (typeof key !== 'string' || key.length === 0) this.at(file, field, 'missing text key');
    else if (!(key in this.strings)) this.at(file, field, `text "${key}" is not in strings`);
    else if ((this.strings[key] ?? '').trim().length === 0) this.at(file, field, `text "${key}" is empty`);
  }

  ref(file: string, field: string, value: unknown, known: ReadonlySet<string>, what: string): void {
    if (typeof value !== 'string' || !known.has(value)) this.at(file, field, `unknown ${what} "${String(value)}"`);
  }

  ids<T extends { readonly id: string }>(f: ContentFile<T>): Set<string> {
    const seen = new Set<string>();
    f.items.forEach((item, i) => {
      const field = `${f.name}[${i}].id`;
      if (typeof item.id !== 'string' || !ID.test(item.id)) this.at(f.file, field, `id must be camelCase letters and digits, got "${String(item.id)}"`);
      else if (seen.has(item.id)) this.at(f.file, field, `duplicate id "${item.id}"`);
      else seen.add(item.id);
    });
    return seen;
  }
}

const label = (name: string, item: { readonly id: string }, i: number) => `${name}[${typeof item.id === 'string' && item.id ? item.id : i}]`;

function situationStart(id: SituationId): number {
  return SITUATIONS[id].startYear;
}

export function validateContent(b: ContentBundle): ContentError[] {
  const c = new Checker(b.strings.values);
  const year = (file: string, field: string, v: unknown) => c.int(file, field, v, FIRST_YEAR, LAST_YEAR);

  c.ids(b.eras);
  let expectedFrom = FIRST_YEAR;
  b.eras.items.forEach((era, i) => {
    const at = label(b.eras.name, era, i);
    c.text(b.eras.file, `${at}.name`, era.name);
    year(b.eras.file, `${at}.fromYear`, era.fromYear);
    year(b.eras.file, `${at}.toYear`, era.toYear);
    if (era.fromYear !== expectedFrom) c.at(b.eras.file, `${at}.fromYear`, `must be ${expectedFrom} so eras have no gaps or overlaps`);
    if (era.toYear < era.fromYear) c.at(b.eras.file, `${at}.toYear`, 'must not be before fromYear');
    expectedFrom = era.toYear + 1;
  });
  if (expectedFrom !== LAST_YEAR + 1) c.at(b.eras.file, b.eras.name, `eras must run to ${LAST_YEAR}`);

  const pl = b.priceLevel;
  if (pl.curve.length < 2) c.at(pl.file, pl.name, 'needs at least two points');
  pl.curve.forEach(([y, level], i) => {
    year(pl.file, `${pl.name}[${i}][0]`, y);
    c.int(pl.file, `${pl.name}[${i}][1]`, level, 1, 1000);
    const prev = pl.curve[i - 1];
    if (prev && y <= prev[0]) c.at(pl.file, `${pl.name}[${i}][0]`, 'years must increase');
  });
  if (pl.curve[0]?.[0] !== FIRST_YEAR) c.at(pl.file, `${pl.name}[0][0]`, `must start at ${FIRST_YEAR}`);
  if (pl.curve[pl.curve.length - 1]?.[0] !== LAST_YEAR) c.at(pl.file, `${pl.name}[${pl.curve.length - 1}][0]`, `must end at ${LAST_YEAR}`);

  const ingredients = c.ids(b.ingredients);
  b.ingredients.items.forEach((x, i) => c.text(b.ingredients.file, `${label(b.ingredients.name, x, i)}.name`, x.name));

  const sides = c.ids(b.sides);
  b.sides.items.forEach((x, i) => {
    const at = label(b.sides.name, x, i);
    c.text(b.sides.file, `${at}.name`, x.name);
    c.int(b.sides.file, `${at}.costCents`, x.costCents, 0, 100_000);
  });

  c.ids(b.dishes);
  b.dishes.items.forEach((d, i) => {
    const f = b.dishes.file;
    const at = label(b.dishes.name, d, i);
    c.text(f, `${at}.name`, d.name);
    if (d.exposure.length === 0) c.at(f, `${at}.exposure`, 'needs at least one ingredient');
    d.exposure.forEach((e, j) => c.ref(f, `${at}.exposure[${j}]`, e, ingredients, 'ingredient'));
    if (d.pairings.length !== 0 && d.pairings.length !== 3) c.at(f, `${at}.pairings`, `must list exactly three sides, got ${d.pairings.length}`);
    d.pairings.forEach((p, j) => c.ref(f, `${at}.pairings[${j}]`, p, sides, 'side'));
    if (new Set(d.pairings).size !== d.pairings.length) c.at(f, `${at}.pairings`, 'repeats a side');
    const split = d.idealSplit;
    let total = 0;
    for (const k of ['technique', 'ingredients', 'speed', 'value'] as const) {
      c.int(f, `${at}.idealSplit.${k}`, split[k], 0, 10);
      total += split[k];
    }
    if (total !== 10) c.at(f, `${at}.idealSplit`, `effort points must add up to 10, got ${total}`);
    year(f, `${at}.fromYear`, d.fromYear);
    if (d.canBeHalal && d.exposure.some((e) => e === 'pork' || e === 'lard')) c.at(f, `${at}.canBeHalal`, 'a halal dish cannot use pork or lard');
  });

  c.ids(b.suppliers);
  b.suppliers.items.forEach((s, i) => {
    const f = b.suppliers.file;
    const at = label(b.suppliers.name, s, i);
    c.text(f, `${at}.name`, s.name);
    c.int(f, `${at}.pricePct`, s.pricePct, 1, 300);
    c.int(f, `${at}.qualityPct`, s.qualityPct, 1, 300);
    c.int(f, `${at}.reliabilityPct`, s.reliabilityPct, 0, 100);
    c.int(f, `${at}.crisisReliabilityPct`, s.crisisReliabilityPct, 0, 100);
  });

  const traits = c.ids(b.traits);
  b.traits.items.forEach((t, i) => {
    const at = label(b.traits.name, t, i);
    c.text(b.traits.file, `${at}.name`, t.name);
    c.text(b.traits.file, `${at}.description`, t.description);
  });

  c.ids(b.staff);
  b.staff.items.forEach((s, i) => {
    const f = b.staff.file;
    const at = label(b.staff.name, s, i);
    c.text(f, `${at}.name`, s.name);
    for (const k of ['skill', 'speed', 'stamina', 'loyalty'] as const) c.int(f, `${at}.${k}`, s[k], 0, 100);
    c.ref(f, `${at}.trait`, s.trait, traits, 'trait');
    c.int(f, `${at}.wageCents`, s.wageCents, 0, 10_000_000);
  });

  c.ids(b.centres);
  b.centres.items.forEach((x, i) => {
    const f = b.centres.file;
    const at = label(b.centres.name, x, i);
    c.text(f, `${at}.name`, x.name);
    c.int(f, `${at}.footfall`, x.footfall, 0, 1_000_000);
    c.int(f, `${at}.assessedRentCents`, x.assessedRentCents, 0, 10_000_000);
    c.int(f, `${at}.lastWinningBidCents`, x.lastWinningBidCents, 0, 10_000_000);
    year(f, `${at}.fromYear`, x.fromYear);
  });

  c.ids(b.rivals);
  b.rivals.items.forEach((r, i) => {
    const f = b.rivals.file;
    const at = label(b.rivals.name, r, i);
    c.text(f, `${at}.name`, r.name);
    c.int(f, `${at}.appeal`, r.appeal, 0, 1000);
    c.int(f, `${at}.pricePct`, r.pricePct, 1, 300);
    year(f, `${at}.fromYear`, r.fromYear);
  });

  const rr = b.rivalRules;
  const f = rr.fighter;
  const m = rr.master;
  for (const [k, v] of Object.entries({ ...f, startCashLow: f.startCashPlates[0], startCashHigh: f.startCashPlates[1] })) {
    if (typeof v === 'number') c.int(rr.file, `FIGHTER_RULES.${k}`, v, 0, 100_000);
  }
  if (f.startCashPlates[0] > f.startCashPlates[1]) c.at(rr.file, 'FIGHTER_RULES.startCashPlates', 'low end is above high end');
  if (f.floorPct >= f.warTriggerPct) c.at(rr.file, 'FIGHTER_RULES.floorPct', 'must be below warTriggerPct');
  if (f.warTriggerPct >= f.ceaseFirePct) c.at(rr.file, 'FIGHTER_RULES.ceaseFirePct', 'must be above warTriggerPct');
  for (const [k, v] of Object.entries(m)) if (typeof v === 'number') c.int(rr.file, `MASTER_RULES.${k}`, v, 0, 100_000);
  m.staminaQuality.forEach(([x, y], i) => {
    c.int(rr.file, `MASTER_RULES.staminaQuality[${i}]`, x, 0, 100);
    c.int(rr.file, `MASTER_RULES.staminaQuality[${i}]`, y, 0, 200);
  });
  for (const key of rr.textKeys) c.text(rr.file, 'RIVAL_TEXT_KEYS', key);

  const sourceKeys = new Set<string>();
  b.sources.items.forEach((s, i) => {
    const at = `${b.sources.name}[${s.key || i}]`;
    if (!/^[A-Z]{1,3}$/.test(s.key)) c.at(b.sources.file, `${at}.key`, 'must be one to three capital letters');
    else if (sourceKeys.has(s.key)) c.at(b.sources.file, `${at}.key`, `duplicate source "${s.key}"`);
    sourceKeys.add(s.key);
    if (!s.title.trim()) c.at(b.sources.file, `${at}.title`, 'is empty');
    if (!/^https:\/\//.test(s.url)) c.at(b.sources.file, `${at}.url`, 'must be an https address');
  });

  const eventIds = c.ids(b.events);
  const refs = new Set<string>();
  b.events.items.forEach((e, i) => {
    const f = b.events.file;
    const at = label(b.events.name, e, i);
    if (refs.has(e.ref)) c.at(f, `${at}.ref`, `duplicate events.md number "${e.ref}"`);
    refs.add(e.ref);
    c.text(f, `${at}.title`, e.title);
    c.text(f, `${at}.warning`, e.warning);
    c.int(f, `${at}.warningMonths`, e.warningMonths, 0, 3);
    if (e.texts.length === 0) c.at(f, `${at}.texts`, 'needs at least one text');
    if (e.kind === 'random' && e.texts.length < 2) c.at(f, `${at}.texts`, 'random events need at least two versions of their text');
    e.texts.forEach((t, j) => c.text(f, `${at}.texts[${j}]`, t));
    if (e.situations.length === 0) c.at(f, `${at}.situations`, 'needs at least one situation');
    e.situations.forEach((s, j) => {
      if (!(s in SITUATIONS)) c.at(f, `${at}.situations[${j}]`, `unknown situation "${s}"`);
    });

    if (e.kind === 'scheduled') {
      if (!e.date) c.at(f, `${at}.date`, 'scheduled events need a date');
      else {
        year(f, `${at}.date.year`, e.date.year);
        c.int(f, `${at}.date.month`, e.date.month, 1, 12);
        e.situations.forEach((s, j) => {
          if (s in SITUATIONS && e.date && e.date.year < situationStart(s)) {
            c.at(f, `${at}.situations[${j}]`, `date ${e.date.year} is before situation ${s} starts in ${situationStart(s)}`);
          }
        });
      }
      if (e.years) c.at(f, `${at}.years`, 'scheduled events use date, not years');
    } else {
      if (!e.years) c.at(f, `${at}.years`, `${e.kind} events need a year range`);
      else {
        year(f, `${at}.years.from`, e.years.from);
        year(f, `${at}.years.to`, e.years.to);
        if (e.years.to < e.years.from) c.at(f, `${at}.years.to`, 'must not be before years.from');
        e.situations.forEach((s, j) => {
          if (s in SITUATIONS && e.years && e.years.to < situationStart(s)) {
            c.at(f, `${at}.situations[${j}]`, `years end ${e.years.to}, before situation ${s} starts in ${situationStart(s)}`);
          }
        });
      }
      if (e.date) c.at(f, `${at}.date`, `${e.kind} events use years, not date`);
    }

    e.stages?.forEach((st, j) => {
      if (st !== 'fair' && st !== 'stall') c.at(f, `${at}.stages[${j}]`, `unknown stage "${st}"`);
    });
    for (const key of ['after', 'notAfter'] as const) {
      const cond = e[key];
      if (!cond) continue;
      if (e.kind !== 'random') c.at(f, `${at}.${key}`, 'only random cards filter on history');
      c.ref(f, `${at}.${key}.event`, cond.event, eventIds, 'event');
    }
    if (e.kind === 'return') {
      const from = e.recalls ? b.events.items.find((x) => x.id === e.recalls!.event) : undefined;
      if (!e.recalls) c.at(f, `${at}.recalls`, 'return events need the choice that brings them back');
      else if (!from?.choices.some((ch) => ch.id === e.recalls!.choice && ch.returns?.event === e.id)) c.at(f, `${at}.recalls`, `no choice ${e.recalls.event}.${e.recalls.choice} returns to this event`);
    }
    if (e.choices.length < 2 || e.choices.length > 3) c.at(f, `${at}.choices`, `needs two or three choices, got ${e.choices.length}`);
    const choiceIds = new Set<string>();
    e.choices.forEach((ch, j) => {
      const cat = `${at}.choices[${ch.id || j}]`;
      if (!ID.test(ch.id)) c.at(f, `${cat}.id`, `id must be camelCase, got "${ch.id}"`);
      else if (choiceIds.has(ch.id)) c.at(f, `${cat}.id`, `duplicate choice "${ch.id}"`);
      choiceIds.add(ch.id);
      c.text(f, `${cat}.text`, ch.text);
      c.text(f, `${cat}.result`, ch.result);
      if (ch.effects.length === 0) c.at(f, `${cat}.effects`, 'needs at least one effect');
      ch.effects.forEach((ef, k) => {
        const eat = `${cat}.effects[${k}]`;
        c.int(f, `${eat}.amount`, ef.amount, -100_000_000, 100_000_000);
        if (ef.amount === 0) c.at(f, `${eat}.amount`, 'must not be zero');
        c.int(f, `${eat}.startOffset`, ef.startOffset, 0, 240);
        c.int(f, `${eat}.months`, ef.months, 1, 240);
        if (ef.target === 'demandPct' || ef.target === 'ingredientCostPct' || ef.target === 'utilityCostPct') c.int(f, `${eat}.amount`, ef.amount, -100, 300);
      });
      if (ch.returns) {
        c.ref(f, `${cat}.returns.event`, ch.returns.event, eventIds, 'event');
        c.int(f, `${cat}.returns.minMonths`, ch.returns.minMonths, 1, 240);
        c.int(f, `${cat}.returns.maxMonths`, ch.returns.maxMonths, ch.returns.minMonths, 240);
      }
    });

    if (e.status === 'sourced') {
      if (!e.source) c.at(f, `${at}.source`, 'Sourced events need a source key');
      else c.ref(f, `${at}.source`, e.source, sourceKeys, 'source');
    }
    if (e.historyNote !== undefined) {
      if (e.status !== 'sourced') c.at(f, `${at}.historyNote`, 'a history note may only be switched on for a Sourced event');
      c.text(f, `${at}.historyNote`, e.historyNote);
    }
  });

  const of = 'src/content/offer.ts';
  for (const p of PORTIONS) c.int(of, `OFFER.portionCostPct.${p}`, OFFER.portionCostPct[p], 10, 300);
  for (const q of QUALITIES) c.int(of, `OFFER.qualityCostPct.${q}`, OFFER.qualityCostPct[q], 10, 300);
  for (const k of CROWDS) {
    c.int(of, `OFFER.priceSensitivityPct.${k}`, OFFER.priceSensitivityPct[k], 0, 300);
    for (const p of PORTIONS) c.int(of, `OFFER.portionValuePct.${k}.${p}`, OFFER.portionValuePct[k][p], 20, 300);
    for (const q of QUALITIES) c.int(of, `OFFER.qualityAppealPct.${k}.${q}`, OFFER.qualityAppealPct[k][q], 20, 300);
    if (OFFER.portionValuePct[k].normal !== 100) c.at(of, `OFFER.portionValuePct.${k}.normal`, 'normal portions must be 100');
    if (OFFER.qualityAppealPct[k].standard !== 100) c.at(of, `OFFER.qualityAppealPct.${k}.standard`, 'standard ingredients must be 100');
  }
  if (OFFER.portionCostPct.normal !== 100) c.at(of, 'OFFER.portionCostPct.normal', 'normal portions must be 100');
  if (OFFER.qualityCostPct.standard !== 100) c.at(of, 'OFFER.qualityCostPct.standard', 'standard ingredients must be 100');
  for (const x of b.centres.items) if (!CROWDS.includes(x.crowd)) c.at(b.centres.file, `${b.centres.name}[${x.id}].crowd`, `unknown crowd "${x.crowd}"`);
  const rf = b.recipe.file;
  const dishIds = new Set(b.dishes.items.map((d) => d.id));
  for (const a of AREAS) {
    c.text(rf, `reasonKeys.praise(${a})`, reasonKeys.praise(a));
    for (const d of b.dishes.items) c.text(rf, `reasonKeys.praise(${a}, ${d.id})`, reasonKeys.praise(a, d.id));
    c.text(rf, `reasonKeys.keep(${a})`, reasonKeys.keep(a));
    for (const dir of DIRECTIONS) if (dir !== 'keep') c.text(rf, `reasonKeys.complaint(${a}, ${dir})`, reasonKeys.complaint(a, dir));
  }
  if (b.recipe.tasters.length !== 3) c.at(rf, 'TASTERS', `needs exactly three tasters, got ${b.recipe.tasters.length}`);
  b.recipe.tasters.forEach((t, i) => {
    const at = `TASTERS[${t.id || i}]`;
    c.text(rf, `${at}.name`, t.name);
    let total = 0;
    for (const a of AREAS) {
      c.int(rf, `${at}.weights.${a}`, t.weights[a], 0, 8);
      total += t.weights[a];
    }
    if (total !== 8) c.at(rf, `${at}.weights`, `weights must add up to 8, got ${total}`);
  });
  c.ids({ file: rf, name: 'TASTERS', items: b.recipe.tasters });
  c.ids({ file: rf, name: 'TWISTS', items: b.recipe.twists });
  b.recipe.twists.forEach((t, i) => {
    const at = `TWISTS[${t.id || i}]`;
    c.text(rf, `${at}.name`, t.name);
    c.ref(rf, `${at}.dish`, t.dish, dishIds, 'dish');
    const sum = AREAS.reduce((s, a) => s + t.shift[a], 0);
    if (sum !== 0) c.at(rf, `${at}.shift`, `shift must add up to 0, got ${sum}`);
  });
  for (const [crowd, shift] of Object.entries(b.recipe.crowdShift)) {
    const sum = AREAS.reduce((s, a) => s + shift[a], 0);
    if (sum !== 0) c.at(rf, `CROWD_SHIFT[${crowd}]`, `shift must add up to 0, got ${sum}`);
  }

  const tf = b.tickets.file;
  c.ids({ file: tf, name: 'TICKET_TEMPLATES', items: b.tickets.templates });
  c.ids({ file: tf, name: 'HELPER_CARDS', items: b.tickets.cards });
  if (b.tickets.templates.length !== 20) c.at(tf, 'TICKET_TEMPLATES', `needs exactly twenty templates, got ${b.tickets.templates.length}`);
  for (const size of ['quick', 'medium', 'long']) {
    const of = b.tickets.templates.filter((t) => t.size === size);
    if (of.length === 0) c.at(tf, 'TICKET_TEMPLATES', `no ${size} template`);
    if (!of.some((t) => t.recovery)) c.at(tf, 'TICKET_TEMPLATES', `no ${size} recovery template`);
  }
  b.tickets.textKeys.forEach((k, i) => c.text(tf, `textKeys[${i}]`, k));

  return c.errors;
}
