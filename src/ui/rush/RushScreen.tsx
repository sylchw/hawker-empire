import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { RUSH, PLATE_NAMES, plateSpriteName } from '../../content/lunchRush';
import { text } from '../../content/strings';
import { UI_TEXT } from '../../content/text';
import { SPRITES } from '../../art/registry';
import { blitSprite, drawSheet } from '../../scene/spriteSheet';
import { isLastOrders, isOnFire, rushOrders, rushPrep, setupFor, START_RUN, tapRun, type RushRun, type RushTap } from '../../sim/lunchRush';
import type { GameState } from '../../sim/state';
import { localStorageStore } from '../../platform';
import { createSound } from '../effects/audio';
import { loadFxSettings } from '../effects/settings';
import './rush.css';

const T = UI_TEXT.rush;
const KEYS = ['1', '2', '3'];
const COUNT_MS = 600;
const FALLBACK_DISH = 'chickenRice';

let sheet: ReturnType<typeof drawSheet> | null = null;
const getSheet = () => (sheet ??= drawSheet(SPRITES));

function spriteFor(dish: string, plate: number): string {
  const name = plateSpriteName(dish, plate);
  return SPRITES.some((s) => s.name === name) ? name : plateSpriteName(FALLBACK_DISH, plate);
}

const SKINS = 3;
const TOPS = 4;
const HAIRS = 4;
const BOTTOMS = 3;

/** A customer built from the layered sprites, varied by queue position. */
function Customer({ index, scale }: { index: number; scale: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const sh = getSheet();
    const layers = [`cust-body-${index % SKINS}-idle-0`, `cust-bottom-${(index * 7) % BOTTOMS}`, `cust-top-${(index * 5) % TOPS}`, `cust-hair-${(index * 3) % HAIRS}`];
    c.width = 16 * scale;
    c.height = 24 * scale;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    for (const name of layers) {
      const r = sh.rects.get(name);
      if (r) ctx.drawImage(sh.canvas, r.x, r.y, r.w, r.h, 0, 0, r.w * scale, r.h * scale);
    }
  }, [index, scale]);
  return <canvas ref={ref} class="rush-customer" aria-hidden="true" />;
}

function Picture({ name, scale }: { name: string; scale: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) blitSprite(getSheet(), name, ref.current, scale);
  }, [name, scale]);
  return <canvas ref={ref} class="rush-picture" aria-hidden="true" />;
}

interface Props {
  readonly state: GameState;
  readonly mode: 'normal' | 'relaxed';
  readonly onDone: (taps: readonly RushTap[], run: RushRun) => void;
  /** Shorter practice rush; nothing is sent to the simulation. */
  readonly practiceMs?: number;
}

type Phase = { kind: 'count'; step: number } | { kind: 'play' } | { kind: 'paused' } | { kind: 'over' };

