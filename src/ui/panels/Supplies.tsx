import { UI_TEXT } from '../../content/text';
import { demoDecision } from '../demoDecisions';
import type { PanelProps } from './types';

const devSheets = () => new URLSearchParams(window.location.search).has('sheet');

export function Supplies({ enqueue }: PanelProps) {
  return (
    <>
      <p>{UI_TEXT.suppliesSoon}</p>
      {devSheets() && (
        <button type="button" class="dev-button" onClick={() => enqueue([demoDecision()])}>
          {UI_TEXT.openDemoSheet}
        </button>
      )}
    </>
  );
}
