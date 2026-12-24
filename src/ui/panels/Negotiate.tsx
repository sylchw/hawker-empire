import { useState } from 'preact/hooks';
import { text } from '../../content/strings';
import { NEGOTIATION, SUPPLIERS } from '../../content/suppliers';
import { UI_TEXT } from '../../content/text';
import { answerFor, contractWith, negotiationScore, supplierById, type Ask, type Volume } from '../../sim/supply';
import { formatDate } from '../format';
import type { PanelProps } from './types';

const T = UI_TEXT.supplies;

/** One screen: choose length, order size and one ask; the supplier accepts, counters or walks away. */
export function Negotiate({ model, dispatch }: PanelProps) {
  const { state } = model;
  const sup = state.supply;
  const [supplier, setSupplier] = useState(sup.main);
  const [months, setMonths] = useState<number>(12);
  const [volume, setVolume] = useState<Volume>('small');
  const [ask, setAsk] = useState<Ask>('price');
  const [said, setSaid] = useState<string | null>(null);
  const live = contractWith(state, sup.main);
  const name = (id: string) => text(supplierById(id).name);

  if (live) {
    return (
      <section class="negotiate" aria-label={T.negotiate}>
        <h3>{T.negotiate}</h3>
        {said && <p role="status">{said}</p>}
        <p>{T.contract.replace('{name}', name(live.supplier)).replace('{ask}', T.asks[live.ask]).replace('{date}', formatDate(live.endMonth))}</p>
        <p>{T.underContract}</p>
      </section>
    );
  }

  const propose = () => {
    dispatch({ type: 'negotiate', supplier, months, volume, ask });
  };
  const counter = sup.counter;
  return (
    <section class="negotiate" aria-label={T.negotiate}>
      <h3>{T.negotiate}</h3>
      <h4>{T.with}</h4>
      <div class="choices">
        {SUPPLIERS.map((s) => (
          <button type="button" key={s.id} aria-pressed={supplier === s.id} onClick={() => setSupplier(s.id)}>
            {text(s.name)}
          </button>
        ))}
      </div>
      <h4>{T.length}</h4>
      <div class="choices">
        {NEGOTIATION.lengths.map((n) => (
          <button type="button" key={n} aria-pressed={months === n} onClick={() => setMonths(n)}>
            {T.months.replace('{n}', String(n))}
          </button>
        ))}
      </div>
      <h4>{T.volume}</h4>
      <div class="choices">
        {NEGOTIATION.volumes.map((v) => (
          <button type="button" key={v} aria-pressed={volume === v} onClick={() => setVolume(v)}>
            {T.volumes[v]}
          </button>
        ))}
      </div>
      <h4>{T.ask}</h4>
      <div class="choices">
        {NEGOTIATION.asks.map((a) => (
          <button type="button" key={a} aria-pressed={ask === a} onClick={() => setAsk(a)}>
            {T.asks[a]}
          </button>
        ))}
      </div>
      {counter ? (
        <>
          <p role="status">{T.countered.replace('{name}', name(counter.supplier))}</p>
          <div class="choices">
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'answerCounter', accept: true });
                setSaid(T.accepted.replace('{name}', name(counter.supplier)).replace('{date}', formatDate(counter.endMonth)));
              }}
            >
              {T.takeCounter}
            </button>
            <button type="button" onClick={() => dispatch({ type: 'answerCounter', accept: false })}>
              {T.walkAway}
            </button>
          </div>
        </>
      ) : (
        <>
          {said && <p role="status">{said}</p>}
          <button
            type="button"
            class="propose"
            onClick={() => {
              const answer = answerFor(negotiationScore(state, { supplier, months, volume, ask }));
              propose();
              if (answer === 'accept') setSaid(T.accepted.replace('{name}', name(supplier)).replace('{date}', formatDate(state.month + months)));
              else if (answer === 'walk') setSaid(T.walked.replace('{name}', name(supplier)));
              else setSaid(null);
            }}
          >
            {T.propose}
          </button>
        </>
      )}
    </section>
  );
}
