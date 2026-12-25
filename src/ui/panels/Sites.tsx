import { useState } from 'preact/hooks';
import { CENTRES } from '../../content/centres';
import { DISHES } from '../../content/dishes';
import { text } from '../../content/strings';
import { UI_TEXT } from '../../content/text';
import { setupCostCents } from '../../sim/bidding';
import { outletBlocker, secondStallBlocker, stageOf, unitBlocker } from '../../sim/branches';
import { KITCHEN, OUTLETS } from '../../content/growth';
import { kitchenBlocker, kitchenCostCents } from '../../sim/kitchen';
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
        {site > 0 && (
          <button type="button" class="action" onClick={() => dispatch({ type: 'closeSite', centre: state.branches[site - 1]!.centre })}>
            {T.close.replace('{centre}', centreName(state.branches[site - 1]!.centre))}
          </button>
        )}
        <h3>{T.units}</h3>
        <p>{T.unitAbout}</p>
        <div class="choices">
          {CENTRES.filter((c) => (c.kind === 'coffeeShop' || c.kind === 'foodCourt') && !state.branches.some((b) => b.centre === c.id)).map((c) => {
            const why = unitBlocker(state, c.id);
            return (
              <button type="button" key={c.id} disabled={why !== null} title={why ? T.blockers[why] : undefined} onClick={() => dispatch({ type: 'openUnit', centre: c.id, dish: state.stall!.dish })}>
                {T.openUnit.replace('{centre}', text(c.name)).replace('{cost}', formatCash(setupCostCents(state.month)))}
              </button>
            );
          })}
        </div>
        <h3>{T.kitchen}</h3>
        {state.kitchen ? (
          <>
            <h4>{T.share}</h4>
            <div class="choices" role="group" aria-label={T.share}>
              {KITCHEN.shares.map((p) => (
                <button type="button" key={p} aria-pressed={state.kitchen!.sharePct === p} onClick={() => dispatch({ type: 'setKitchenShare', sharePct: p })}>
                  {T.shareNames[p]}
                </button>
              ))}
            </div>
            <p class="effect">{state.kitchen.tasteGap > 0 ? T.tasteGap.replace('{n}', String(state.kitchen.tasteGap)) : T.tasteSame}</p>
          </>
        ) : (
          <>
            <p>{T.kitchenAbout.replace('{setup}', formatCash(KITCHEN.setupCents)).replace('{monthly}', formatCash(kitchenCostCents({ ...state, kitchen: { sharePct: 0, tasteGap: 0 } })))}</p>
            {kitchenBlocker(state) === null ? (
              <button type="button" class="action" onClick={() => dispatch({ type: 'openKitchen' })}>
                {T.openKitchen}
              </button>
            ) : (
              <p>{T.kitchenNeeds.replace('{setup}', formatCash(KITCHEN.setupCents))}</p>
            )}
          </>
        )}
        <h3>{T.outlets}</h3>
        <p>{T.outletAbout.replace('{setup}', formatCash(OUTLETS.setupCents)).replace('{fee}', formatCash(OUTLETS.franchiseFeeCents)).replace('{royalty}', String(OUTLETS.royaltyPct))}</p>
        {CENTRES.filter((c) => c.kind === 'outlet' && !state.branches.some((b) => b.centre === c.id)).map((c) => {
          const own = outletBlocker(state, c.id, false);
          const fr = outletBlocker(state, c.id, true);
          return (
            <div key={c.id} class="outlet" role="group" aria-label={text(c.name)}>
              <h4>{text(c.name)}</h4>
              {fr && fr !== 'not-enough-cash' ? (
                <p class="effect">{T.blockers[fr] ?? fr}</p>
              ) : (
                <div class="choices">
                  <button type="button" disabled={own !== null} onClick={() => dispatch({ type: 'openOutlet', centre: c.id, franchise: false })}>
                    {T.runIt}
                  </button>
                  <button type="button" onClick={() => dispatch({ type: 'openOutlet', centre: c.id, franchise: true })}>
                    {T.franchiseIt}
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {stageOf(state) >= 4 && (
          <fieldset class="orders">
            <legend>{T.orders}</legend>
            <label>
              <input type="checkbox" checked={state.orders.rushToStaff} onChange={() => dispatch({ type: 'setOrders', orders: { ...state.orders, rushToStaff: !state.orders.rushToStaff } })} />
              {T.ordersRush}
            </label>
            <label>
              <input type="checkbox" checked={state.orders.cardsToManager} onChange={() => dispatch({ type: 'setOrders', orders: { ...state.orders, cardsToManager: !state.orders.cardsToManager } })} />
              {T.ordersCards}
            </label>
          </fieldset>
        )}
      </section>
    );
  }
  const blocker = secondStallBlocker(state);
  const cost = formatCash(setupCostCents(state.month));
  const others = CENTRES.filter((c) => !c.kind && c.id !== state.stall!.centre && c.id !== 'quietNewTown');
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
