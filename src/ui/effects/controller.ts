import { drawCrowd, drawLights, drawParticles, drawSmile, type Box } from '../../scene/fxDraw';
import { STALL_X, STALL_Y } from '../../scene/layout';
import { text } from '../../content/strings';
import { UI_TEXT } from '../../content/text';
import { localStorageStore, type KeyValueStore } from '../../platform';
import { formatCash } from '../format';
import { createSound, type Sound } from './audio';
import { addParticles, burst, coinPop, confettiDrop, fadeOut, MAX_PARTICLES, shakeOffset, stepParticles, visualRng, type Particle } from './particles';
import { FlashLimiter, FxQueue, progress, type FxItem, type Playing, type TallyData } from './queue';
import { DEFAULT_FX_SETTINGS, loadFxSettings, saveFxSettings, type FxSettings } from './settings';

export interface FxElements {
  readonly root: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  readonly dim: HTMLElement;
  readonly card: HTMLElement;
  readonly title: HTMLElement;
  readonly rows: HTMLElement;
  readonly stamp: HTMLElement;
  readonly explain: HTMLElement;
}

export interface FxController {
  attach(el: FxElements): () => void;
  push(items: readonly FxItem[]): void;
  setTicks(gapMs: number | null, priceCents: number): void;
  settings(): FxSettings;
  setSettings(next: FxSettings): void;
  subscribe(fn: (s: FxSettings) => void): () => void;
  /** Medium and big rewards pause the clock while they play. */
  holdsClock(): boolean;
  /** A month-end tally or banner is on screen or waiting to show. */
  showsTally(): boolean;
}

const MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const ROLL_MS = { medium: 900, big: 1200 } as const;
const BURSTS_AT = [0.3, 0.42, 0.55, 0.68];
const ease = (t: number): number => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
const seg = (p: number, from: number, to: number): number => Math.min(1, Math.max(0, (p - from) / (to - from)));

