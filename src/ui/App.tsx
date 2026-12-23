import { useEffect, useRef, useState } from 'preact/hooks';
import { UI_TEXT, type TabId } from '../content/text';
import { DecisionSheet } from './DecisionSheet';
import { text } from '../content/strings';
import type { BidResult } from '../sim/bidding';
import { BidScreen } from './bidding/BidScreen';
import { PANELS } from './panels';
import { autosave, startGame } from './persist';
import { Scene } from './Scene';
import { Tabs } from './Tabs';
import { TopBar } from './TopBar';
import { useGame } from './useGame';
import './shell.css';

export function App() {
  const [tab, setTab] = useState<TabId>('stall');
  const [start] = useState(() => startGame(window.location.search));
  const { model, setSpeed, enqueue: queueDecisions, answer, dispatch } = useGame(() => start.model, autosave);
  const latestNews = model.state.events.news[model.state.events.news.length - 1];
  const showResume = start.resume !== null && model.state.month === start.model.state.month;
  const ticker = showResume ? start.resume! : latestNews ? text(latestNews.text) : UI_TEXT.placeholderTicker;
  const Panel = PANELS[tab];
  const [seenWin, setSeenWin] = useState<BidResult | null>(null);
  const lastBid = model.state.lastBid;
  const bidding = model.state.tender !== null || (lastBid !== null && lastBid.won && lastBid !== seenWin && lastBid.month === model.state.month);
  const shell = useRef<HTMLDivElement>(null);
  const current = model.pending[0];

  // Background is inert while a decision is open.
  useEffect(() => {
    shell.current?.toggleAttribute('inert', current !== undefined || bidding);
  }, [current, bidding]);

  return (
    <>
      <div class="shell" ref={shell} data-tab={tab}>
        <TopBar state={model.state} speed={model.speed} onSpeed={setSpeed} />
        <Tabs active={tab} onSelect={setTab} />
        <Scene game={model.state} ticker={ticker} />
        <main class="panel" tabIndex={0} aria-label={UI_TEXT.panelTitles[tab]}>
          <h2>{UI_TEXT.panelTitles[tab]}</h2>
          <Panel model={model} dispatch={dispatch} enqueue={queueDecisions} />
        </main>
      </div>
      {current && <DecisionSheet key={current.id} decision={current} onChoose={answer} />}
      {!current && bidding && <BidScreen state={model.state} dispatch={dispatch} onDone={setSeenWin} />}
    </>
  );
}
