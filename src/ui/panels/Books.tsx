import { UI_TEXT } from '../../content/text';
import { yearOf } from '../../sim/calendar';
import type { BookLine } from '../../sim/state';
import { formatCash, formatDate } from '../format';
import type { PanelProps } from './types';
import './books.css';

const T = UI_TEXT.books;
const sum = (lines: readonly BookLine[], k: 'plates' | 'takingsCents' | 'costsCents' | 'profitCents') => lines.reduce((n, l) => n + l[k], 0);

/** The business's books: this year so far, and every month of the last year with its profit drawn as a bar. */
export function Books({ model }: PanelProps) {
  const { state } = model;
  const history = state.history ?? [];
  if (history.length === 0) {
    return (
      <section class="books" aria-label={T.heading}>
        <h3>{T.heading}</h3>
        <p>{T.none}</p>
      </section>
    );
  }
  const latest = history[history.length - 1]!;
  const year = yearOf(latest.month);
  const thisYear = history.filter((l) => yearOf(l.month) === year);
  const lastYear = history.filter((l) => yearOf(l.month) === year - 1);
  const recent = history.slice(-12).reverse();
  const top = Math.max(1, ...recent.map((l) => Math.abs(l.profitCents)));
  return (
    <section class="books" aria-label={T.heading}>
      <h3>{T.heading}</h3>
      <dl class="books-year" aria-label={T.yearLabel.replace('{year}', String(year))}>
        <div>
          <dt>{T.yearLabel.replace('{year}', String(year))}</dt>
          <dd>{T.months.replace('{n}', String(thisYear.length))}</dd>
        </div>
        <div>
          <dt>{T.takings}</dt>
          <dd>{formatCash(sum(thisYear, 'takingsCents'))}</dd>
        </div>
        <div>
          <dt>{T.costs}</dt>
          <dd>{formatCash(sum(thisYear, 'costsCents'))}</dd>
        </div>
        <div>
          <dt>{T.profit}</dt>
          <dd class={sum(thisYear, 'profitCents') < 0 ? 'loss' : 'gain'}>{formatCash(sum(thisYear, 'profitCents'))}</dd>
        </div>
      </dl>
      {lastYear.length === 12 && <p>{T.lastYear.replace('{year}', String(year - 1)).replace('{profit}', formatCash(sum(lastYear, 'profitCents'))).replace('{plates}', sum(lastYear, 'plates').toLocaleString('en-SG'))}</p>}
      <p>{T.best.replace('{profit}', formatCash(state.bests.profitCents))}</p>
      <h4>{T.recent}</h4>
      <ol class="books-months">
        {recent.map((l) => (
          <li key={l.month} aria-label={T.line.replace('{month}', formatDate(l.month)).replace('{plates}', l.plates.toLocaleString('en-SG')).replace('{profit}', formatCash(l.profitCents)).replace('{cash}', formatCash(l.cashCents))}>
            <span class="books-month">{formatDate(l.month)}</span>
            <span class="books-bar" aria-hidden="true">
              <span class={l.profitCents < 0 ? 'books-fill loss' : 'books-fill'} style={{ width: `${Math.round((Math.abs(l.profitCents) * 100) / top)}%` }} />
            </span>
            <span class={l.profitCents < 0 ? 'books-profit loss' : 'books-profit'}>{formatCash(l.profitCents)}</span>
            <span class="books-sub">
              {T.sub.replace('{plates}', l.plates.toLocaleString('en-SG')).replace('{cash}', formatCash(l.cashCents))}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
