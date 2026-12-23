import { text } from '../../content/strings';
import { UI_TEXT } from '../../content/text';
import { TRICK_RULES } from '../../content/tricks';
import { thresholdFor } from '../../sim';
import { trickText } from '../trickDecision';
import type { PanelProps } from './types';
import './tricks.css';

const T = UI_TEXT.tricks;

export function TricksPanel({ model }: PanelProps) {
  const { state } = model;
  const owned = state.tricks.owned;
  const need = thresholdFor(state.tricks.offers);
  const have = Math.min(state.knowHow, need);
  return (
    <section class="tricks" aria-label={T.heading}>
      <h3>{T.heading}</h3>
      <p class="tricks-bar">
        <span>
          {T.bar}: {have} / {need}
        </span>
        <progress value={have} max={need} aria-label={T.bar} />
      </p>
      <p class="tricks-slots">{T.slots(owned.length, TRICK_RULES.slots)}</p>
      {owned.length === 0 ? (
        <p>{T.none}</p>
      ) : (
        <ul>
          {owned.map((o) => (
            <li key={o.id}>
              <strong>{text(`trick.${o.id}.name`)}</strong> <span class="tricks-level">{T.level(o.level)}</span>
              <span class="tricks-text">{trickText(o.id, o.level)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
