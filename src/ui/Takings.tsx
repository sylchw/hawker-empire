import { useEffect, useRef } from 'preact/hooks';
import { UI_TEXT } from '../content/text';
import type { GameState } from '../sim/state';
import { formatCash, formatDate } from './format';

const T = UI_TEXT.takings;
const SHOW_FINAL_MS = 2_000;

interface Props {
  readonly state: GameState;
  readonly expectedPlates: number;
  readonly progress: () => number;
}

/** Takings rise with the coins during the month and land on the report figure at month end. */
export function Takings({ state, expectedPlates, progress }: Props) {
  const ref = useRef<HTMLParagraphElement>(null);
  const report = state.lastReport;
  const finalUntil = useRef(0);
  const seen = useRef(report);
  if (report !== seen.current) {
    seen.current = report;
    finalUntil.current = performance.now() + SHOW_FINAL_MS;
  }
  useEffect(() => {
    let id = 0;
    const frame = () => {
      const el = ref.current;
      if (el) {
        if (report && performance.now() < finalUntil.current) {
          el.textContent = T.final.replace('{month}', formatDate(report.month)).replace('{cash}', formatCash(report.revenueCents));
          el.dataset.final = String(report.revenueCents);
        } else {
          const plates = Math.floor(Math.min(1, progress()) * expectedPlates);
          el.textContent = T.live.replace('{cash}', formatCash(plates * state.priceCents));
          delete el.dataset.final;
        }
      }
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [report, expectedPlates, state.priceCents]);
  if (!state.stall) return null;
  return <p ref={ref} class="takings" aria-live="off" data-testid="takings" />;
}
