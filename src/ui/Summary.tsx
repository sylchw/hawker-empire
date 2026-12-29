import { TWIST_TEXT } from '../content/twists';
import { useEffect, useRef } from 'preact/hooks';
import { text } from '../content/strings';
import { UI_TEXT } from '../content/text';
import { TRICKS } from '../content/tricks';
import type { GameState } from '../sim/state';
import { formatCash } from './format';
import { LEGACY_TEXT } from '../content/legacy';
import { legacyOf } from '../sim/legacy';
import { SUCCESSION_TEXT } from '../content/successors';
import { successionOf } from '../sim/succession';
import { yearOf } from '../sim/calendar';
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

function LegacyCard({ state }: { state: GameState }) {
  const l = legacyOf(state);
  return (
    <section class="legacy" aria-label={LEGACY_TEXT.heading}>
      <h3>{LEGACY_TEXT.titles[l.title]}</h3>
      <p>{LEGACY_TEXT.blurbs[l.title]}</p>
      {successionOf(state).successor && (
        <p class="summary-successor">{SUCCESSION_TEXT.current.replace('{who}', SUCCESSION_TEXT.kinds[successionOf(state).successor!].name).replace('{year}', String(yearOf(successionOf(state).since)))}</p>
      )}
      <p>
        <strong>{LEGACY_TEXT.score.replace('{score}', String(l.score))}</strong>
      </p>
      <ul class="summary-list">
        {(['wealth', 'name', 'heritage', 'people'] as const).map((k) => (
          <li key={k}>{LEGACY_TEXT.part.replace('{label}', LEGACY_TEXT.parts[k]).replace('{n}', String(l[k]))}</li>
        ))}
      </ul>
    </section>
  );
}

export function Summary({ state, onRestart, onKeepGoing }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus(), []);
  const miss = nearMiss(state.cashCents);
  const runOn = !state.closed && !state.finished;
  const tricks = state.tricks.owned.map((o) => text(TRICKS.find((t) => t.id === o.id)?.name ?? o.id));
  return (
    <div class="sheet-backdrop">
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="summary-title">
        <h2 id="summary-title">{state.closed ? T.closedTitle : state.finished ? T.endTitle : T.doneTitle}</h2>
        {state.twist && <p class="summary-twist">{TWIST_TEXT.notRanked}</p>}
        <p>{state.closed ? T.closedBody : state.finished ? T.endBody : T.doneBody}</p>
        <ul class="summary-list">
          <li>{fill(T.cash, { cash: formatCash(state.cashCents) })}</li>
          <li>{fill(T.bestMonth, { profit: formatCash(state.bests.profitCents) })}</li>
          <li>{fill(T.bestPlates, { plates: state.bests.plates.toLocaleString('en-SG') })}</li>
          <li>{fill(T.tickets, { n: String(state.tickets.finished) })}</li>
          <li>{fill(T.tricks, { list: tricks.length > 0 ? tricks.join(', ') : T.none })}</li>
        </ul>
        {!runOn && <LegacyCard state={state} />}
        <p>
          {state.cashCents < 0
            ? fill(T.nearlyEven, { gap: formatCash(-state.cashCents) })
            : fill(T.nearly, { gap: formatCash(miss.gapCents), goal: formatCash(miss.goalCents) })}
        </p>
        <div class="sheet-choices">
          {runOn && <button ref={button} type="button" class="sheet-choice" onClick={onKeepGoing}>{T.keepGoing}</button>}
          <button ref={runOn ? null : button} type="button" class="sheet-choice" onClick={onRestart}>{T.restart}</button>
        </div>
      </div>
    </div>
  );
}
