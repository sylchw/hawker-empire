import { useEffect, useState } from 'preact/hooks';
import { UI_TEXT } from '../content/text';
import type { GameState } from '../sim';
import './scene.css';

const SCENE_HEIGHT = 160;
const WIDE_QUERY = '(min-width: 900px)';

function sceneWidth(): number {
  return window.matchMedia(WIDE_QUERY).matches ? 240 : 180;
}

interface SceneProps {
  game: GameState;
}

export function Scene(_props: SceneProps) {
  const [width, setWidth] = useState(sceneWidth);

  useEffect(() => {
    const query = window.matchMedia(WIDE_QUERY);
    const update = () => setWidth(sceneWidth());
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return (
    <div class="scene-block">
      <div class="scene">
        <canvas width={width} height={SCENE_HEIGHT} role="img" aria-label={UI_TEXT.sceneLabel} />
      </div>
      <p class="ticker" role="status" aria-label={UI_TEXT.tickerLabel}>
        {UI_TEXT.placeholderTicker}
      </p>
    </div>
  );
}
