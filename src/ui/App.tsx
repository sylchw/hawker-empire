import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { UI_TEXT, type TabId } from '../content/text';
import { DecisionSheet } from './DecisionSheet';
import { createFxController, DURATION_MS, EffectsLayer, FxToggles, rewardItems, tallyItem, tickGapMs, type FxItem } from './effects';
import { localStorageStore } from '../platform';

const TALLY_SEEN_KEY = 'he.tallyExplained';
const TALLY_HOLD_MS = 1000;
import { text } from '../content/strings';
import type { BidResult } from '../sim/bidding';
import { BidScreen } from './bidding/BidScreen';
import { RushResult } from './rush/RushResult';
import { RushScreen } from './rush/RushScreen';
import { PracticeResult, PRACTICE_ID, practiceDecision } from './rush/practice';
import { PANELS } from './panels';
import { OPENING } from '../content/opening';
import { shownGrade } from '../sim/hygiene';
import { runOver, startMonthOf, twoYearsIn } from '../sim/opening';
import { ticketsShown } from './panels/Tickets';
import { autosave, type Start } from './persist';
import { Summary } from './Summary';
import { WavingRegular } from './Regulars';
import { Takings } from './Takings';

const EXPECTED_PLATES = 3_000;
import { Scene } from './Scene';
import { Tabs } from './Tabs';
import { TopBar } from './TopBar';
import { useGame } from './useGame';
import './shell.css';

/** The first month-end tally a player sees waits for a tap and explains itself; later ones stay a second after the numbers land. */
function withHold(item: FxItem): FxItem {
  const store = localStorageStore();
  const seen = store.get(TALLY_SEEN_KEY);
  if (seen.ok && seen.value === null) {
    store.set(TALLY_SEEN_KEY, '1');
    return { ...item, kind: 'tally', holdMs: Number.POSITIVE_INFINITY, explain: true };
  }
  return { ...item, holdMs: TALLY_HOLD_MS };
}

