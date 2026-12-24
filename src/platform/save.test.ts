import { describe, expect, it } from 'vitest';
import { applyAction, type Action } from '../sim/actions';
import { eventById } from '../sim/events';
import { firstTrickAnswer } from '../sim/tricks';
import { replay, stateHash, type Run } from '../sim/run';
import { newGame, RULES_VERSION, type GameState } from '../sim/state';
import {
  addPairing, crc32, decodeCode, deleteGame, emptyScrapbook, exportCode, importCode, listSlots, loadGame, loadScrapbook, localStorageStore,
  MAX_CODE_CHARS, memoryStore, mergeScrapbooks, migrateEnvelope, resumeLine, saveAfterDecision, saveAfterMonth, saveGame, saveScrapbook,
  shouldSuggestBackup, slotKey, storageStore, type Slot,
} from './index';

const run = (seed: string, actions: Action[]): Run => ({ situation: '2015', seed, rulesVersion: RULES_VERSION, actions });

/** Applies an action, first answering any pending event with its first choice. Returns every action taken. */
function act(state: GameState, a: Action): { state: GameState; taken: Action[] } {
  let s = state;
  const taken: Action[] = [];
  const apply = (x: Action) => {
    const r = applyAction(s, x);
    if (!r.ok) throw new Error(r.error);
    s = r.state;
    taken.push(x);
  };
  if (a.type === 'endMonth') {
    while (s.events.pending.length > 0) {
      const p = s.events.pending[0]!;
      apply({ type: 'choose', eventId: p.eventId, choiceId: eventById(p.eventId).choices[0]!.id });
    }
    if (s.rush.offer) apply({ type: 'rush', mode: 'delegate', taps: [] });
    if (s.tricks.offer) apply(firstTrickAnswer(s));
  }
  apply(a);
  return { state: s, taken };
}

function play(seed: string, actions: Action[]): { run: Run; state: GameState } {
  let state = newGame('2015', seed);
  const all: Action[] = [];
  for (const a of actions) {
    const r = act(state, a);
    state = r.state;
    all.push(...r.taken);
  }
  return { run: run(seed, all), state };
}

const months = (n: number): Action[] => Array.from({ length: n }, () => ({ type: 'endMonth' }) as Action);

describe('slots', () => {
  it('save then load returns an equal state', () => {
    const store = memoryStore();
    const { run: r, state } = play('a', [{ type: 'setPrice', priceCents: 450 }, ...months(7)]);
    expect(saveGame(store, 1, r, state, 1000).ok).toBe(true);
    const loaded = loadGame(store, 1);
    expect(loaded.ok && loaded.state).toEqual(state);
    expect(loaded.ok && loaded.status).toBe('ok');
    expect(loaded.ok && loaded.save.summary).toEqual({ month: state.month, cashCents: state.cashCents });
  });

  it('keeps three slots independent', () => {
    const store = memoryStore();
    const games = ([1, 2, 3] as Slot[]).map((s) => ({ s, ...play(`seed${s}`, months(s * 3)) }));
    for (const g of games) saveGame(store, g.s, g.run, g.state, g.s);
    deleteGame(store, 2);
    const list = listSlots(store);
    expect(list.map((i) => i.kind)).toEqual(['ok', 'empty', 'ok']);
    for (const g of [games[0]!, games[2]!]) {
      const l = loadGame(store, g.s);
      expect(l.ok && stateHash(l.state)).toBe(stateHash(g.state));
    }
    expect(loadGame(store, 2)).toMatchObject({ ok: false, kind: 'missing' });
  });

  it('rejects a bad slot', () => {
    expect(saveGame(memoryStore(), 4 as Slot, run('x', []), newGame('2015', 'x'), 0).ok).toBe(false);
  });

  it('trusts the replay when the snapshot disagrees', () => {
    const store = memoryStore();
    const { run: r, state } = play('b', months(5));
    saveGame(store, 1, r, { ...state, cashCents: state.cashCents + 999 }, 1);
    const l = loadGame(store, 1);
    expect(l.ok && l.status).toBe('snapshot-mismatch');
    expect(l.ok && l.state).toEqual(state);
    expect(l.ok && l.note).toBeTruthy();
  });

  it('keeps a run saved under other rules and marks it for migration', () => {
    const store = memoryStore();
    const { run: r, state } = play('c', months(3));
    saveGame(store, 1, { ...r, rulesVersion: RULES_VERSION + 1 }, state, 1);
    const l = loadGame(store, 1);
    expect(l.ok && l.status).toBe('needs-migration');
    expect(l.ok && l.save.run.actions.length).toBe(3);
  });

  it('reports a corrupt slot without throwing', () => {
    const store = memoryStore();
    store.set(slotKey(1), '{nope');
    expect(loadGame(store, 1)).toMatchObject({ ok: false, kind: 'corrupt' });
    expect(listSlots(store)[0]).toMatchObject({ kind: 'corrupt' });
  });
});

