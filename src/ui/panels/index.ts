import type { FunctionComponent } from 'preact';
import type { TabId } from '../../content/text';
import { PeoplePanel } from './PeoplePanel';
import { Placeholder } from './Placeholder';
import type { PanelProps } from './types';

export const PANELS: Readonly<Record<TabId, FunctionComponent<PanelProps>>> = {
  stall: Placeholder,
  menu: Placeholder,
  people: PeoplePanel,
  supplies: Placeholder,
  empire: Placeholder,
};
