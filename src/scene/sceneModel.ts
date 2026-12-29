import { yearOf } from '../sim/calendar';
import type { GameState, MonthReport } from '../sim/state';
import { hashString } from './look';
import { maxQueue, tableCount } from './layout';

export type CookPosture = 'idle' | 'cooking' | 'tired';

export interface SceneModel {
  readonly queue: number;
  readonly tables: number;
  readonly tableTotal: number;
  readonly seated: number;
  readonly walkAways: number;
  readonly cook: CookPosture;
  /** Cook strokes per second step: 1 normal, 2 fast. */
  readonly cookPace: 1 | 2;
  readonly steam: boolean;
  readonly passersby: number;
  readonly lookSeed: number;
  /** Dish on sale, which picks the stall front and plate. */
  readonly dish: string;
  /** A hired assistant stands beside the cook. */
  readonly helper: boolean;
  /** Scrapbook looks in use, as colours: cosmetic, never part of the game state. */
  readonly look?: { readonly sign?: string; readonly apron?: string; readonly cat?: string };
  /** Before 2015 the stall has a painted signboard, a counter radio and a cook in a singlet. Cosmetic only. */
  readonly oldDays?: boolean;
}

/** The first year drawn in the modern look. */
const OLD_DAYS_UNTIL = 2015;
const QUIET_BELOW = 0.25;
const COOKING_FROM = 0.35;
const FAST_FROM = 0.8;
const QUEUE_AT_FULL = 0.6;
const QUEUE_AT_OVER = 1.3;
const MAX_WALK_AWAYS = 4;

const DEFAULT_REPORT: Pick<MonthReport, 'attracted' | 'capacity' | 'unserved' | 'walkedAway'> = {
  attracted: 50,
  capacity: 100,
  unserved: 0,
  walkedAway: 0,
};

function queueShare(load: number): number {
  if (load <= QUIET_BELOW) return 0;
  if (load <= 1) return (QUEUE_AT_FULL * (load - QUIET_BELOW)) / (1 - QUIET_BELOW);
  if (load < QUEUE_AT_OVER) return QUEUE_AT_FULL + ((1 - QUEUE_AT_FULL) * (load - 1)) / (QUEUE_AT_OVER - 1);
  return 1;
}

export function sceneModel(game: GameState, width: number): SceneModel {
  const r = game.lastReport ?? DEFAULT_REPORT;
  const load = r.capacity > 0 ? Math.max(0, r.attracted) / r.capacity : 0;
  const over = r.attracted > r.capacity || r.unserved > 0 || r.walkedAway > 0;
  const total = tableCount(width);
  const seated = Math.round(Math.min(load, 1) * total * 2);
  const cook: CookPosture = over ? 'tired' : load >= COOKING_FROM ? 'cooking' : 'idle';
  const walkAways =
    r.walkedAway > 0 ? Math.min(MAX_WALK_AWAYS, 1 + Math.floor((r.walkedAway * 10) / Math.max(1, r.attracted))) : 0;
  const rep = Math.min(100, Math.max(0, game.reputation));
  return {
    queue: Math.round(queueShare(load) * maxQueue(width)),
    tables: Math.ceil(seated / 2),
    tableTotal: total,
    seated,
    walkAways,
    cook,
    cookPace: load >= FAST_FROM ? 2 : 1,
    steam: cook !== 'idle',
    passersby: Math.min(5, Math.round(1 + rep / 34 + Math.min(load, 1.5) * 2)),
    lookSeed: hashString(game.seed),
    dish: game.stall?.dish ?? 'chickenRice',
    helper: game.crew.assistant !== null,
    ...(yearOf(game.month) < OLD_DAYS_UNTIL ? { oldDays: true } : {}),
  };
}
