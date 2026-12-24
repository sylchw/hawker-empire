import { CENTRES } from '../../content/centres';
import { OFFER, OFFER_TEXT, PORTIONS, QUALITIES, STORAGES } from '../../content/offer';
import { DELIVERY } from '../../content/delivery';
import { canBeHalal, dishRateCents, halalMonthlyCents, monthIndex, yearOf } from '../../sim';
import { dollarsOf, portionLine, qualityLine, storageLine } from '../offerText';
import type { PanelProps } from './types';
import './offer.css';

export function Stall({ model, dispatch }: PanelProps) {
  const { state } = model;
  const crowd = CENTRES.find((c) => c.id === state.stall?.centre)?.crowd ?? 'mixed';
  const rate = dishRateCents(state.month, state.stall?.dish ?? 'chickenRice');
  const step = (dir: 1 | -1) => dispatch({ type: 'setPrice', priceCents: Math.max(OFFER.priceStepCents, state.priceCents + dir * OFFER.priceStepCents) });
  return (
    <div class="offer-panel">
      <section aria-label={OFFER_TEXT.heading.price}>
        <h3>{OFFER_TEXT.heading.price}</h3>
        <div class="stepper">
          <button type="button" aria-label={OFFER_TEXT.lower} onClick={() => step(-1)}>−</button>
          <output aria-live="polite">{dollarsOf(state.priceCents)}</output>
          <button type="button" aria-label={OFFER_TEXT.raise} onClick={() => step(1)}>+</button>
          <span class="rate">{OFFER_TEXT.goingRate} {dollarsOf(rate)}</span>
        </div>
      </section>
      <section aria-label={OFFER_TEXT.heading.portion}>
        <h3>{OFFER_TEXT.heading.portion}</h3>
        <div class="choices">
          {PORTIONS.map((p) => (
            <button type="button" key={p} aria-pressed={state.offer.portion === p} onClick={() => dispatch({ type: 'setPortion', portion: p })}>
              {OFFER_TEXT.short.portion[p]}
            </button>
          ))}
        </div>
        <p class="effect" aria-live="polite">{portionLine(state.month, crowd, state.offer.portion)}</p>
      </section>
      <section aria-label={OFFER_TEXT.heading.quality}>
        <h3>{OFFER_TEXT.heading.quality}</h3>
        <div class="choices">
          {QUALITIES.map((q) => (
            <button type="button" key={q} aria-pressed={state.offer.quality === q} onClick={() => dispatch({ type: 'setQuality', quality: q })}>
              {OFFER_TEXT.short.quality[q]}
            </button>
          ))}
        </div>
        <p class="effect" aria-live="polite">{qualityLine(state.month, crowd, state.offer.quality)}</p>
      </section>
      <section aria-label={OFFER_TEXT.heading.storage}>
        <h3>{OFFER_TEXT.heading.storage}</h3>
        <div class="choices">
          {STORAGES.map((x) => (
            <button type="button" key={x} aria-pressed={(state.offer.storage ?? 'fresh') === x} onClick={() => dispatch({ type: 'setStorage', storage: x })}>
              {OFFER_TEXT.short.storage[x]}
            </button>
          ))}
        </div>
        <p class="effect" aria-live="polite">{storageLine(state.month, crowd, state.offer.storage ?? 'fresh')}</p>
      </section>
      {state.stall && (
        <section aria-label={OFFER_TEXT.payment.heading}>
          <h3>{OFFER_TEXT.payment.heading}</h3>
          {yearOf(state.month) >= DELIVERY.fromYear ? (
            <>
              <p>{OFFER_TEXT.payment.deliveryAbout}</p>
              <button type="button" class="action" aria-pressed={state.delivery} onClick={() => dispatch({ type: 'setDelivery', on: !state.delivery })}>
                {OFFER_TEXT.payment.delivery}
              </button>
            </>
          ) : (
            <p>{OFFER_TEXT.payment.deliveryNotYet}</p>
          )}
          {state.cashless ? (
            <p>{OFFER_TEXT.payment.cashlessOn}</p>
          ) : state.month >= monthIndex(DELIVERY.cashlessFrom.year, DELIVERY.cashlessFrom.month) ? (
            <button type="button" class="action" onClick={() => dispatch({ type: 'goCashless' })}>
              {OFFER_TEXT.payment.cashless}
            </button>
          ) : (
            <p>{OFFER_TEXT.payment.cashlessNotYet}</p>
          )}
        </section>
      )}
      {state.stall && (
        <section aria-label={OFFER_TEXT.heading.halal}>
          <h3>{OFFER_TEXT.heading.halal}</h3>
          {canBeHalal(state.stall.dish) ? (
            <>
              <p>{state.halal ? OFFER_TEXT.halal.on : OFFER_TEXT.halal.about.replace('{cost}', dollarsOf(halalMonthlyCents(yearOf(state.month))))}</p>
              <button type="button" class="action" aria-pressed={state.halal} onClick={() => dispatch({ type: 'setHalal', on: !state.halal })}>
                {state.halal ? OFFER_TEXT.halal.drop : OFFER_TEXT.halal.get}
              </button>
            </>
          ) : (
            <p>{OFFER_TEXT.halal.no}</p>
          )}
        </section>
      )}
    </div>
  );
}
