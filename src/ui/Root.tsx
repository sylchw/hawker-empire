import type { SituationId } from '../content/situations';
import { useState } from 'preact/hooks';
import { App } from './App';
import { pairingCount, savedRun, skipsTitle, startGame, startOpening, type Start } from './persist';
import { ReplaceRun } from './ReplaceRun';
import { Title } from './Title';
import { DailyRush } from './DailyRush';

const newSeed = () => `run-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;

export function Root() {
  const [start, setStart] = useState<Start | null>(() => (skipsTitle(window.location.search) ? startGame(window.location.search) : null));
  const [run, setRun] = useState(0);
  const [saved, setSaved] = useState(() => (start ? null : savedRun()));
  const [confirm, setConfirm] = useState<{ dish: string; twist: string | undefined; situation: SituationId } | null>(null);
  const [kept, setKept] = useState(0);
  const [daily, setDaily] = useState(() => new URLSearchParams(window.location.search).has('daily'));
  if (daily && !start) return <DailyRush onBack={() => setDaily(false)} />;
  if (start) {
    return (
      <App
        key={run}
        start={start}
        onRestart={() => {
          setSaved(null);
          setStart(null);
          setRun((n) => n + 1);
        }}
      />
    );
  }
  return (
    <>
      <Title
        key={kept}
        canContinue={saved !== null}
        pairings={pairingCount()}
        onContinue={() => saved && setStart(saved)}
        onDaily={() => setDaily(true)}
        onStart={(dish, twist, situation) => (saved ? setConfirm({ dish, twist, situation }) : setStart(startOpening(dish, newSeed(), twist, situation)))}
      />
      {confirm !== null && saved && (
        <ReplaceRun
          state={saved.model.state}
          onKeep={() => {
            setConfirm(null);
            setKept((n) => n + 1);
          }}
          onReplace={() => {
            setConfirm(null);
            setStart(startOpening(confirm.dish, newSeed(), confirm.twist, confirm.situation));
          }}
        />
      )}
    </>
  );
}