describe('autosave', () => {
  it('loses at most one month when the tab closes at any point', () => {
    for (let trial = 0; trial < 40; trial++) {
      const store = memoryStore();
      const actions: Action[] = [];
      let state = newGame('2015', `auto${trial}`);
      let seed = trial * 7919 + 13;
      const rand = (): number => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0), seed / 2 ** 32);
      const closeAt = Math.floor(rand() * 24 * 2);
      let step = 0;
      for (let m = 0; m < 24 && step <= closeAt; m++) {
        const decision: Action = { type: 'setPrice', priceCents: 300 + Math.floor(rand() * 200) };
        for (const a of [decision, { type: 'endMonth' } as Action]) {
          if (step++ > closeAt) break;
          const r = act(state, a);
          state = r.state;
          actions.push(...r.taken);
          if (a.type === 'endMonth') {
            saveAfterMonth(store, 1, run(`auto${trial}`, [...actions]), state, step);
          } else saveAfterDecision(store, 1, run(`auto${trial}`, [...actions]), state, step);
        }
      }
      const l = loadGame(store, 1);
      if (!l.ok) throw new Error('no save');
      expect(l.status).toBe('ok');
      expect(state.month - l.state.month).toBeLessThanOrEqual(1);
    }
  });

  it('autosaves after each of 24 months and the final load matches the replay', () => {
    const store = memoryStore();
    const actions: Action[] = [];
    let state = newGame('2015', 'full');
    for (let m = 0; m < 24; m++) {
      const r = act(state, { type: 'endMonth' });
      state = r.state;
      actions.push(...r.taken);
      saveAfterMonth(store, 2, run('full', [...actions]), state, m);
      const l = loadGame(store, 2);
      expect(l.ok && stateHash(l.state)).toBe(stateHash(replay(run('full', actions)).state));
    }
  });
});

describe('scrapbook', () => {
  it('addPairing is idempotent and sorted', () => {
    let b = emptyScrapbook();
    b = addPairing(addPairing(addPairing(b, 'x:b'), 'a:z'), 'x:b');
    expect(b.pairingsFound).toEqual(['a:z', 'x:b']);
    expect(addPairing(b, 'a:z')).toBe(b);
  });

  it('merge keeps everything', () => {
    const a = { ...addPairing(emptyScrapbook(), 'a:b'), runsFinished: 2, photos: [{ id: 'p1', month: 5, caption: 'one' }] };
    const b = { ...addPairing(emptyScrapbook(), 'c:d'), medals: ['m'], runsFinished: 1, photos: [{ id: 'p0', month: 2, caption: 'zero' }, { id: 'p1', month: 5, caption: 'one' }] };
    const m = mergeScrapbooks(a, b);
    expect(m.pairingsFound).toEqual(['a:b', 'c:d']);
    expect(m.medals).toEqual(['m']);
    expect(m.photos.map((p) => p.id)).toEqual(['p0', 'p1']);
    expect(m.runsFinished).toBe(2);
  });

  it('survives deleting a run', () => {
    const store = memoryStore();
    const g = play('d', months(2));
    saveGame(store, 1, g.run, g.state, 1);
    saveScrapbook(store, addPairing(emptyScrapbook(), 'chickenRice:kopiO'));
    deleteGame(store, 1);
    const sb = loadScrapbook(store);
    expect(sb.ok && sb.book.pairingsFound).toEqual(['chickenRice:kopiO']);
  });

  it('reports an unreadable scrapbook instead of resetting it', () => {
    const store = memoryStore();
    store.set('he.scrapbook', 'garbage');
    expect(loadScrapbook(store).ok).toBe(false);
  });
});