export function App({ start, onRestart }: { start: Start; onRestart: () => void }) {
  const [tab, setTab] = useState<TabId>('stall');
  const fx = useMemo(() => createFxController(), []);
  const [keepGoing, setKeepGoing] = useState(false);
  const overRef = useRef(false);
  const practiceRef = useRef(false);
  const [practice, setPractice] = useState<'offered' | 'playing' | { served: number; streak: number } | 'done' | null>(null);
  const { model, setSpeed, enqueue: queueDecisions, answer, dispatch, takeRewards, finishRush, monthProgress } = useGame(
    () => start.model,
    autosave,
    () => fx.holdsClock() || overRef.current || practiceRef.current,
  );
  const [started, setStarted] = useState(false);
  if (!started && model.speed !== 'paused') setStarted(true);
  const over = runOver(model.state) || (twoYearsIn(model.state) && !keepGoing);
  overRef.current = over;
  const monthsIn = model.state.month - startMonthOf(model.state);
  const [tipsOff, setTipsOff] = useState(false);
  const tip = !tipsOff && model.state.stall?.fair !== undefined ? OPENING.guide.find((g) => g.month === Math.min(monthsIn, 2)) : undefined;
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
  const [tallyHold, setTallyHold] = useState<{ ms: number; n: number } | null>(null);
  useEffect(() => {
    if (tallyHold === null) return;
    const skip = () => setTallyHold(null);
    // The card may start a little after it was queued, so wait until it has really gone.
    let id = 0;
    const done = () => (fx.showsTally() ? (id = window.setTimeout(done, 100)) : skip());
    if (Number.isFinite(tallyHold.ms)) id = window.setTimeout(done, tallyHold.ms);
    window.addEventListener('pointerdown', skip, { once: true });
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('pointerdown', skip);
    };
  }, [tallyHold]);
  const current = tallyHold !== null ? undefined : model.pending[0];
  practiceRef.current = practice === 'playing' || (typeof practice === 'object' && practice !== null);

  useEffect(() => {
    if (practice !== null || !model.state.stall?.fair || monthsIn !== 1 || !start.model.state.stall?.fair) return;
    setPractice('offered');
    queueDecisions([practiceDecision()]);
  }, [monthsIn, practice]);

  // Background is inert while a decision is open.
  useEffect(() => {
    shell.current?.toggleAttribute('inert', current !== undefined || bidding || rushing || over || practiceRef.current);
  }, [current, bidding, rushing, over, practice]);

  useEffect(() => {
    if (model.rewards.length === 0 && report === seenReport.current) return;
    const rewards = takeRewards();
    const items = report !== seenReport.current && report ? [withHold(tallyItem(report, rewards, model.speed))] : [];
    seenReport.current = report;
    fx.push([...items, ...rewardItems(rewards)]);
    const tally = items[0];
    if (tally && fx.settings().effects) setTallyHold((h) => ({ ms: DURATION_MS[tally.kind] + (tally.holdMs ?? 0), n: (h?.n ?? 0) + 1 }));
  }, [model.rewards, report]);

  useEffect(() => {
    fx.setTicks(tickGapMs(report?.plates ?? (model.state.stall ? EXPECTED_PLATES : 0), model.speed), model.state.priceCents);
  }, [fx, report, model.speed, model.state.priceCents]);

  return (
    <>
      <div class="shell" ref={shell} data-tab={tab}>
        <TopBar state={model.state} speed={model.speed} onSpeed={setSpeed} nudge={!started && model.pending.length === 0} />
        <Tabs active={tab} onSelect={setTab} />
        <Scene game={model.state} ticker={ticker} chits={ticketsShown(model.state)}>
          <FxToggles controller={fx} />
          {model.state.stall && shownGrade(model.state.hygiene, model.state.month) && (
            <p class="grade-badge" aria-label={UI_TEXT.hygiene.gradeLabel.replace('{grade}', shownGrade(model.state.hygiene, model.state.month)!)}>
              {shownGrade(model.state.hygiene, model.state.month)}
            </p>
          )}
          <WavingRegular state={model.state} dispatch={dispatch} />
          <Takings state={model.state} expectedPlates={report?.plates ?? EXPECTED_PLATES} progress={monthProgress} />
        </Scene>
        <main class="panel" tabIndex={0} aria-label={UI_TEXT.panelTitles[tab]}>
          <h2>{UI_TEXT.panelTitles[tab]}</h2>
          {tip && (
            <div class="guide" role="note" aria-label={UI_TEXT.guide.heading}>
              <p>{tip.text}</p>
              {tip.tab !== tab && (
                <button type="button" onClick={() => setTab(tip.tab)}>
                  {UI_TEXT.guide.go}
                </button>
              )}
              <button type="button" onClick={() => setTipsOff(true)}>
                {UI_TEXT.guide.skip}
              </button>
            </div>
          )}
          <Panel model={model} dispatch={dispatch} enqueue={queueDecisions} />
        </main>
      </div>
      <EffectsLayer controller={fx} />
      {over && <Summary state={model.state} onRestart={onRestart} onKeepGoing={() => setKeepGoing(true)} />}
      {practice === 'playing' && (
        <RushScreen
          state={model.state}
          mode="normal"
          practiceMs={OPENING.practiceMs}
          onDone={(_taps, run) => setPractice({ served: run.served, streak: run.bestStreak })}
        />
      )}
      {typeof practice === 'object' && practice !== null && <PracticeResult served={practice.served} streak={practice.streak} onClose={() => setPractice('done')} />}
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
      {rushResult && model.playing === null && model.state.rush.last && <RushResult summary={model.state.rush.last} hasStaff={model.state.crew.assistant !== null} onClose={() => setRushResult(false)} />}
      {!over && !rushing && !practiceRef.current && current && (
        <DecisionSheet
          key={current.id}
          decision={current}
          onChoose={(id) => {
            if (current.rush && id === 'delegate') setRushResult(true);
            if (current.id === PRACTICE_ID) setPractice(id === 'try' ? 'playing' : 'done');
            answer(id);
          }}
        />
      )}
      {!rushing && !current && tallyHold === null && bidding && <BidScreen state={model.state} dispatch={dispatch} onDone={setSeenWin} />}
    </>
  );
}
