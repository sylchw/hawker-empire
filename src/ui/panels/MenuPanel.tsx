import { RecipePanel } from './RecipePanel';
import { Stall as OfferPanel } from './Stall';
import { TricksPanel } from './TricksPanel';
import type { PanelProps } from './types';

export function MenuPanel(props: PanelProps) {
  return (
    <>
      <OfferPanel {...props} />
      <RecipePanel {...props} />
      <TricksPanel {...props} />
    </>
  );
}
