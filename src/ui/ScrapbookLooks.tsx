import { useState } from 'preact/hooks';
import { LOOK_TEXT, LOOKS } from '../content/looks';
import { chooseLook, loadScrapbook, localStorageStore, saveScrapbook } from '../platform';
import { isUnlocked, scrapbookFillPct, unlockedLooks } from './looks';

/** How full the scrapbook is, and the looks it has unlocked. */
export function ScrapbookLooks() {
  const store = localStorageStore();
  const [book, setBook] = useState(() => {
    const b = loadScrapbook(store);
    return b.ok ? b.book : null;
  });
  if (!book) return null;
  const open = unlockedLooks(book);
  const toggle = (slot: string, id: string) => {
    const next = chooseLook(book, slot, book.looks[slot] === id ? null : id);
    if (saveScrapbook(store, next).ok) setBook(next);
  };
  return (
    <section class="title-looks" aria-label={LOOK_TEXT.looks}>
      <p>
        {LOOK_TEXT.fill.replace('{pct}', String(scrapbookFillPct(book)))} · {LOOK_TEXT.unlocked.replace('{n}', String(open.length))}
      </p>
      <ul>
        {LOOKS.map((l) => (
          <li key={l.id}>
            {isUnlocked(book, l) ? (
              <button type="button" aria-pressed={book.looks[l.slot] === l.id} onClick={() => toggle(l.slot, l.id)}>
                {l.name}
              </button>
            ) : (
              <span>
                {l.name}: {LOOK_TEXT.locked[l.needs.kind].replace('{n}', String(l.needs.count))}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
