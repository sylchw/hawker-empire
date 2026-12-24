import { HELPER_CARDS } from '../../content/tickets';
import { text } from '../../content/strings';
import { UI_TEXT } from '../../content/text';
import { canSwap, comingUp, ticketLabel, ticketProgress } from '../../sim';
import { OPENING } from '../../content/opening';
import { startMonthOf } from '../../sim/opening';
import { formatCash } from '../format';
import type { GameState } from '../../sim';
import type { PanelProps } from './types';
import './tickets.css';

const T = UI_TEXT.tickets;

/** Tickets stay out of sight in the first fair months, until the guide introduces them. */
export const ticketsShown = (state: GameState): boolean =>
  state.stall?.fair === undefined || state.month - startMonthOf(state) >= OPENING.ticketsFrom;

export function ComingUp({ state }: { state: GameState }) {
  const items = comingUp(state).filter((x) => x.kind !== 'ticket' || ticketsShown(state));
  return (
    <p class="coming-up" aria-label={T.comingLabel}>
      <strong>{T.comingUp}</strong>
      {items.map((x) => (
        <span key={x.label}>
          {x.label} <b>{T.months(x.months)}</b>
        </span>
      ))}
    </p>
  );
}

export function Chits({ state }: { state: GameState }) {
  return (
    <ul class="chits" aria-label={T.chitsLabel}>
      {state.tickets.live.map((t) => (
        <li key={t.id} class={`chit chit-${t.size}`}>
          <span class="chit-size">{T.sizes[t.size]}</span>
          <span class="chit-text">{ticketLabel(t)}</span>
          {(() => {
            const p = ticketProgress(state, t);
            if (!p) return null;
            const show = (n: number) => (p.unit === 'cents' ? formatCash(n) : n.toLocaleString('en-SG'));
            return <span class="chit-progress">{T.progress(show(t.template === 'quickCosts' ? p.have : Math.min(p.have, p.need)), show(p.need))}</span>;
          })()}
        </li>
      ))}
    </ul>
  );
}

export function TicketTools({ model, dispatch }: PanelProps) {
  const { state } = model;
  if (!ticketsShown(state)) return null;
  const tk = state.tickets;
  const armed = HELPER_CARDS.find((c) => c.id === tk.armed);
  return (
    <section class="ticket-tools">
      <h3>{T.cardsHeading}</h3>
      {armed && <p class="tool-note">{T.armed(text(armed.name))}</p>}
      {tk.cards.length === 0 && !armed && <p class="tool-note">{T.noCards}</p>}
      <ul class="tool-list">
        {tk.cards.map((id, i) => {
          const c = HELPER_CARDS.find((x) => x.id === id)!;
          return (
            <li key={`${id}${i}`}>
              <span>
                <b>{text(c.name)}</b>
                <small>{text(c.blurb)}</small>
              </span>
              <button type="button" disabled={tk.armed !== null} onClick={() => dispatch({ type: 'playCard', card: id })}>
                {T.play}
              </button>
            </li>
          );
        })}
      </ul>
      <h3>{T.swapHeading}</h3>
      <p class="tool-note">{canSwapAny(state) ? T.swapNote : T.swapUsed}</p>
      <ul class="tool-list">
        {tk.live.map((t) => (
          <li key={t.id}>
            <span>{ticketLabel(t)}</span>
            <button type="button" disabled={!canSwap(state, t.id)} aria-label={`${T.swap}: ${ticketLabel(t)}`} onClick={() => dispatch({ type: 'swapTicket', id: t.id })}>
              {T.swap}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const canSwapAny = (s: GameState): boolean => s.tickets.live.some((t) => canSwap(s, t.id)) || s.tickets.swapYear === 0;