export function RushScreen({ state, mode, onDone, practiceMs }: Props) {
  const setup = useMemo(() => {
    const base = setupFor(mode, rushPrep(state));
    return practiceMs ? { ...base, durationMs: practiceMs } : base;
  }, [state, mode, practiceMs]);
  const orders = useMemo(() => rushOrders(state, mode).orders, [state, mode]);
  const dish = state.stall?.dish ?? FALLBACK_DISH;
  const [phase, setPhase] = useState<Phase>({ kind: 'count', step: 0 });
  const [run, setRun] = useState<RushRun>(START_RUN);
  const [now, setNow] = useState(0);
  const [shake, setShake] = useState(0);
  const [flash, setFlash] = useState<{ n: number; kind: 'right' | 'served' | 'wrong' | 'ignored'; gain: number } | null>(null);
  const [leaving, setLeaving] = useState<number[]>([]);
  const settings = useMemo(() => loadFxSettings(localStorageStore()), []);
  const sound = useMemo(() => createSound(() => settings.sound), [settings]);
  const lastSound = useRef('');
  const rang = useRef(false);
  const motion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const effects = settings.effects;
  const taps = useRef<RushTap[]>([]);
  const runRef = useRef(START_RUN);
  const startAt = useRef(0);
  const pausedMs = useRef(0);
  const pausedAt = useRef(0);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const elapsed = (ts: number) => Math.round(ts - startAt.current - pausedMs.current);

  useEffect(() => {
    if (phase.kind !== 'count') return;
    const id = window.setTimeout(() => {
      if (phase.step < T.countdown.length - 1) setPhase({ kind: 'count', step: phase.step + 1 });
      else {
        if (startAt.current === 0) startAt.current = performance.now();
        else pausedMs.current += performance.now() - pausedAt.current;
        setPhase({ kind: 'play' });
      }
    }, COUNT_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase.kind !== 'play') return;
    let id = 0;
    const frame = () => {
      const ms = elapsed(performance.now());
      setNow(ms);
      if (!rang.current && isLastOrders(ms, setup)) {
        rang.current = true;
        sound.bell();
        lastSound.current = settings.sound ? 'bell' : '';
      }
      if (ms >= setup.durationMs) {
        setPhase({ kind: 'over' });
        onDone(taps.current, runRef.current);
        return;
      }
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [phase, setup.durationMs]);

  useEffect(() => {
    const onHidden = () => {
      if (document.hidden && phaseRef.current.kind === 'play') {
        pausedAt.current = performance.now();
        setPhase({ kind: 'paused' });
      } else if (!document.hidden && phaseRef.current.kind === 'paused') {
        setPhase({ kind: 'count', step: 0 });
      }
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => document.removeEventListener('visibilitychange', onHidden);
  }, []);

  const tap = (plate: number, ts: number) => {
    if (phaseRef.current.kind !== 'play') return;
    const ms = elapsed(ts);
    const last = taps.current[taps.current.length - 1];
    if (ms < 0 || ms >= setup.durationMs || (last && ms - last.ms < RUSH.minTapGapMs)) return;
    const t = { plate, ms };
    taps.current.push(t);
    sound.unlock();
    const before = runRef.current;
    const out = tapRun(setup, orders, before, t);
    runRef.current = out.run;
    setRun(out.run);
    const n = taps.current.length;
    setFlash({ n, kind: out.kind, gain: out.gainX2 });
    if (out.kind === 'ignored') {
      sound.wrong();
      lastSound.current = settings.sound ? 'locked' : '';
    } else if (out.kind === 'wrong') {
      setShake((x) => x + 1);
      sound.wrong();
      lastSound.current = settings.sound ? 'wrong' : '';
      if (effects && 'vibrate' in navigator) navigator.vibrate?.(40);
    } else {
      sound.coin(Math.min(9, Math.floor(out.run.streak / 2)));
      lastSound.current = settings.sound ? `coin-${out.run.streak}` : '';
      if (effects && 'vibrate' in navigator) navigator.vibrate?.(8);
      if (out.kind === 'served') {
        const gone = before.index;
        setLeaving((l) => [...l.slice(-2), gone]);
      }
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const i = KEYS.indexOf(e.key);
      if (i < 0 || i >= setup.plates || e.repeat) return;
      e.preventDefault();
      tap(i, e.timeStamp);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setup.plates]);

  const front = orders[run.index];
  const ahead = orders.slice(run.index + 1, run.index + 3);
  const left = Math.max(0, Math.ceil((setup.durationMs - now) / 1000));
  const fire = isOnFire(run.streak);
  const last = phase.kind === 'play' && isLastOrders(now, setup);
  const locked = now < run.lockedUntilMs;
  const plates = Array.from({ length: setup.plates }, (_, i) => i);

  return (
    <div
      class={`rush${fire && effects ? ' rush-fire' : ''}${last ? ' rush-last' : ''}${motion ? ' rush-calm' : ''}${effects ? '' : ' rush-plain'}`}
      role="dialog"
      aria-modal="true"
      aria-label={T.title}
      data-taps={taps.current.length}
      data-feedback={flash ? `${flash.n}:${flash.kind}` : ''}
      data-sound={lastSound.current}
    >
      <div class="rush-stats" aria-live="off">
        <span>{T.time} {left}</span>
        <span>{T.served} {run.served}</span>
        <span>{T.streak} {run.streak}</span>
        <span>{T.points} {Math.floor(run.pointsX2 / 2)}</span>
      </div>
      <div class="rush-queue">
        {effects &&
          leaving.map((i) => (
            <div class="rush-leaving" key={`l${i}`} aria-hidden="true">
              <Customer index={i} scale={3} />
              <span class="rush-happy">♥</span>
            </div>
          ))}
        {front && <Customer key={`c${run.index}`} index={run.index} scale={4} />}
        {front && (
          <div class={`rush-order rush-front${shake % 2 ? ' shake-a' : shake ? ' shake-b' : ''}`} data-plate={front.plate}>
            <Picture name={spriteFor(dish, front.plate)} scale={5} />
            {front.big && <strong class="rush-big">{T.big.replace('{n}', String(setup.bigTaps - run.progress))}</strong>}
            {front.special && <strong class="rush-special" data-special={front.special}>{UI_TEXT.specials.names[front.special]}</strong>}
          </div>
        )}
        {ahead.map((o, i) => (
          <div class="rush-order rush-next" key={run.index + 1 + i}>
            <Picture name={spriteFor(dish, o.plate)} scale={3} />
          </div>
        ))}
      </div>
      {flash && (
        <p key={flash.n} class={`rush-pop rush-pop-${flash.kind}`} aria-hidden="true">
          {flash.kind === 'wrong' ? '✗' : flash.kind === 'ignored' ? '…' : `+${flash.gain / 2}`}
        </p>
      )}
      {fire && effects && <div class="rush-flames" aria-hidden="true" />}
      <p class="rush-banner" role="status">
        {phase.kind === 'count' ? T.countdown[phase.step] : phase.kind === 'paused' ? T.paused : last ? T.lastOrders : fire ? T.onFire : locked ? T.wrong : ''}
      </p>
      <div class={`rush-plates${locked ? ' locked' : ''}`} style={{ gridTemplateColumns: `repeat(${setup.plates}, 1fr)` }}>
        {plates.map((p) => (
          <button
            type="button"
            key={p}
            class="rush-plate"
            aria-label={`${text(PLATE_NAMES[dish]?.[p] ?? '')} (${T.keyHint.replace('{key}', KEYS[p]!)})`}
            onPointerDown={(e) => {
              e.preventDefault();
              tap(p, e.timeStamp);
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            <Picture name={spriteFor(dish, p)} scale={4} />
            <span class="rush-key">{KEYS[p]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
