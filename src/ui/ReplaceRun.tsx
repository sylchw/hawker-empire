import { useEffect, useRef } from 'preact/hooks';
import { UI_TEXT } from '../content/text';
import type { GameState } from '../sim/state';
import { formatCash, formatDate } from './format';
import './sheet.css';

const T = UI_TEXT.replaceRun;

interface Props {
  readonly state: GameState;
  readonly onKeep: () => void;
  readonly onReplace: () => void;
}

export function ReplaceRun({ state, onKeep, onReplace }: Props) {
  const keep = useRef<HTMLButtonElement>(null);
  useEffect(() => keep.current?.focus(), []);
  const body = T.body.replace('{date}', formatDate(state.month)).replace('{cash}', formatCash(state.cashCents));
  return (
    <div class="sheet-backdrop">
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="replace-title" aria-describedby="replace-body">
        <h2 id="replace-title">{T.title}</h2>
        <p id="replace-body">{body}</p>
        <div class="sheet-choices">
          <button ref={keep} type="button" class="sheet-choice primary" onClick={onKeep}>
            {T.keep}
          </button>
          <button type="button" class="sheet-choice" onClick={onReplace}>
            {T.replace}
          </button>
        </div>
      </div>
    </div>
  );
}
