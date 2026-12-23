import { useMemo, useState } from 'preact/hooks';
import { UI_TEXT } from '../../content/text';
import { BEST_REASONS } from '../../sim';
import type { Decision } from '../decision';
import { demoDecision } from '../demoDecisions';
import { DecisionSheet } from '../DecisionSheet';
import { endMonth, newModel } from '../game';
import { Scene } from '../Scene';
import '../shell.css';
import { createFxController } from './controller';
import { EffectsLayer, FxToggles } from './EffectsLayer';
import { tallyItem } from './feed';
import type { FxItem } from './queue';

const t = UI_TEXT.fx.test;

export function EffectsTest() {
  const fx = useMemo(() => createFxController(), []);
  const model = useMemo(() => endMonth(newModel()), []);
  const [sheet, setSheet] = useState<Decision | null>(null);
  const report = model.state.lastReport;
  const best = [{ size: 'small', reason: BEST_REASONS.profit }] as const;
  const play = (item: FxItem) => () => fx.push([item]);
  const buttons: readonly (readonly [string, string, FxItem | null])[] = [
    ['tick', t.tick, { kind: 'tick', amountCents: 450 }],
    ['small', t.small, { kind: 'small', reason: t.reasonSmall }],
    ['medium', t.medium, { kind: 'medium', reason: t.reasonMedium, amountCents: 125_000 }],
    ['big', t.big, { kind: 'big', reason: t.reasonBig, amountCents: 1_250_000 }],
    ['tally', t.tally, report ? tallyItem(report, best, 1) : null],
    ['banner', t.banner, report ? tallyItem(report, best, 4) : null],
  ];
  return (
    <>
      <div class="fx-test">
        <h1>{t.title}</h1>
        <Scene game={model.state}>
          <FxToggles controller={fx} />
        </Scene>
        <div class="fx-test-buttons">
          {buttons.map(([id, label, item]) => (
            <button type="button" key={id} data-fx={id} onClick={item ? play(item) : undefined}>
              {label}
            </button>
          ))}
          <button type="button" data-fx="sheet" onClick={() => setSheet(demoDecision())}>
            {t.sheet}
          </button>
        </div>
      </div>
      <EffectsLayer controller={fx} />
      {sheet && <DecisionSheet key={sheet.id} decision={sheet} onChoose={() => setSheet(null)} />}
    </>
  );
}
