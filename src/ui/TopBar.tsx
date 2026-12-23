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

export function TopBar({ state, speed, onSpeed }: TopBarProps) {
  return (
    <header class="topbar">
      <h1 class="topbar-title">{GAME_TITLE}</h1>
      <dl class="topbar-stats" aria-label={UI_TEXT.statsLabel}>
        <div>
          <dt>{stats.date}</dt>
          <dd>{formatDate(state.month)}</dd>
        </div>
        <div>
          <dt>{stats.cash}</dt>
          <dd>{formatCash(state.cashCents)}</dd>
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
    </header>
  );
}
