import { useEffect, useRef } from 'preact/hooks';
import { UI_TEXT } from '../../content/text';
import type { Decision } from '../decision';
import '../sheet.css';

const T = UI_TEXT.practice;
export const PRACTICE_ID = 'practice-rush';

export function practiceDecision(): Decision {
  return {
    id: PRACTICE_ID,
    title: T.title,
    body: T.body,
    choices: [
      { id: 'try', label: T.try },
      { id: 'skip', label: T.skip },
    ],
  };
}

export function PracticeResult({ served, streak, onClose }: { served: number; streak: number; onClose: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus(), []);
  return (
    <div class="sheet-backdrop">
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="practice-title">
        <h2 id="practice-title">{T.resultTitle}</h2>
        <p>{T.result.replace('{served}', String(served)).replace('{streak}', String(streak))}</p>
        <div class="sheet-choices">
          <button ref={button} type="button" class="sheet-choice" onClick={onClose}>
            {T.done}
          </button>
        </div>
      </div>
    </div>
  );
}
