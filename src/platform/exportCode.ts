import { SAVE_TEXT } from '../content/saveText';
import { loadScrapbook, mergeScrapbooks, parseScrapbook, saveScrapbook, type Scrapbook } from './scrapbook';
import { isSlot, parseEnvelope, SLOTS, slotKey } from './save';
import type { KeyValueStore } from './store';

export const CODE_PREFIX = 'HE1.';
export const MAX_CODE_CHARS = 256 * 1024;

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes: Uint8Array): string {
  let c = 0xffffffff;
  for (const b of bytes) c = (CRC_TABLE[(c ^ b) & 0xff] as number) ^ (c >>> 8);
  return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

export function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export function fromBase64Url(text: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) return null;
  try {
    const bin = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
    return Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  } catch {
    return null;
  }
}

interface Payload {
  readonly format: number;
  readonly slots: readonly (unknown | null)[];
  readonly scrapbook: Scrapbook;
}

export type ExportResult = { readonly ok: true; readonly code: string } | { readonly ok: false; readonly error: string };

export function encodeCode(payload: Payload): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  return `${CODE_PREFIX}${toBase64Url(bytes)}.${crc32(bytes)}`;
}

/** One string holding all three slots and the scrapbook. */
export function exportCode(store: KeyValueStore): ExportResult {
  const slots: unknown[] = [];
  for (const slot of SLOTS) {
    const read = store.get(slotKey(slot));
    if (!read.ok) return { ok: false, error: SAVE_TEXT.errors.storageUnavailable };
    try {
      slots.push(read.value === null ? null : JSON.parse(read.value));
    } catch {
      slots.push(null);
    }
  }
  const book = loadScrapbook(store);
  if (!book.ok) return book;
  return { ok: true, code: encodeCode({ format: 1, slots, scrapbook: book.book }) };
}

export type DecodeResult = { readonly ok: true; readonly slots: readonly unknown[]; readonly scrapbook: Scrapbook } | { readonly ok: false; readonly error: string };

/** Checks size, prefix, checksum and shape. Never throws. */
export function decodeCode(input: string): DecodeResult {
  const code = input.trim();
  if (code.length > MAX_CODE_CHARS) return { ok: false, error: SAVE_TEXT.errors.codeTooBig };
  if (!code.startsWith(CODE_PREFIX)) return { ok: false, error: SAVE_TEXT.errors.codeFormat };
  const parts = code.slice(CODE_PREFIX.length).split('.');
  const [body, sum] = parts;
  if (parts.length !== 2 || body === undefined || sum === undefined) return { ok: false, error: SAVE_TEXT.errors.codeFormat };
  const bytes = fromBase64Url(body);
  if (!bytes) return { ok: false, error: SAVE_TEXT.errors.codeFormat };
  if (crc32(bytes) !== sum) return { ok: false, error: SAVE_TEXT.errors.codeChecksum };
  try {
    const p = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as Partial<Payload> | null;
    const book = p ? parseScrapbook(p.scrapbook) : null;
    if (!p || p.format !== 1 || !Array.isArray(p.slots) || p.slots.length !== SLOTS.length || !book) return { ok: false, error: SAVE_TEXT.errors.codeShape };
    for (const s of p.slots) {
      if (s === null) continue;
      const r = parseEnvelope(s);
      if (!r.ok && r.kind !== 'future') return { ok: false, error: SAVE_TEXT.errors.codeShape };
    }
    return { ok: true, slots: p.slots, scrapbook: book };
  } catch {
    return { ok: false, error: SAVE_TEXT.errors.codeShape };
  }
}

export type ImportResult = { readonly ok: true; readonly slotsImported: number } | { readonly ok: false; readonly error: string };

/** Overwrites the slots the code holds, leaves the others, and merges the scrapbook. */
export function importCode(store: KeyValueStore, input: string): ImportResult {
  const d = decodeCode(input);
  if (!d.ok) return d;
  const current = loadScrapbook(store);
  if (!current.ok) return current;
  let imported = 0;
  for (const [i, slot] of d.slots.entries()) {
    const n = i + 1;
    if (slot === null || !isSlot(n)) continue;
    const r = store.set(slotKey(n), JSON.stringify({ ...(slot as object), slot: n }));
    if (!r.ok) return { ok: false, error: SAVE_TEXT.errors.storageFull };
    imported++;
  }
  const s = saveScrapbook(store, mergeScrapbooks(current.book, d.scrapbook));
  return s.ok ? { ok: true, slotsImported: imported } : s;
}
