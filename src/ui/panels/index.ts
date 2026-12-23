import type { FunctionComponent } from 'preact';
import type { TabId } from '../../content/text';
import { Empire } from './Empire';
import { Placeholder } from './Placeholder';
import { RecipePanel } from './RecipePanel';
import { Stall } from './Stall';
import type { PanelProps } from './types';

export const PANELS: Readonly<Record<TabId, FunctionComponent<PanelProps>>> = {
  stall: Stall,
  menu: RecipePanel,
  people: Placeholder,
  supplies: Placeholder,
  empire: Empire,
};
