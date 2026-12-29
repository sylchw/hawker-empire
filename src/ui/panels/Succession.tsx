import { useState } from 'preact/hooks';
import { SUCCESSION, SUCCESSION_TEXT as T, SUCCESSORS } from '../../content/successors';
import { text } from '../../content/strings';
import { TRICKS } from '../../content/tricks';
import { yearOf } from '../../sim/calendar';
import { prepareBlocker, prepareCostCents, successionOf, tiredPct, yearsInCharge } from '../../sim/succession';
import { formatCash } from '../format';
import type { PanelProps } from './types';

const trickName = (id: string) => text(TRICKS.find((t) => t.id === id)!.name);

/** Who runs the stall, how tired they are, and preparing someone to take over. */
export function Succession({ model, dispatch }: PanelProps) {
  const { state } = model;
  const now = successionOf(state);
  const [keep, setKeep] = useState<string[]>([]);
  if (!state.stall || state.stall.fair) return null;
  if (!now.successor && !now.preparing && yearsInCharge(state) < SUCCESSION.prepareAfterYears - 2) return null;
  const tired = tiredPct(state);
  const p = now.preparing;
  const ready = p !== null && state.month >= p.readyMonth;
  return (
    <section aria-label={T.heading}>
      <h3>{T.heading}</h3>
      <p>{T.about}</p>
      {now.successor && <p>{T.current.replace('{who}', T.kinds[now.successor].name).replace('{year}', String(yearOf(now.since)))}</p>}
      {tired > 0 && <p class="wage">{T.tired.replace('{n}', String(tired))}</p>}
      {p && !ready && <p>{T.preparing.replace('{who}', T.kinds[p.kind].name).replace('{n}', String(p.readyMonth - state.month))}</p>}
      {p && ready && (
        <div role="group" aria-label={T.handOver}>
          <p>{T.ready.replace('{who}', T.kinds[p.kind].name)}</p>
          {state.tricks.owned.map((o) => (
            <label key={o.id}>
              <input
                type="checkbox"
                checked={keep.includes(o.id)}
                disabled={!keep.includes(o.id) && keep.length >= SUCCESSION.keepTricks}
                onChange={() => setKeep(keep.includes(o.id) ? keep.filter((k) => k !== o.id) : [...keep, o.id])}
              />
              {T.keep.replace('{trick}', trickName(o.id))}
            </label>
          ))}
          <button type="button" class="action" onClick={() => dispatch({ type: 'handOver', keep })}>
            {T.handOver}
          </button>
        </div>
      )}
      {!p && prepareBlocker(state) === 'too-soon' && !now.successor && <p>{T.notYet.replace('{n}', String(SUCCESSION.prepareAfterYears))}</p>}
      {!p && (prepareBlocker(state) === null || prepareBlocker(state) === 'not-enough-cash') &&
        SUCCESSORS.map((d) => (
          <div key={d.kind} class="succession-kind">
            <p>{T.kinds[d.kind].blurb}</p>
            <button type="button" class="action" disabled={prepareBlocker(state) !== null} onClick={() => dispatch({ type: 'prepareSuccessor', kind: d.kind })}>
              {T.prepare.replace('{who}', T.kinds[d.kind].name).replace('{cost}', formatCash(prepareCostCents(state)))}
            </button>
          </div>
        ))}
    </section>
  );
}
