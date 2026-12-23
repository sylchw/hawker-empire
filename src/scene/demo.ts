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

export function demoFromSearch(search: string): GameState | null {
  const v = new URLSearchParams(search).get('scene');
  return v === 'quiet' || v === 'busy' || v === 'over' ? demoGame(v) : null;
}
