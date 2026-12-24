import { COSTS } from '../content/costs';
import { GAME_TITLE, UI_TEXT } from '../content/text';
import type { GameState } from '../sim';
import type { Speed } from './clock';
import { formatCash, formatDate } from './format';
import './topbar.css';

const { stats, speeds } = UI_TEXT;
const SPEED_ORDER: readonly Speed[] = ['paused', 1, 2, 4];

interface TopBarProps {
  state: GameState;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
}

/** Month ends left before the business closes, counting the coming one. */
export const closesIn = (state: GameState): number => COSTS.cashWarningMonths + 1 - state.negativeMonths;

export function TopBar({ state, speed, onSpeed }: TopBarProps) {
  return (
    <header class="topbar">
      <h1 class="topbar-title">{GAME_TITLE}</h1>
      <dl class="topbar-stats" aria-label={UI_TEXT.statsLabel}>
        <div>
          <dt>{stats.date}</dt>
          <dd>{formatDate(state.month)}</dd>
        </div>
        <div class={state.cashCents < 0 ? 'cash-danger' : undefined}>
          <dt>{stats.cash}</dt>
          <dd>
            {formatCash(state.cashCents)}
            {state.cashCents < 0 && <span class="cash-word"> {stats.belowZero}</span>}
          </dd>
        </div>
        <div>
          <dt>{stats.reputation}</dt>
          <dd>{state.reputation}</dd>
        </div>
      </dl>
      <div class="clock" role="group" aria-label={UI_TEXT.clockLabel}>
        {SPEED_ORDER.map((s) => (
          <button
            type="button"
            key={s}
            class="clock-button"
            aria-pressed={speed === s}
            title={`${speeds[s].label} (${speeds[s].key})`}
            onClick={() => onSpeed(s)}
          >
            {speeds[s].label}
          </button>
        ))}
      </div>
      {state.cashCents < 0 && !state.closed && (
        <p class="danger-strip" role="alert">
          {closesIn(state) === 1 ? UI_TEXT.danger.closesNext : UI_TEXT.danger.closesIn.replace('{n}', String(closesIn(state)))}
        </p>
      )}
    </header>
  );
}
