export type StoreResult = { readonly ok: true } | { readonly ok: false; readonly error: string };
export type StoreRead = { readonly ok: true; readonly value: string | null } | { readonly ok: false; readonly error: string };

export interface KeyValueStore {
  get(key: string): StoreRead;
  set(key: string, value: string): StoreResult;
  remove(key: string): StoreResult;
}

/** The slice of the browser Storage API the game uses. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** Wraps a Storage; every failure becomes a result, never a throw. */
export function storageStore(open: () => StorageLike): KeyValueStore {
  const guard = <T extends StoreResult | StoreRead>(fn: (s: StorageLike) => T, fail: (error: string) => T): T => {
    try {
      return fn(open());
    } catch (e) {
      return fail(message(e));
    }
  };
  return {
    get: (key) => guard<StoreRead>((s) => ({ ok: true, value: s.getItem(key) }), (error) => ({ ok: false, error })),
    set: (key, value) => guard<StoreResult>((s) => (s.setItem(key, value), { ok: true }), (error) => ({ ok: false, error })),
    remove: (key) => guard<StoreResult>((s) => (s.removeItem(key), { ok: true }), (error) => ({ ok: false, error })),
  };
}

/** The browser's localStorage; reading the global itself can throw when storage is blocked. */
export function localStorageStore(): KeyValueStore {
  return storageStore(() => globalThis.localStorage);
}

export function memoryStore(): KeyValueStore & { readonly data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    get: (key) => ({ ok: true, value: data.get(key) ?? null }),
    set: (key, value) => (data.set(key, value), { ok: true }),
    remove: (key) => (data.delete(key), { ok: true }),
  };
}
