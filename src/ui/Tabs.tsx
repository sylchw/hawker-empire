import { TABS, UI_TEXT, type TabId } from '../content/text';
import './tabs.css';

interface TabsProps {
  active: TabId;
  onSelect: (id: TabId) => void;
}

export function Tabs({ active, onSelect }: TabsProps) {
  return (
    <nav class="tabs" aria-label={UI_TEXT.tabsLabel}>
      {TABS.map((tab) => (
        <button
          type="button"
          key={tab.id}
          class="tab"
          aria-current={tab.id === active ? 'page' : undefined}
          onClick={() => onSelect(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
