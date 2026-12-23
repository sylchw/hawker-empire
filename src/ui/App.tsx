import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { UI_TEXT, type TabId } from '../content/text';
import { DecisionSheet } from './DecisionSheet';
import { createFxController, EffectsLayer, FxToggles, rewardItems, tallyItem, tickGapMs } from './effects';
import { text } from '../content/strings';
import type { BidResult } from '../sim/bidding';
import { BidScreen } from './bidding/BidScreen';
import { RushResult } from './rush/RushResult';
import { RushScreen } from './rush/RushScreen';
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
  const fx = useMemo(() => createFxController(), []);
  const { model, setSpeed, enqueue: queueDecisions, answer, dispatch, takeRewards, finishRush } = useGame(() => start.model, autosave, fx.holdsClock);
  const seenReport = useRef(model.state.lastReport);
  const report = model.state.lastReport;
  const latestNews = model.state.events.news[model.state.events.news.length - 1];
  const showResume = start.resume !== null && model.state.month === start.model.state.month;
  const ticker = showResume ? start.resume! : latestNews ? text(latestNews.text) : UI_TEXT.placeholderTicker;
  const Panel = PANELS[tab];
  const [seenWin, setSeenWin] = useState<BidResult | null>(null);
  const lastBid = model.state.lastBid;
  const [rushResult, setRushResult] = useState(false);
  const rushing = model.playing !== null || rushResult;
  const bidding = model.state.tender !== null || (lastBid !== null && lastBid.won && lastBid !== seenWin && lastBid.month === model.state.month);
  const shell = useRef<HTMLDivElement>(null);
  const current = model.pending[0];

  // Background is inert while a decision is open.
  useEffect(() => {
    shell.current?.toggleAttribute('inert', current !== undefined || bidding || rushing);
  }, [current, bidding, rushing]);

  useEffect(() => {
    if (model.rewards.length === 0 && report === seenReport.current) return;
    const rewards = takeRewards();
    const items = report !== seenReport.current && report ? [tallyItem(report, rewards, model.speed)] : [];
    seenReport.current = report;
    fx.push([...items, ...rewardItems(rewards)]);
  }, [model.rewards, report]);

  useEffect(() => {
    fx.setTicks(tickGapMs(report?.plates ?? 0, model.speed), model.state.priceCents);
  }, [fx, report, model.speed, model.state.priceCents]);

  return (
    <>
      <div class="shell" ref={shell} data-tab={tab}>
        <TopBar state={model.state} speed={model.speed} onSpeed={setSpeed} />
        <Tabs active={tab} onSelect={setTab} />
        <Scene game={model.state} ticker={ticker}>
          <FxToggles controller={fx} />
        </Scene>
        <main class="panel" tabIndex={0} aria-label={UI_TEXT.panelTitles[tab]}>
          <h2>{UI_TEXT.panelTitles[tab]}</h2>
          <Panel model={model} dispatch={dispatch} enqueue={queueDecisions} />
        </main>
      </div>
      <EffectsLayer controller={fx} />
      {model.playing !== null && (
        <RushScreen
          key={model.state.month}
          state={model.state}
          mode={model.playing}
          onDone={(taps) => {
            setRushResult(true);
            finishRush(taps);
          }}
        />
      )}
      {rushResult && model.playing === null && model.state.rush.last && <RushResult summary={model.state.rush.last} onClose={() => setRushResult(false)} />}
      {!rushing && current && (
        <DecisionSheet
          key={current.id}
          decision={current}
          onChoose={(id) => {
            if (current.rush && id === 'delegate') setRushResult(true);
            answer(id);
          }}
        />
      )}
      {!rushing && !current && bidding && <BidScreen state={model.state} dispatch={dispatch} onDone={setSeenWin} />}
    </>
  );
}
