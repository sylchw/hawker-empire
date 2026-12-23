import { newGame, RULES_VERSION, type GameState } from './state';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Fills fields added since the save was made from a fresh game, two levels deep. */
export function migrateState(old: GameState): GameState {
  const fresh = newGame(old.situation, old.seed) as unknown as Obj;
  const out: Obj = { ...(old as unknown as Obj) };
  for (const [k, v] of Object.entries(fresh)) {
    if (!(k in out)) out[k] = v;
    else if (isObj(v) && isObj(out[k])) {
      const inner: Obj = { ...(out[k] as Obj) };
      for (const [k2, v2] of Object.entries(v)) if (!(k2 in inner)) inner[k2] = v2;
      out[k] = inner;
    }
  }
  out.rulesVersion = RULES_VERSION;
  return out as unknown as GameState;
}
