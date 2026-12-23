import { newGame, type GameState, type MonthReport } from '../sim/state';

export type DemoKind = 'quiet' | 'busy' | 'over';

const CAPACITY = 4000;

function report(attracted: number, unserved: number, walkedAway: number): MonthReport {
  const plates = Math.min(attracted, CAPACITY);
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
    revenueCents: 0,
    costCents: 0,
    profitCents: 0,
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
