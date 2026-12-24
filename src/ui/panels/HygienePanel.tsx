import { HYGIENE, type Cleaning } from '../../content/hygiene';
import { UI_TEXT } from '../../content/text';
import { monthIndex } from '../../sim/calendar';
import { pointsInWindow, shownGrade, trackAverage } from '../../sim/hygiene';
import type { PanelProps } from './types';
import './offer.css';

const T = UI_TEXT.hygiene;
const ORDER = Object.keys(HYGIENE.cleaning) as Cleaning[];

export function HygienePanel({ model, dispatch }: PanelProps) {
  const { state } = model;
  if (!state.stall) return null;
  const h = state.hygiene;
  const grade = shownGrade(h, state.month);
  return (
    <section class="offer-panel hygiene" aria-label={T.heading}>
      <h3>{T.heading}</h3>
      <p>
        {grade && <strong>{T.grade.replace('{grade}', grade)} · </strong>}
        {T.level.replace('{level}', String(h.level))}
      </p>
      {grade && (
        <p>
          {state.month >= monthIndex(HYGIENE.trackRecordFrom.year, HYGIENE.trackRecordFrom.month)
            ? T.track.replace('{average}', String(trackAverage(h)))
            : T.yearly}
        </p>
      )}
      <p>{T.points.replace('{points}', String(pointsInWindow(h, state.month)))}</p>
      <h4>{T.cleaning}</h4>
      <div class="choices">
        {ORDER.map((c) => (
          <button type="button" key={c} aria-pressed={h.cleaning === c} onClick={() => dispatch({ type: 'setCleaning', cleaning: c })}>
            {T.cleaningNames[c]}
          </button>
        ))}
      </div>
      <p class="effect">{T.cleaningCost[h.cleaning]}</p>
      <div class="choices">
        <button type="button" disabled={h.equipment} onClick={() => dispatch({ type: 'buyHygieneEquipment' })}>
          {h.equipment ? `${T.equipment} · ${T.owned}` : T.equipment}
        </button>
        <button type="button" disabled={h.course} onClick={() => dispatch({ type: 'hygieneCourse' })}>
          {h.course ? `${T.course} · ${T.owned}` : T.course}
        </button>
      </div>
    </section>
  );
}
