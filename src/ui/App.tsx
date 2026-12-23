import { useEffect, useRef, useState } from 'preact/hooks';
import { UI_TEXT, type TabId } from '../content/text';
import { DecisionSheet } from './DecisionSheet';
import { text } from '../content/strings';
import { demoDecision } from './demoDecisions';
import { autosave, startGame } from './persist';
import { Scene } from './Scene';
import { Tabs } from './Tabs';
import { TopBar } from './TopBar';
import { useGame } from './useGame';
import './shell.css';

export function App() {
  const [tab, setTab] = useState<TabId>('stall');
  const [start] = useState(() => startGame(window.location.search));
  const { model, setSpeed, enqueue: queueDecisions, answer } = useGame(() => start.model, autosave);
  const latestNews = model.state.events.news[model.state.events.news.length - 1];
  const showResume = start.resume !== null && model.state.month === start.model.state.month;
  const ticker = showResume ? start.resume! : latestNews ? text(latestNews.text) : UI_TEXT.placeholderTicker;
  const shell = useRef<HTMLDivElement>(null);
  const current = model.pending[0];

  // Background is inert while a decision is open.
  useEffect(() => {
    shell.current?.toggleAttribute('inert', current !== undefined);
  }, [current]);

  return (
    <>
      <div class="shell" ref={shell}>
        <TopBar state={model.state} speed={model.speed} onSpeed={setSpeed} />
        <Tabs active={tab} onSelect={setTab} />
        <Scene game={model.state} ticker={ticker} />
        <main class="panel" tabIndex={0} aria-label={UI_TEXT.panelTitles[tab]}>
          <h2>{UI_TEXT.panelTitles[tab]}</h2>
          <p>{UI_TEXT.panelPlaceholder}</p>
          <button type="button" class="dev-button" onClick={() => queueDecisions([demoDecision()])}>
            {UI_TEXT.openDemoSheet}
          </button>
        </main>
      </div>
      {current && <DecisionSheet key={current.id} decision={current} onChoose={answer} />}
    </>
  );
}
