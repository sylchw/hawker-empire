import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { MONTH_MS } from '../content/timing';
import { advance, type Speed } from './clock';
import type { Decision } from './decision';
import type { Action, RewardMoment, RushTap } from '../sim';
import * as game from './game';

const KEY_SPEEDS: Readonly<Record<string, Speed>> = { '1': 1, '2': 2, '3': 4 };

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

export function useGame(
  initial: () => game.GameModel,
  onCommit?: (prev: game.GameModel, next: game.GameModel) => void,
  holdsClock: () => boolean = () => false,
) {
  const [model, setModel] = useState(initial);
  const ref = useRef(model);
  const elapsed = useRef(0);

  const commit = useCallback((next: game.GameModel) => {
    if (next === ref.current) return;
    const prev = ref.current;
    ref.current = next;
    setModel(next);
    onCommit?.(prev, next);
  }, []);

  useEffect(() => {
    let id = 0;
    let last = performance.now();
    const frame = () => {
      const now = performance.now();
      const m = ref.current;
      const step = advance(elapsed.current, m.speed, now - last, m.pending.length > 0 || m.state.tender !== null || m.playing !== null || holdsClock());
      last = now;
      elapsed.current = step.elapsedMs;
      if (step.months) commit(game.endMonth(m));
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [commit]);

  useEffect(() => {
    const onHidden = () => {
      if (document.hidden) commit(game.setSpeed(ref.current, 'paused'));
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => document.removeEventListener('visibilitychange', onHidden);
  }, [commit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || isTyping(e.target)) return;
      if (ref.current.pending.length > 0) return;
      const picked = KEY_SPEEDS[e.key];
      if (e.key === ' ') {
        // Keep Space from also clicking a focused button.
        e.preventDefault();
        if (e.type === 'keydown') commit(game.toggleSpeed(ref.current));
      } else if (picked && e.type === 'keydown') {
        commit(game.setSpeed(ref.current, picked));
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
    };
  }, [commit]);

  return {
    model,
    /** Share of the current month that has passed, 0 to 1. */
    monthProgress: (): number => elapsed.current / MONTH_MS,
    takeRewards: (): readonly RewardMoment[] => {
      const taken = game.takeRewards(ref.current);
      if (taken.rewards.length > 0) commit(taken.model);
      return taken.rewards;
    },
    setSpeed: (s: Speed) => commit(game.setSpeed(ref.current, s)),
    enqueue: (d: readonly Decision[]) => commit(game.enqueue(ref.current, d)),
    answer: (choiceId: string) => commit(game.answer(ref.current, choiceId)),
    finishRush: (taps: readonly RushTap[]) => commit(game.syncEvents(game.finishRush(ref.current, taps))),
    dispatch: (action: Action): boolean => {
      const applied = game.dispatch(ref.current, action);
      if (applied === ref.current) return false;
      commit(game.syncEvents(applied));
      return true;
    },
  };
}
