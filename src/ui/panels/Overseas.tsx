import { CITIES } from '../../content/overseas';
import { UI_TEXT } from '../../content/text';
import { currencyPct, overseasBlocker } from '../../sim/branches';
import { formatCash } from '../format';
import type { PanelProps } from './types';

const T = UI_TEXT.overseas;

/** Overseas cities: the ones open, with their own name and this year's exchange rate, and the ones you could open next. */
export function Overseas({ model, dispatch }: PanelProps) {
  const { state } = model;
  const sites = (state.branches ?? []).filter((b) => b.kind === 'overseas');
  const lines = state.lastReport?.sites ?? [];
  return (
    <section class="overseas" aria-label={T.heading}>
      <h3>{T.heading}</h3>
      <p>{T.about}</p>
      {sites.length > 0 && (
        <ul class="overseas-sites">
          {sites.map((b) => {
            const city = CITIES.find((c) => c.id === b.city)!;
            const line = lines.find((l) => l.centre === b.centre);
            const name = b.centre === city.centre ? city.name : T.suburb;
            return (
              <li key={b.centre}>
                <strong>{name}</strong>
                <span>{T.name.replace('{n}', String(b.localReputation ?? 0))}</span>
                <span>{T.rate.replace('{n}', String(currencyPct(state, city.id)))}</span>
                {line && <span>{T.profit.replace('{profit}', formatCash(line.profitCents))}</span>}
              </li>
            );
          })}
        </ul>
      )}
      <div class="overseas-open">
        {CITIES.filter((c) => !sites.some((b) => b.centre === c.centre)).map((c) => {
          const why = overseasBlocker(state, c.id);
          return (
            <div key={c.id} role="group" aria-label={c.name} class="overseas-city">
              <h4>
                {c.name}
                {c.longShot ? ` · ${T.longShot}` : ''}
              </h4>
              {why ? (
                <p class="effect">{(T.blockers[why] ?? why).replace('{cost}', formatCash(c.setupCents))}</p>
              ) : (
                <button type="button" class="action" onClick={() => dispatch({ type: 'openOverseas', city: c.id })}>
                  {T.open.replace('{cost}', formatCash(c.setupCents))}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
