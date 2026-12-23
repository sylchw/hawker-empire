import { useState } from 'preact/hooks';
import { App } from './App';
import { pairingCount, savedRun, skipsTitle, startGame, startOpening, type Start } from './persist';
import { Title } from './Title';

const newSeed = () => `run-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;

export function Root() {
  const [start, setStart] = useState<Start | null>(() => (skipsTitle(window.location.search) ? startGame(window.location.search) : null));
  const [run, setRun] = useState(0);
  const [saved, setSaved] = useState(() => (start ? null : savedRun()));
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
    <Title
      canContinue={saved !== null}
      pairings={pairingCount()}
      onContinue={() => saved && setStart(saved)}
      onStart={(dish) => setStart(startOpening(dish, newSeed()))}
    />
  );
}
