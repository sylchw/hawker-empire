import { RIVALS } from '../../content/centres';
import { text } from '../../content/strings';
import { UI_TEXT } from '../../content/text';
import { goingRateCents, rivalLine, rivalPriceCents } from '../../sim';
import { formatPrice } from '../format';
import { Books } from './Books';
import { Overseas } from './Overseas';
import './empire.css';
import type { PanelProps } from './types';

export function Empire({ model, dispatch, enqueue }: PanelProps) {
  const { state } = model;
  const going = goingRateCents(state.month);
  const step = UI_TEXT.empire.priceStepCents;
  const setPrice = (priceCents: number) => dispatch({ type: 'setPrice', priceCents });
  return (
    <>
      <Books model={model} dispatch={dispatch} enqueue={enqueue} />
      {state.kitchen && <Overseas model={model} dispatch={dispatch} enqueue={enqueue} />}
      <section aria-label={UI_TEXT.empire.rivals}>
        <h3>{UI_TEXT.empire.rivals}</h3>
        <ul class="rivals">
          {state.rivals.list.map((r) => {
            const closed = r.closedMonths > 0;
            return (
              <li key={r.id} class="rival">
                <p class="rival-head">
                  <strong>{text(RIVALS.find((x) => x.id === r.id)?.name ?? r.id)}</strong>
                  <span class="rival-price">{closed ? '—' : formatPrice(rivalPriceCents(r, going))}</span>
                </p>
                <p class="rival-mood">{rivalLine(r.mood, r, going)}</p>
              </li>
            );
          })}
        </ul>
      </section>
      <section class="price-box" aria-label={UI_TEXT.empire.priceAria}>
        <p class="price-line">
          <span>
            {UI_TEXT.empire.yourPrice} <strong>{formatPrice(state.priceCents)}</strong>
          </span>
          <span class="muted">
            {UI_TEXT.empire.goingRate} {formatPrice(going)}
          </span>
        </p>
        <div class="price-buttons">
          <button type="button" onClick={() => setPrice(Math.max(1, state.priceCents - step))}>
            {UI_TEXT.empire.cut}
          </button>
          <button type="button" onClick={() => setPrice(state.priceCents + step)}>
            {UI_TEXT.empire.raise}
          </button>
        </div>
      </section>
    </>
  );
}
