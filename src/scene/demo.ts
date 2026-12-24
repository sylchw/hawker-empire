import { computeLedger } from '../sim/ledger';
import { newGame, type GameState, type MonthReport } from '../sim/state';

export type DemoKind = 'quiet' | 'busy' | 'over';

const CAPACITY = 4000;

function report(attracted: number, unserved: number, walkedAway: number): MonthReport {
  const plates = Math.min(attracted, CAPACITY);
  const ledger = computeLedger({ year: 2015, plates, priceCents: 360, rentCents: 125_000, staffWagesCents: 0, ingredientCostPct: 100, utilityCostPct: 100 });
  return {
    month: 600,
    plates,
    interested: attracted,
    attracted,
    capacity: CAPACITY,
    unserved,
    walkedAway,
    queueOverPct: unserved > 0 ? Math.round((unserved * 100) / CAPACITY) : 0,
    reputationChange: 0,
    revenueCents: ledger.revenueCents,
    costCents: ledger.revenueCents - ledger.profitCents,
    profitCents: ledger.profitCents,
    ledger,
    reasons: [],
    cashBeforeCents: 1_000_000,
    cashAfterCents: 1_000_000 + ledger.leftCents,
    effects: [],
    rivalNotes: [],
  };
}

const REPORTS: Readonly<Record<DemoKind, MonthReport>> = {
  quiet: report(700, 0, 0),
  busy: report(3800, 0, 0),
  over: report(5200, 1200, 600),
};

export function demoGame(kind: DemoKind): GameState {
  return { ...newGame('2015', 'scene'), lastReport: REPORTS[kind] };
}

/** `?scene=busy&dish=charKwayTeow&helper` varies the demo stall. */
export function demoFromSearch(search: string): GameState | null {
  const q = new URLSearchParams(search);
  const v = q.get('scene');
  if (v !== 'quiet' && v !== 'busy' && v !== 'over') return null;
  const g = demoGame(v);
  const dish = q.get('dish');
  const withDish = dish && g.stall ? { ...g, stall: { ...g.stall, dish } } : g;
  if (!q.has('helper')) return withDish;
  const crew = withDish.crew;
  return { ...withDish, crew: { ...crew, assistant: { id: crew.offer[0] ?? 'auntieMei', hiredMonth: withDish.month, fatigue: 0, loyalty: 70, warned: false } } };
}
