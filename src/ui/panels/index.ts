import type { FunctionComponent } from 'preact';
import type { TabId } from '../../content/text';
import { Placeholder } from './Placeholder';
import { RecipePanel } from './RecipePanel';
import type { PanelProps } from './types';

export const PANELS: Readonly<Record<TabId, FunctionComponent<PanelProps>>> = {
  stall: Placeholder,
  menu: RecipePanel,
  people: Placeholder,
  supplies: Placeholder,
  empire: Placeholder,
};
