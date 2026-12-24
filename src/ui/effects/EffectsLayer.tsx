import { useEffect, useRef, useState } from 'preact/hooks';
import { UI_TEXT } from '../../content/text';
import type { FxController } from './controller';
import './effects.css';

export function EffectsLayer({ controller }: { controller: FxController }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLParagraphElement>(null);
  const rows = useRef<HTMLDivElement>(null);
  const stamp = useRef<HTMLDivElement>(null);
  const explain = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const els = { root: root.current, canvas: canvas.current, dim: dim.current, card: card.current, title: title.current, rows: rows.current, stamp: stamp.current, explain: explain.current };
    if (!els.root || !els.canvas || !els.dim || !els.card || !els.title || !els.rows || !els.stamp || !els.explain) return;
    return controller.attach({ ...els, root: els.root, canvas: els.canvas, dim: els.dim, card: els.card, title: els.title, rows: els.rows, stamp: els.stamp, explain: els.explain });
  }, [controller]);

  return (
    <div class="fx-layer" ref={root} data-testid="fx-layer" data-active="" aria-hidden="false">
      <div class="fx-dim" ref={dim} hidden />
      <canvas class="fx-canvas" ref={canvas} aria-hidden="true" />
      <div class="fx-card" ref={card} role="status" hidden>
        <p class="fx-title" ref={title} />
        <div class="fx-rows" ref={rows} />
        <div class="fx-explain" ref={explain} hidden>
          {UI_TEXT.fx.explain.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <div class="fx-stamp" ref={stamp} hidden />
      </div>
    </div>
  );
}

export function FxToggles({ controller }: { controller: FxController }) {
  const [cfg, setCfg] = useState(controller.settings());
  useEffect(() => controller.subscribe(setCfg), [controller]);
  const t = UI_TEXT.fx;
  return (
    <div class="fx-toggles">
      <button type="button" class="fx-toggle" aria-pressed={cfg.effects} aria-label={t.effectsLabel} onClick={() => controller.setSettings({ ...cfg, effects: !cfg.effects })}>
        {t.effectsButton}
      </button>
      <button type="button" class="fx-toggle" aria-pressed={cfg.sound} aria-label={t.soundLabel} onClick={() => controller.setSettings({ ...cfg, sound: !cfg.sound })}>
        {t.soundButton}
      </button>
    </div>
  );
}