export function createFxController(store: KeyValueStore = localStorageStore()): FxController {
  let cfg = loadFxSettings(store);
  const listeners = new Set<(s: FxSettings) => void>();
  const queue = new FxQueue();
  const limiter = new FlashLimiter(3);
  const rng = visualRng(20261223);
  const sound: Sound = createSound(() => cfg.effects && cfg.sound);
  let el: FxElements | null = null;
  let particles: Particle[] = [];
  let tickGap: number | null = null;
  let tickPrice = 0;
  let lastTick = 0;
  let lastCoin = 0;
  let coinStep = 0;
  let maxParticles = 0;
  let maxConfetti = 0;
  let maxShake = 0;
  let lastFrame = 0;
  let cadence = 0;
  let burstsDone = 0;
  let lightsPhase = 0;
  let lightsAt = 0;
  let stampedBy: Playing | null = null;
  const played: string[] = [];

  const reduced = (): boolean => globalThis.matchMedia?.(MOTION_QUERY).matches ?? false;

  const sceneBox = (): { box: Box; scale: number } => {
    const canvas = document.querySelector<HTMLCanvasElement>('.scene canvas');
    const r = canvas?.getBoundingClientRect();
    if (!canvas || !r || r.width === 0) return { box: { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight / 2 }, scale: 2 };
    return { box: { x: r.left, y: r.top, w: r.width, h: r.height }, scale: r.width / canvas.width };
  };

  const hide = (e: FxElements) => {
    e.dim.hidden = true;
    e.card.hidden = true;
    e.stamp.hidden = true;
    e.explain.hidden = true;
    e.root.dataset.active = '';
    const block = document.querySelector<HTMLElement>('.scene-block');
    if (block) block.style.transform = '';
  };

  const end = (e: FxElements, skipped: boolean) => {
    sound.stop();
    if (skipped) particles = fadeOut(particles);
    hide(e);
    stampedBy = null;
  };

  const start = (p: Playing, now: number) => {
    burstsDone = 0;
    cadence = 0;
    lightsAt = now;
    const { kind } = p.item;
    played.push(kind);
    if (kind === 'tick') {
      const { box, scale } = sceneBox();
      const at = { x: box.x + (STALL_X + 18) * scale, y: box.y + STALL_Y * scale };
      particles = addParticles(particles, [coinPop(at.x, at.y, formatCash(p.item.amountCents ?? 0))]);
      coinStep = now - lastCoin > 2500 || coinStep >= 9 ? 0 : coinStep + 1;
      lastCoin = now;
      sound.coin(coinStep);
    } else if (kind === 'small') sound.stamp();
    else if (kind === 'medium' || kind === 'big') sound.tune(kind, ROLL_MS[kind]);
    else if (kind === 'tally' && p.item.tally?.best) setTimeout(() => sound.stamp(), p.durationMs * 0.85);
    else if (kind === 'banner' && p.item.tally?.best) sound.stamp();
  };

  const setStamp = (e: FxElements, show: boolean, label: string, p: Playing) => {
    if (!show) {
      e.stamp.hidden = true;
      return;
    }
    if (e.stamp.hidden || stampedBy !== p) {
      e.stamp.textContent = label;
      e.stamp.hidden = false;
      stampedBy = p;
    }
  };

  const rollRows = (e: FxElements, t: TallyData, p: number) => {
    const rows = [
      [UI_TEXT.fx.rows.plates, t.plates, false],
      [UI_TEXT.fx.rows.takings, t.takingsCents, true],
      [UI_TEXT.fx.rows.costs, t.costsCents, true],
      [UI_TEXT.fx.rows.profit, t.profitCents, true],
    ] as const;
    const spans = e.rows.children;
    rows.forEach(([, value, money], i) => {
      const v = Math.round(value * ease(seg(p, 0.05 + i * 0.17, 0.4 + i * 0.17)));
      const row = spans[i] as HTMLElement | undefined;
      const num = row?.lastElementChild;
      if (num) num.textContent = money ? formatCash(v) : String(v);
    });
  };

  const ensureRows = (e: FxElements, tally: boolean) => {
    if (!tally) {
      e.rows.replaceChildren();
      return;
    }
    if (e.rows.childElementCount === 4) return;
    e.rows.replaceChildren(
      ...Object.values(UI_TEXT.fx.rows).map((label) => {
        const row = document.createElement('div');
        const a = document.createElement('span');
        const b = document.createElement('span');
        a.textContent = label;
        b.textContent = '0';
        row.append(a, b);
        return row;
      }),
    );
  };

  const frame = (now: number) => {
    const e = el;
    if (!e) return;
    const dt = lastFrame === 0 ? 16 : Math.min(64, now - lastFrame);
    lastFrame = now;
    const calm = reduced();
    const { started, ended } = queue.update(now);
    if (ended) end(e, false);
    if (started) start(started, now);

    if (!cfg.effects) {
      queue.clear();
      particles = [];
    } else if (tickGap !== null && !calm && now - lastTick >= tickGap && queue.push({ kind: 'tick', amountCents: tickPrice })) {
      lastTick = now;
    }

    const a = queue.active;
    const { box, scale } = sceneBox();
    const dpr = 1;
    const w = Math.round(window.innerWidth * dpr);
    const h = Math.round(window.innerHeight * dpr);
    if (e.canvas.width !== w || e.canvas.height !== h) {
      e.canvas.width = w;
      e.canvas.height = h;
    }
    const ctx = e.canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    let shake = 0;
    if (a) {
      const p = progress(a, now);
      const item = a.item;
      e.root.dataset.active = item.kind;
      const heavy = item.kind === 'medium' || item.kind === 'big';
      if (item.kind === 'tick') {
        // The coin and number were spawned at start; nothing else to draw.
      } else if (item.kind === 'small') {
        const cook = { x: box.x + (STALL_X + 34) * scale, y: box.y + (STALL_Y - 4) * scale };
        if (calm || p < 0.95) drawSmile(ctx, Math.round(cook.x), Math.round(cook.y));
        card(e, box, text(item.reason ?? ''), '', 1);
        setStamp(e, true, UI_TEXT.fx.stamps.nice, a);
      } else if (heavy) {
        const dimTo = calm ? 0.3 : item.kind === 'big' ? 0.45 : 0.6;
        const fade = 1 - seg(p, 0.88, 1);
        placeDim(e, box, dimTo * Math.min(1, p / 0.08) * fade, calm ? 'tint' : 'dim');
        const shown = p >= (item.kind === 'big' ? 0.3 : 0.28);
        if (shown) {
          const amount = item.amountCents === undefined ? '' : formatCash(Math.round(item.amountCents * ease(seg(p, 0.3, 0.6))));
          card(e, box, text(item.reason ?? ''), amount, fade);
          setStamp(e, calm, item.kind === 'big' ? UI_TEXT.fx.stamps.big : UI_TEXT.fx.stamps.medium, a);
        } else {
          e.card.hidden = true;
        }
        if (!calm) {
          const off = shakeOffset(seg(p, 0.28, 0.45), false);
          shake = Math.abs(off.x);
          const block = document.querySelector<HTMLElement>('.scene-block');
          if (block) block.style.transform = off.x === 0 && off.y === 0 ? '' : `translate(${off.x}px, ${off.y}px)`;
          if (p > 0.28 && p < 0.8) {
            cadence += dt;
            const every = item.kind === 'big' ? 70 : 90;
            while (cadence >= every) {
              cadence -= every;
              particles = addParticles(particles, [confettiDrop(rng, box.x, box.w, box.y)]);
            }
          }
          if (item.kind === 'big') {
            if (now - lightsAt >= 500 && limiter.allow(now)) {
              lightsPhase += 1;
              lightsAt = now;
            }
            drawLights(ctx, box, lightsPhase);
            drawCrowd(ctx, box, Math.floor(now / 180));
            while (burstsDone < BURSTS_AT.length && p >= BURSTS_AT[burstsDone]!) {
              if (!limiter.allow(now)) break;
              const x = box.x + box.w * (0.2 + 0.2 * ((burstsDone * 3) % 4));
              particles = addParticles(particles, burst(rng, x, box.y + box.h * 0.3, 10));
              burstsDone += 1;
            }
          }
        }
      } else {
        ensureRows(e, true);
        const t = item.tally;
        if (t) {
          placeCard(e, box, kindBanner(item.kind));
          e.card.hidden = false;
          e.title.textContent = item.kind === 'tally' ? `${UI_TEXT.fx.tallyHeading} ${t.label}` : '';
          if (item.kind === 'tally') {
            e.rows.hidden = false;
            rollRows(e, t, p);
            setStamp(e, t.best && p >= 0.85, UI_TEXT.fx.stamps.best, a);
          } else {
            e.rows.hidden = true;
            const profit = formatCash(Math.round(t.profitCents * ease(seg(p, 0, 0.6))));
            e.title.textContent = `${t.label}: ${Math.round(t.plates * ease(seg(p, 0, 0.6)))} ${UI_TEXT.fx.rows.plates.toLowerCase()}, ${profit}`;
            setStamp(e, t.best, UI_TEXT.fx.stamps.best, a);
          }
          // Without a hold the card fades as its numbers finish; with one it fades in its last 300 ms.
          const left = a.totalMs - (now - a.startedMs);
          e.card.style.opacity = String(a.totalMs === a.durationMs ? 1 - seg(p, 0.9, 1) : Math.min(1, Math.max(0, left / 300)));
          e.explain.hidden = !item.explain;
        }
      }
    }

    particles = stepParticles(particles, dt);
    if (cfg.effects) drawParticles(ctx, particles);
    maxParticles = Math.max(maxParticles, particles.length);
    const confettiNow = particles.filter((x) => x.kind === 'confetti').length;
    maxConfetti = Math.max(maxConfetti, confettiNow);
    maxShake = Math.max(maxShake, shake);
    e.root.dataset.particles = String(particles.length);
    e.root.dataset.particlesMax = String(maxParticles);
    e.root.dataset.confettiMax = String(maxConfetti);
    e.root.dataset.shakeMax = String(maxShake);
    e.root.dataset.played = played.slice(-30).join(',');
    e.root.dataset.flashPeak = String(limiter.peak);
    e.root.dataset.stamp = e.stamp.hidden ? '0' : '1';
    requestAnimationFrame(frame);
  };

  const kindBanner = (k: FxItem['kind']): boolean => k === 'banner';

  const placeCard = (e: FxElements, box: Box, banner: boolean) => {
    e.card.classList.toggle('fx-banner', banner);
    e.card.style.left = `${box.x + box.w * 0.08}px`;
    e.card.style.width = `${box.w * 0.84}px`;
    e.card.style.top = `${box.y + (banner ? 8 : box.h * 0.18)}px`;
  };

  const card = (e: FxElements, box: Box, title: string, amount: string, opacity: number) => {
    ensureRows(e, false);
    placeCard(e, box, false);
    e.card.hidden = false;
    e.rows.hidden = false;
    e.title.textContent = amount ? `${title}  ${amount}` : title;
    e.card.style.opacity = String(opacity);
  };

  const placeDim = (e: FxElements, box: Box, alpha: number, mode: 'dim' | 'tint') => {
    e.dim.hidden = false;
    e.dim.dataset.mode = mode;
    e.dim.style.left = `${box.x}px`;
    e.dim.style.top = `${box.y}px`;
    e.dim.style.width = `${box.w}px`;
    e.dim.style.height = `${box.h}px`;
    e.dim.style.opacity = String(alpha);
  };

  const skip = () => {
    if (!el || !queue.active) return;
    queue.skip();
    end(el, true);
  };

  const unlock = () => sound.unlock();
  const onHidden = () => sound.suspend(document.hidden);

  return {
    showsTally: () => queue.active?.item.kind === 'tally' || queue.active?.item.kind === 'banner' || queue.hasTally(),
    holdsClock: () => queue.active?.item.kind === 'medium' || queue.active?.item.kind === 'big' || queue.active?.item.holdMs === Number.POSITIVE_INFINITY,
    attach(elements) {
      el = elements;
      lastFrame = 0;
      window.addEventListener('pointerdown', skip, true);
      window.addEventListener('pointerdown', unlock, { capture: true, once: true });
      window.addEventListener('keydown', unlock, { capture: true, once: true });
      document.addEventListener('visibilitychange', onHidden);
      const id = requestAnimationFrame(frame);
      return () => {
        cancelAnimationFrame(id);
        window.removeEventListener('pointerdown', skip, true);
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('keydown', unlock, true);
        document.removeEventListener('visibilitychange', onHidden);
        hide(elements);
        el = null;
      };
    },
    push(items) {
      if (!cfg.effects) return;
      const calm = reduced();
      for (const item of items) if (!(calm && item.kind === 'tick')) queue.push(item);
    },
    setTicks(gapMs, priceCents) {
      tickGap = gapMs;
      tickPrice = priceCents;
    },
    settings: () => cfg,
    setSettings(next) {
      cfg = next;
      saveFxSettings(store, cfg);
      if (!cfg.effects) {
        queue.clear();
        particles = [];
        if (el) end(el, false);
      }
      listeners.forEach((fn) => fn(cfg));
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export { DEFAULT_FX_SETTINGS, MAX_PARTICLES };
