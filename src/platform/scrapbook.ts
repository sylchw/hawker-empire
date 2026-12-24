import { SAVE_TEXT } from '../content/saveText';
import type { KeyValueStore } from './store';

export const SCRAPBOOK_KEY = 'he.scrapbook';
export const SCRAPBOOK_VERSION = 2;

export interface ScrapbookPhoto {
  readonly id: string;
  readonly month: number;
  readonly caption: string;
}

export interface Scrapbook {
  readonly version: number;
  readonly pairingsFound: readonly string[];
  readonly medals: readonly string[];
  readonly photos: readonly ScrapbookPhoto[];
  readonly runsFinished: number;
  /** History pages: sourced events lived through, by event id. */
  readonly pages: readonly string[];
  /** Regulars whose gift you received, by id. */
  readonly regulars: readonly string[];
  /** Ending titles reached, by id. */
  readonly endings: readonly string[];
  /** Looks chosen from those unlocked, by slot: sign, apron, cat. */
  readonly looks: Readonly<Record<string, string>>;
}

export const emptyScrapbook = (): Scrapbook => ({ version: SCRAPBOOK_VERSION, pairingsFound: [], medals: [], photos: [], runsFinished: 0, pages: [], regulars: [], endings: [], looks: {} });

/** Adds any new entries; idempotent. */
export function addEntries(book: Scrapbook, kind: 'pages' | 'regulars' | 'endings' | 'medals' | 'pairingsFound', ids: readonly string[]): Scrapbook {
  const fresh = ids.filter((id) => !book[kind].includes(id));
  return fresh.length === 0 ? book : { ...book, [kind]: sortedUnique([...book[kind], ...fresh]) };
}

export const chooseLook = (book: Scrapbook, slot: string, look: string | null): Scrapbook => {
  const looks = { ...book.looks };
  if (look === null) delete looks[slot];
  else looks[slot] = look;
  return { ...book, looks };
};

const sortedUnique = (items: readonly string[]): string[] => [...new Set(items)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

const sortPhotos = (photos: readonly ScrapbookPhoto[]): ScrapbookPhoto[] =>
  [...photos].sort((a, b) => a.month - b.month || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

/** Idempotent; id is `dish:side`. */
export function addPairing(book: Scrapbook, id: string): Scrapbook {
  return book.pairingsFound.includes(id) ? book : { ...book, pairingsFound: sortedUnique([...book.pairingsFound, id]) };
}

export function addMedal(book: Scrapbook, id: string): Scrapbook {
  return book.medals.includes(id) ? book : { ...book, medals: sortedUnique([...book.medals, id]) };
}

export function addPhoto(book: Scrapbook, photo: ScrapbookPhoto): Scrapbook {
  return book.photos.some((p) => p.id === photo.id) ? book : { ...book, photos: sortPhotos([...book.photos, photo]) };
}

export const finishRun = (book: Scrapbook): Scrapbook => ({ ...book, runsFinished: book.runsFinished + 1 });

/** Union of two scrapbooks; never loses an entry. */
export function mergeScrapbooks(a: Scrapbook, b: Scrapbook): Scrapbook {
  const photos = new Map<string, ScrapbookPhoto>();
  for (const p of [...a.photos, ...b.photos]) if (!photos.has(p.id)) photos.set(p.id, p);
  return {
    version: SCRAPBOOK_VERSION,
    pairingsFound: sortedUnique([...a.pairingsFound, ...b.pairingsFound]),
    medals: sortedUnique([...a.medals, ...b.medals]),
    photos: sortPhotos([...photos.values()]),
    runsFinished: Math.max(a.runsFinished, b.runsFinished),
    pages: sortedUnique([...a.pages, ...b.pages]),
    regulars: sortedUnique([...a.regulars, ...b.regulars]),
    endings: sortedUnique([...a.endings, ...b.endings]),
    looks: { ...b.looks, ...a.looks },
  };
}

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const isPhoto = (v: unknown): v is ScrapbookPhoto => {
  const p = v as Record<string, unknown> | null;
  return typeof p === 'object' && p !== null && typeof p['id'] === 'string' && Number.isSafeInteger(p['month']) && typeof p['caption'] === 'string';
};

/** Checks shape; returns null when the value is not a scrapbook. */
export function parseScrapbook(value: unknown): Scrapbook | null {
  const o = value as Record<string, unknown> | null;
  if (typeof o !== 'object' || o === null) return null;
  const runs = o['runsFinished'];
  const photos = o['photos'];
  const pairings = o['pairingsFound'];
  const medals = o['medals'];
  if ((o['version'] !== 1 && o['version'] !== SCRAPBOOK_VERSION) || !isStrings(pairings) || !isStrings(medals)) return null;
  if (!Array.isArray(photos) || !photos.every(isPhoto) || !Number.isSafeInteger(runs) || (runs as number) < 0) return null;
  // Version 1 scrapbooks gain empty pages, regulars, endings and looks.
  const list = (k: string): string[] => (isStrings(o[k]) ? sortedUnique(o[k] as string[]) : []);
  const looksIn = o['looks'];
  const looks: Record<string, string> = {};
  if (typeof looksIn === 'object' && looksIn !== null) for (const [k, v] of Object.entries(looksIn)) if (typeof v === 'string') looks[k] = v;
  return { version: SCRAPBOOK_VERSION, pairingsFound: sortedUnique(pairings), medals: sortedUnique(medals), photos: sortPhotos(photos), runsFinished: runs as number, pages: list('pages'), regulars: list('regulars'), endings: list('endings'), looks };
}

export type ScrapbookLoad = { readonly ok: true; readonly book: Scrapbook } | { readonly ok: false; readonly error: string };

/** A missing scrapbook is empty; an unreadable one is an error so it is never overwritten by accident. */
export function loadScrapbook(store: KeyValueStore): ScrapbookLoad {
  const read = store.get(SCRAPBOOK_KEY);
  if (!read.ok) return { ok: false, error: SAVE_TEXT.errors.storageUnavailable };
  if (read.value === null) return { ok: true, book: emptyScrapbook() };
  try {
    const book = parseScrapbook(JSON.parse(read.value));
    return book ? { ok: true, book } : { ok: false, error: SAVE_TEXT.errors.corrupt };
  } catch {
    return { ok: false, error: SAVE_TEXT.errors.corrupt };
  }
}

export function saveScrapbook(store: KeyValueStore, book: Scrapbook): { readonly ok: true } | { readonly ok: false; readonly error: string } {
  const r = store.set(SCRAPBOOK_KEY, JSON.stringify(book));
  return r.ok ? r : { ok: false, error: SAVE_TEXT.errors.storageFull };
}
