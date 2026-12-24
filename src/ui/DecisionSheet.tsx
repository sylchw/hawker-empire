import { useEffect, useRef } from 'preact/hooks';
import type { Decision } from './decision';
import './sheet.css';

interface DecisionSheetProps {
  decision: Decision;
  onChoose: (choiceId: string) => void;
}

/** Choices with details, or more than three, stay in a column at every width. */
const stacked = (d: Decision): boolean => d.choices.length > 3 || d.choices.some((c) => c.detail);

export function DecisionSheet({ decision, onChoose }: DecisionSheetProps) {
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
        <h2 id="sheet-title">{decision.title}</h2>
        <p id="sheet-body">{decision.body}</p>
        {decision.note && (
          <aside class="sheet-note">
            <h3>{decision.note.heading}</h3>
            <p>{decision.note.text}</p>
          </aside>
        )}
        <div class={stacked(decision) ? 'sheet-choices stacked' : 'sheet-choices'}>
          {decision.choices.map((choice) => (
            <button
              type="button"
              key={choice.id}
              class="sheet-choice"
              onClick={() => onChoose(choice.id)}
            >
              {choice.detail ? (
                <>
                  <span class="choice-name">{choice.label}</span>
                  <span class="choice-detail">{choice.detail}</span>
                </>
              ) : (
                choice.label
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
