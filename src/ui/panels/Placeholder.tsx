import { UI_TEXT } from '../../content/text';
import { demoDecision } from '../demoDecisions';
import type { PanelProps } from './types';

export function Placeholder({ enqueue }: PanelProps) {
  return (
    <>
      <p>{UI_TEXT.panelPlaceholder}</p>
      <button type="button" class="dev-button" onClick={() => enqueue([demoDecision()])}>
        {UI_TEXT.openDemoSheet}
      </button>
    </>
  );
}
