import type { FunctionComponent } from 'preact';
import type { TabId } from '../../content/text';
import { Empire } from './Empire';
import { PeoplePanel } from './PeoplePanel';
import { Supplies } from './Supplies';
import { MenuPanel } from './MenuPanel';
import { ReportPanel } from './ReportPanel';
import type { PanelProps } from './types';

export const PANELS: Readonly<Record<TabId, FunctionComponent<PanelProps>>> = {
  stall: ReportPanel,
  menu: MenuPanel,
  people: PeoplePanel,
  supplies: Supplies,
  empire: Empire,
};
