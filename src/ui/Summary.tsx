import { useEffect, useRef } from 'preact/hooks';
import { text } from '../content/strings';
import { UI_TEXT } from '../content/text';
import { TRICKS } from '../content/tricks';
import type { GameState } from '../sim/state';
import { formatCash } from './format';
import './sheet.css';

const T = UI_TEXT.summary;
const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');
const STEP = 1_000_000;

/** The next round $10,000 above current cash, so the near miss is always true. */
export function nearMiss(cashCents: number): { gapCents: number; goalCents: number } {
  const goal = (Math.floor(Math.max(0, cashCents) / STEP) + 1) * STEP;
  return { gapCents: goal - Math.max(0, cashCents), goalCents: goal };
}

interface Props {
  readonly state: GameState;
  readonly onRestart: () => void;
  readonly onKeepGoing: () => void;
}

export function Summary({ state, onRestart, onKeepGoing }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus(), []);
  const miss = nearMiss(state.cashCents);
  const tricks = state.tricks.owned.map((o) => text(TRICKS.find((t) => t.id === o.id)?.name ?? o.id));
  return (
    <div class="sheet-backdrop">
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="summary-title">
        <h2 id="summary-title">{state.closed ? T.closedTitle : T.doneTitle}</h2>
        <p>{state.closed ? T.closedBody : T.doneBody}</p>
        <ul class="summary-list">
          <li>{fill(T.cash, { cash: formatCash(state.cashCents) })}</li>
          <li>{fill(T.bestMonth, { profit: formatCash(state.bests.profitCents) })}</li>
          <li>{fill(T.bestPlates, { plates: state.bests.plates.toLocaleString('en-SG') })}</li>
          <li>{fill(T.tickets, { n: String(state.tickets.finished) })}</li>
          <li>{fill(T.tricks, { list: tricks.length > 0 ? tricks.join(', ') : T.none })}</li>
        </ul>
        {!state.closed && (
          <p>
            {state.cashCents < 0
              ? fill(T.nearlyEven, { gap: formatCash(-state.cashCents) })
              : fill(T.nearly, { gap: formatCash(miss.gapCents), goal: formatCash(miss.goalCents) })}
          </p>
        )}
        <div class="sheet-choices">
          <button ref={button} type="button" class="sheet-choice" onClick={onRestart}>{T.restart}</button>
          {!state.closed && <button type="button" class="sheet-choice" onClick={onKeepGoing}>{T.keepGoing}</button>}
        </div>
      </div>
    </div>
  );
}
