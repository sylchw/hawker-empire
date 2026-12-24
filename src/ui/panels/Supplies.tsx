import { text } from '../../content/strings';
import { SUPPLIERS } from '../../content/suppliers';
import { UI_TEXT } from '../../content/text';
import { inShortage, reliabilityPct } from '../../sim/supply';
import { demoDecision } from '../demoDecisions';
import { Negotiate } from './Negotiate';
import type { PanelProps } from './types';
import './offer.css';

const T = UI_TEXT.supplies;
const devSheets = () => new URLSearchParams(window.location.search).has('sheet');

export function Supplies({ model, dispatch, enqueue }: PanelProps) {
  const { state } = model;
  const sup = state.supply;
  return (
    <div class="offer-panel">
      <p>{T.intro}</p>
      {inShortage(state) && <p class="report-warning">{T.shortage}</p>}
      {SUPPLIERS.map((s) => {
        const main = sup.main === s.id;
        const backup = sup.backup === s.id;
        return (
          <section key={s.id} aria-label={text(s.name)} class="supplier">
            <h3>
              {text(s.name)}
              {main ? ` · ${T.main}` : backup ? ` · ${T.backup}` : ''}
            </h3>
            <p>
              {T.price.replace('{pct}', String(s.pricePct))} · {T.quality.replace('{pct}', String(s.qualityPct))}
            </p>
            <p>{T.reliability.replace('{pct}', String(reliabilityPct(state, s.id)))}</p>
            <p>{T.relationship.replace('{n}', String(sup.relationship[s.id] ?? 0))}</p>
            <div class="choices">
              <button type="button" aria-pressed={main} onClick={() => dispatch({ type: 'setSupplier', id: s.id })}>
                {T.useMain}
              </button>
              {!main && (
                <button type="button" aria-pressed={backup} onClick={() => dispatch({ type: 'setBackup', id: backup ? null : s.id })}>
                  {backup ? T.dropBackup : T.keepBackup}
                </button>
              )}
            </div>
          </section>
        );
      })}
      <Negotiate model={model} dispatch={dispatch} enqueue={enqueue} />
      {devSheets() && (
        <button type="button" class="dev-button" onClick={() => enqueue([demoDecision()])}>
          {UI_TEXT.openDemoSheet}
        </button>
      )}
    </div>
  );
}
