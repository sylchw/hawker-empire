import { useEffect, useRef } from 'preact/hooks';
import { UI_TEXT } from '../content/text';
import './sheet.css';

interface DecisionSheetProps {
  onChoose: (index: number) => void;
}

const { demoSheet } = UI_TEXT;

export function DecisionSheet({ onChoose }: DecisionSheetProps) {
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    sheet.current?.querySelector('button')?.focus();
    return () => opener?.focus();
  }, []);

  // A decision must be answered: no Escape or backdrop dismissal. Tab stays inside.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab' || !sheet.current) return;
    const items = sheet.current.querySelectorAll<HTMLElement>('button');
    const firstItem = items[0];
    const lastItem = items[items.length - 1];
    if (!firstItem || !lastItem) return;
    if (e.shiftKey && document.activeElement === firstItem) {
      e.preventDefault();
      lastItem.focus();
    } else if (!e.shiftKey && document.activeElement === lastItem) {
      e.preventDefault();
      firstItem.focus();
    }
  };

  return (
    <div class="sheet-backdrop">
      <div
        ref={sheet}
        class="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        aria-describedby="sheet-body"
        onKeyDown={onKeyDown}
      >
        <h2 id="sheet-title">{demoSheet.title}</h2>
        <p id="sheet-body">{demoSheet.body}</p>
        <div class="sheet-choices">
          {demoSheet.choices.map((label, i) => (
            <button
              type="button"
              key={label}
              class="sheet-choice"
              onClick={() => onChoose(i)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
