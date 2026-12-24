import { text } from '../../content/strings';
import { UI_TEXT } from '../../content/text';
import { eventById } from '../../sim/events';
import type { Reason } from '../../sim/ledger';
import { formatCash } from '../format';
import { recallLines } from '../recall';
import { HygienePanel } from './HygienePanel';
import { Sites } from './Sites';
import { ComingUp, TicketTools } from './Tickets';
import type { PanelProps } from './types';
import './report.css';

const T = UI_TEXT.report;
const fill = (t: string, vars: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');

function reasonLabel(r: Reason): string {
  if (r.key === 'customers') return r.amountCents >= 0 ? T.reasons.customersUp : T.reasons.customersDown;
  return T.reasons[r.key];
}

function Signed({ cents }: { cents: number }) {
  const up = cents >= 0;
  return (
    <span class={up ? 'gain' : 'loss'} aria-label={`${up ? T.gain : T.loss} ${formatCash(Math.abs(cents))}`}>
      {up ? T.up : T.down} {formatCash(Math.abs(cents))}
    </span>
  );
}

export function ReportPanel(props: PanelProps) {
  return (
    <>
      <ComingUp state={props.model.state} />
      <Report {...props} />
      <Sites {...props} />
      <HygienePanel {...props} />
      <TicketTools {...props} />
    </>
  );
}

function Report({ model, dispatch }: PanelProps) {
  const { state } = model;
  const r = state.lastReport;
  if (!r) return <p>{T.none}</p>;
  const prevProfit = r.reasons.length > 0 ? r.profitCents - r.reasons.reduce((s, x) => s + x.amountCents, 0) : null;
  const events = [...new Set(r.effects.map((e) => text(eventById(e.eventId).title)))];
  const recalls = recallLines(state, r);
  return (
    <div class="report">
      <p class="report-tally">
        <strong>{fill(T.plates, { plates: r.plates.toLocaleString('en-SG') })}</strong>
        <span>{fill(T.profit, { profit: formatCash(r.profitCents) })}</span>
        <span>{fill(T.left, { left: formatCash(r.ledger.leftCents) })}</span>
      </p>
      {prevProfit !== null && r.reasons.length > 0 && (
        <>
          <p class="report-change">
            <Signed cents={r.profitCents - prevProfit} />
          </p>
          <h3>{T.why}</h3>
          <ul class="report-reasons">
            {r.reasons.map((x) => (
              <li key={x.key}>
                <span>{reasonLabel(x)}</span>
                <Signed cents={x.amountCents} />
              </li>
            ))}
          </ul>
        </>
      )}
      {events.length > 0 && <p>{fill(T.events, { list: events.join(', ') })}</p>}
      {r.hygiene?.licenceLost ? (
        <p class="report-warning">{UI_TEXT.hygiene.licenceLost}</p>
      ) : r.hygiene?.suspendedDays ? (
        <p class="report-warning">{UI_TEXT.hygiene.suspended.replace('{days}', String(r.hygiene.suspendedDays))}</p>
      ) : r.hygiene?.inspected ? (
        <p>{r.hygiene.points > 0 ? UI_TEXT.hygiene.inspectedPoints.replace('{points}', String(r.hygiene.points)) : UI_TEXT.hygiene.inspectedClean}</p>
      ) : null}
      {r.fame && r.fame.length > 0 && (
        <p class="report-fame">
          {fill(T.fame, { list: r.fame.map((l) => `${T.fameChannels[l.channel]} ${l.demandPct > 0 ? '+' : ''}${l.demandPct}%`).join(', ') })}
        </p>
      )}
      {r.supply?.short && <p>{r.supply.covered ? UI_TEXT.supplies.covered : UI_TEXT.supplies.short}</p>}
      {recalls.map((line) => (
        <p key={line} class="report-recall">{line}</p>
      ))}
      {state.negativeMonths > 0 && <p class="report-warning">{fill(T.warning, { months: String(state.negativeMonths) })}</p>}
      {state.cashCents < 0 && !state.loan && (
        <button type="button" class="report-loan" onClick={() => dispatch({ type: 'borrowFamily' })}>
          {T.loan}
        </button>
      )}
      {state.loan && state.loan.owedCents > 0 && <p>{fill(T.owed, { owed: formatCash(state.loan.owedCents) })}</p>}
    </div>
  );
}
