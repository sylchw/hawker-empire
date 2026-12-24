import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { UI_TEXT } from '../content/text';
import { demoFromSearch } from '../scene/demo';
import { SCENE_HEIGHT } from '../scene/layout';
import { sceneModel } from '../scene/sceneModel';
import { createStallScene } from '../scene/stallScene';
import type { GameState } from '../sim/state';
import { Chits } from './panels/Tickets';
import { lookColours } from './looks';
import { loadScrapbook, localStorageStore } from '../platform';
import './scene.css';

const lookFromBook = () => {
  const b = loadScrapbook(localStorageStore());
  return b.ok ? lookColours(b.book) : {};
};

const WIDE_QUERY = '(min-width: 900px)';
const MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function sceneWidth(): number {
  return window.matchMedia(WIDE_QUERY).matches ? 240 : 180;
}

interface Props {
  readonly game: GameState;
  readonly ticker?: string;
  readonly children?: ComponentChildren;
  /** Order tickets stay hidden until the opening tip introduces them. */
  readonly chits?: boolean;
}

export function Scene({ game, ticker, children, chits = true }: Props) {
  const [width, setWidth] = useState(sceneWidth);
  const canvas = useRef<HTMLCanvasElement>(null);
  const demo = useMemo(() => demoFromSearch(window.location.search), []);
  const look = useMemo(() => lookFromBook(), []);
  const model = useMemo(() => ({ ...sceneModel(demo ?? game, width), look }), [demo, game, width, look]);
  const modelRef = useRef(model);
  modelRef.current = model;

  useEffect(() => {
    const query = window.matchMedia(WIDE_QUERY);
    const update = () => setWidth(sceneWidth());
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const motion = window.matchMedia(MOTION_QUERY);
    const scene = createStallScene(el, () => motion.matches);
    let frame = 0;
    let last = -1;
    let drawnModel = modelRef.current;
    scene.draw(drawnModel, 0);
    const loop = (now: number) => {
      const rate = motion.matches ? 3 : 6;
      const tick = Math.floor((now / 1000) * rate);
      if (tick !== last || drawnModel !== modelRef.current) {
        last = tick;
        drawnModel = modelRef.current;
        scene.draw(drawnModel, now);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [width]);

  return (
    <div class="scene-block">
      {chits && <Chits state={game} />}
      <div class="scene">
        <canvas
          ref={canvas}
          width={width}
          height={SCENE_HEIGHT}
          role="img"
          aria-label={UI_TEXT.sceneLabel}
          data-queue={model.queue}
          data-tables={model.tables}
          data-cook={model.cook}
        />
      </div>
      {children}
      <p class="ticker" role="status" aria-label={UI_TEXT.tickerLabel}>
        {ticker ?? UI_TEXT.placeholderTicker}
      </p>
    </div>
  );
}