describe('migrations', () => {
  const g = play('e', months(4));
  const v0 = { saveVersion: 0, savedAt: 5, slot: 1, run: g.run, state: g.state };

  it('upgrades a version 0 envelope', () => {
    const store = memoryStore();
    store.set(slotKey(1), JSON.stringify(v0));
    const l = loadGame(store, 1);
    expect(l.ok && l.save.saveVersion).toBe(1);
    expect(l.ok && l.save.summary).toEqual({ month: g.state.month, cashCents: g.state.cashCents });
    expect(migrateEnvelope(v0).ok).toBe(true);
  });

  it('refuses a future version but keeps it', () => {
    const store = memoryStore();
    const future = JSON.stringify({ saveVersion: 99, whatever: true });
    store.set(slotKey(3), future);
    expect(loadGame(store, 3)).toMatchObject({ ok: false, kind: 'future' });
    expect(listSlots(store)[2]).toMatchObject({ kind: 'future' });
    expect(saveGame(store, 3, g.run, g.state, 1).ok).toBe(false);
    expect(store.data.get(slotKey(3))).toBe(future);
    expect(deleteGame(store, 3).ok).toBe(true);
  });
});

describe('export and import', () => {
  function filled(): ReturnType<typeof memoryStore> {
    const store = memoryStore();
    for (const s of [1, 2, 3] as Slot[]) {
      const g = play(`ex${s}`, months(s * 2));
      saveGame(store, s, g.run, g.state, s * 10);
    }
    saveScrapbook(store, { ...addPairing(emptyScrapbook(), 'chickenRice:kopiO'), medals: ['first-year'], photos: [{ id: 'ph', month: 3, caption: 'Crowd at noon — 大家好' }], runsFinished: 1 });
    return store;
  }

  it('round-trips all slots and the scrapbook', () => {
    const a = filled();
    const code = exportCode(a);
    if (!code.ok) throw new Error(code.error);
    expect(code.code.startsWith('HE1.')).toBe(true);
    const b = memoryStore();
    expect(importCode(b, code.code)).toEqual({ ok: true, slotsImported: 3 });
    for (const s of [1, 2, 3] as Slot[]) expect(b.data.get(slotKey(s))).toBe(a.data.get(slotKey(s)));
    expect(loadScrapbook(b)).toEqual(loadScrapbook(a));
  });

  it('merges the scrapbook and leaves slots the code does not hold', () => {
    const a = memoryStore();
    saveScrapbook(a, addPairing(emptyScrapbook(), 'x:y'));
    const code = exportCode(a);
    const b = filled();
    importCode(b, code.ok ? code.code : '');
    const sb = loadScrapbook(b);
    expect(sb.ok && sb.book.pairingsFound).toEqual(['chickenRice:kopiO', 'x:y']);
    expect(listSlots(b).every((i) => i.kind === 'ok')).toBe(true);
  });

  it('rejects damaged, wrong and oversized codes with a message', () => {
    const code = exportCode(filled());
    const text = code.ok ? code.code : '';
    const flipped = text.slice(0, 20) + (text[20] === 'A' ? 'B' : 'A') + text.slice(21);
    const store = memoryStore();
    for (const bad of [flipped, text.slice(0, -3), 'hello', '', 'HE1.', 'HE1.!!!.00000000', `HE1.${'A'.repeat(MAX_CODE_CHARS)}.00000000`]) {
      const r = importCode(store, bad);
      expect(r.ok).toBe(false);
      expect(!r.ok && r.error.length).toBeGreaterThan(5);
    }
    expect(store.data.size).toBe(0);
  });

  it('rejects a well-formed code with the wrong shape', () => {
    const bytes = new TextEncoder().encode(JSON.stringify({ format: 1, slots: [1, 2, 3], scrapbook: {} }));
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    const body = btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    expect(decodeCode(`HE1.${body}.${crc32(bytes)}`).ok).toBe(false);
  });

  it('computes a standard CRC-32', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe('cbf43926');
  });
});

