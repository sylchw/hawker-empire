import { useEffect, useRef } from 'preact/hooks';
import { UI_TEXT } from '../../content/text';
import type { RushSummary } from '../../sim/lunchRush';
import { formatCash } from '../format';
import '../sheet.css';

const T = UI_TEXT.rush;
const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');

export function RushResult({ summary, onClose, hasStaff }: { summary: RushSummary; onClose: () => void; hasStaff: boolean }) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus(), []);
  return (
    <div class="sheet-backdrop">
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rush-result-title">
        <h2 id="rush-result-title">{T.resultTitle}</h2>
        {summary.mode !== 'delegate' && summary.served === 0 ? (
          <p>{T.nobody}</p>
        ) : summary.mode === 'delegate' ? (
          <p>{fill(hasStaff ? T.staffResult : T.skippedResult, { pay: formatCash(summary.payCents) })}</p>
        ) : (
          <>
            <p>{fill(T.result, { served: String(summary.served), streak: String(summary.bestStreak), points: String(summary.points) })}</p>
            <p>
              <strong>{T.stars[summary.stars]}</strong>
              {summary.perfect && <strong> {T.perfect}</strong>}
            </p>
            {summary.special && <p>{UI_TEXT.specials[summary.special.outcome][summary.special.kind]}</p>}
            <p>{fill(T.pay, { pay: formatCash(summary.payCents) })}</p>
          </>
        )}
        <div class="sheet-choices">
          <button ref={button} type="button" class="sheet-choice" onClick={onClose}>{T.done}</button>
        </div>
      </div>
    </div>
  );
}
