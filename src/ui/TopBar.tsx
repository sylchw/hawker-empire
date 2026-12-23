import { GAME_TITLE, UI_TEXT } from '../content/text';
import './topbar.css';

const { stats, placeholderStats } = UI_TEXT;

export function TopBar() {
  return (
    <header class="topbar">
      <h1 class="topbar-title">{GAME_TITLE}</h1>
      <dl class="topbar-stats" aria-label={UI_TEXT.statsLabel}>
        <div>
          <dt>{stats.date}</dt>
          <dd>{placeholderStats.date}</dd>
        </div>
        <div>
          <dt>{stats.cash}</dt>
          <dd>{placeholderStats.cash}</dd>
        </div>
        <div>
          <dt>{stats.reputation}</dt>
          <dd>{placeholderStats.reputation}</dd>
        </div>
      </dl>
    </header>
  );
}