describe('browser storage', () => {
  const throwing = {
    getItem: (): never => { throw new Error('denied'); },
    setItem: (): never => { throw new DOMException('full', 'QuotaExceededError'); },
    removeItem: (): never => { throw new Error('denied'); },
  };

  it('reports failures instead of throwing', () => {
    const store = storageStore(() => throwing);
    const g = play('f', months(1));
    expect(store.get('k')).toMatchObject({ ok: false });
    expect(store.set('k', 'v')).toMatchObject({ ok: false });
    expect(saveGame(store, 1, g.run, g.state, 1).ok).toBe(false);
    expect(loadGame(store, 1)).toMatchObject({ ok: false, kind: 'storage' });
    expect(listSlots(store)[0]).toMatchObject({ kind: 'storage' });
    expect(deleteGame(store, 1).ok).toBe(false);
    expect(exportCode(store).ok).toBe(false);
    expect(importCode(store, 'HE1.x').ok).toBe(false);
  });

  it('survives the storage global itself throwing', () => {
    const store = storageStore(() => { throw new Error('SecurityError'); });
    expect(store.get('k').ok).toBe(false);
    expect(localStorageStore().get('k').ok).toBe(false);
  });
});

describe('return screen', () => {
  const save = { state: { month: (2016 - 1965) * 12 + 2, cashCents: 1_234_000 } };
  it('says where the player left off and what is next', () => {
    expect(resumeLine(save, 'rent renewal in 2 months')).toBe('You left off in Mar 2016 with $12,340. Next: rent renewal in 2 months.');
    expect(resumeLine(save)).toBe('You left off in Mar 2016 with $12,340.');
  });
  it('handles debt and finished runs', () => {
    expect(resumeLine({ state: { ...save.state, cashCents: -5_000 } })).toContain('-$50');
    expect(resumeLine({ state: { ...save.state, finished: true } })).toContain('finished');
  });
  it('suggests a backup after one hour', () => {
    expect(shouldSuggestBackup(3_599_999)).toBe(false);
    expect(shouldSuggestBackup(3_600_000)).toBe(true);
  });
});

describe('saves from older rules', () => {
  it('migrate, keep playing, and reload to the same state', () => {
    const store = memoryStore();
    const { run: r, state } = play('old-rules', [{ type: 'setPrice', priceCents: 420 }, ...months(5)]);
    const old = { ...state, rulesVersion: RULES_VERSION - 1 } as GameState;
    const stripped = { ...old } as Record<string, unknown>;
    delete stripped.bests;
    expect(saveGame(store, 1, { ...r, rulesVersion: RULES_VERSION - 1 }, stripped as unknown as GameState, 1).ok).toBe(true);
    const first = loadGame(store, 1);
    if (!first.ok) throw new Error(first.error);
    expect(first.status).toBe('migrated');
    expect(first.state.month).toBe(state.month);
    expect(first.state.cashCents).toBe(state.cashCents);
    expect(first.state.bests).toBeDefined();
    const next = act(first.state, { type: 'endMonth' });
    const run2 = { ...first.save.run, actions: next.taken };
    expect(saveGame(store, 1, run2, next.state, 2).ok).toBe(true);
    const again = loadGame(store, 1);
    if (!again.ok) throw new Error(again.error);
    expect(again.status).toBe('ok');
    expect(stateHash(again.state)).toBe(stateHash(next.state));
  });
});
