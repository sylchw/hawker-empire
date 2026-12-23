import { useEffect, useRef, useState } from 'preact/hooks';
import { UI_TEXT, type TabId } from '../content/text';
import { newGame } from '../sim/state';
import { DecisionSheet } from './DecisionSheet';
import { Scene } from './Scene';
import { Tabs } from './Tabs';
import { TopBar } from './TopBar';
import './shell.css';

export function App() {
  const [tab, setTab] = useState<TabId>('stall');
  const [sheetOpen, setSheetOpen] = useState(
    () => new URLSearchParams(window.location.search).get('sheet') === 'demo',
  );
  const shell = useRef<HTMLDivElement>(null);

  // Background is inert while a decision is open.
  useEffect(() => {
    shell.current?.toggleAttribute('inert', sheetOpen);
  }, [sheetOpen]);

  return (
    <>
      <div class="shell" ref={shell}>
        <TopBar />
        <Tabs active={tab} onSelect={setTab} />
        <Scene game={newGame('2015', 'scene')} />
        <main class="panel" tabIndex={0} aria-label={UI_TEXT.panelTitles[tab]}>
          <h2>{UI_TEXT.panelTitles[tab]}</h2>
          <p>{UI_TEXT.panelPlaceholder}</p>
          <button type="button" class="dev-button" onClick={() => setSheetOpen(true)}>
            {UI_TEXT.openDemoSheet}
          </button>
        </main>
      </div>
      {sheetOpen && <DecisionSheet onChoose={() => setSheetOpen(false)} />}
    </>
  );
}
