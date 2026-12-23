import type { FunctionComponent } from 'preact';
import type { TabId } from '../../content/text';
import { Placeholder } from './Placeholder';
import { Stall } from './Stall';
import type { PanelProps } from './types';

export const PANELS: Readonly<Record<TabId, FunctionComponent<PanelProps>>> = {
  stall: Stall,
  menu: Placeholder,
  people: Placeholder,
  supplies: Placeholder,
  empire: Placeholder,
};
