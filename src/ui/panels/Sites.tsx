import { useState } from 'preact/hooks';
import { CENTRES } from '../../content/centres';
import { DISHES } from '../../content/dishes';
import { text } from '../../content/strings';
import { UI_TEXT } from '../../content/text';
import { setupCostCents } from '../../sim/bidding';
import { secondStallBlocker } from '../../sim/branches';
import { formatCash } from '../format';
import type { PanelProps } from './types';

const T = UI_TEXT.sites;
const centreName = (id: string) => text(CENTRES.find((c) => c.id === id)?.name ?? id);

/** The site switcher, and the second stall once it can open. */
export function Sites({ model, dispatch }: PanelProps) {
  const { state } = model;
  const [site, setSite] = useState(0);
  const [dish, setDish] = useState<string | null>(null);
  const sites = state.lastReport?.sites;
  if (!state.stall || state.stall.fair) return null;
  if ((state.branches ?? []).length > 0) {
    const shown = sites?.[Math.min(site, sites.length - 1)];
    return (
      <section class="offer-panel sites" aria-label={T.heading}>
        <h3>{T.heading}</h3>
        <div class="choices" role="group" aria-label={T.heading}>
          {[state.stall.centre, ...state.branches.map((b) => b.centre)].map((c, i) => (
            <button type="button" key={c + i} aria-pressed={site === i} onClick={() => setSite(i)}>
              {i === 0 ? T.home : centreName(c)}
            </button>
          ))}
        </div>
        {!shown && <p>{T.firstMonth}</p>}
        {shown && <p>{T.line.replace('{plates}', shown.plates.toLocaleString('en-SG')).replace('{profit}', formatCash(shown.profitCents))}</p>}
        {site > 0 && <p class="effect">{T.away}</p>}
      </section>
    );
  }
  const blocker = secondStallBlocker(state);
  const cost = formatCash(setupCostCents(state.month));
  const others = CENTRES.filter((c) => c.id !== state.stall!.centre && c.id !== 'quietNewTown');
  return (
    <section class="offer-panel sites" aria-label={T.open}>
      <h3>{T.open}</h3>
      {blocker ? (
        <p>{(T.blockers[blocker] ?? blocker).replace('{cost}', cost)}</p>
      ) : (
        <>
          <p>{T.cost.replace('{cost}', cost)}</p>
          <label class="site-dish">
            {T.dish}
            <select value={dish ?? state.stall.dish} onChange={(e) => setDish((e.target as HTMLSelectElement).value)}>
              {DISHES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id === state.stall!.dish ? `${text(d.name)} (${T.sameDish})` : text(d.name)}
                </option>
              ))}
            </select>
          </label>
          <div class="choices">
            {others.map((c) => (
              <button type="button" key={c.id} onClick={() => dispatch({ type: 'openSecondStall', centre: c.id, dish: dish ?? state.stall!.dish })}>
                {T.openAt.replace('{centre}', text(c.name))}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
