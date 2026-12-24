import type { Choice, Effect, EffectTarget, EventDef, Stage } from './types';

const ALL = ['1965', '1997', '2015'] as const;

export const fx = (target: EffectTarget, amount: number, months: number, startOffset = 0): Effect => ({ target, amount, startOffset, months });

interface CardSpec {
  readonly id: string;
  readonly ref: string;
  readonly years: readonly [number, number];
  readonly stages?: readonly Stage[];
  /** Months of news hint before a drawn card; random cards show it in the draw month. */
  readonly warningMonths?: number;
  readonly choices: readonly { readonly id: string; readonly effects: readonly Effect[] }[];
}

/** Builds a random card; text keys follow event.<id>.<part>, with two versions of the main text. */
export function card(s: CardSpec): EventDef {
  const k = `event.${s.id}`;
  const choices: Choice[] = s.choices.map((c) => ({ id: c.id, text: `${k}.${c.id}`, result: `${k}.${c.id}.result`, effects: c.effects }));
  return {
    id: s.id,
    ref: s.ref,
    kind: 'random',
    title: `${k}.title`,
    years: { from: s.years[0], to: s.years[1] },
    situations: ALL,
    ...(s.stages ? { stages: s.stages } : {}),
    warning: `${k}.warning`,
    warningMonths: s.warningMonths ?? 0,
    texts: [`${k}.text1`, `${k}.text2`],
    status: 'check',
    choices,
  };
}

interface ReturnSpec {
  readonly id: string;
  readonly ref: string;
  readonly recalls: { readonly event: string; readonly choice: string };
  readonly choices: CardSpec['choices'];
}

/** Builds an event that comes back after an earlier choice; never drawn from the deck. */
export function returning(s: ReturnSpec): EventDef {
  const base = card({ id: s.id, ref: s.ref, years: [1965, 2026], choices: s.choices });
  return { ...base, kind: 'return', recalls: s.recalls };
}

/** Adds a return to one choice of a card. */
export function withReturn(e: EventDef, choiceId: string, event: string, minMonths: number, maxMonths: number): EventDef {
  return { ...e, choices: e.choices.map((c) => (c.id === choiceId ? { ...c, returns: { event, minMonths, maxMonths } } : c)) };
}
