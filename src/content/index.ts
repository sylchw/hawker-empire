import { CENTRES, RIVALS } from './centres';
import { DISHES, INGREDIENTS, SIDES } from './dishes';
import { BASELINE_ASSISTANT } from './hiring';
import { ERAS, PRICE_LEVEL } from './eras';
import { EVENTS } from './events';
import { CROWD_SHIFT, TASTERS, TWISTS } from './recipe';
import { FIGHTER_RULES, MASTER_RULES, RIVAL_TEXT_KEYS } from './rivals';
import { SOURCES } from './sources';
import { STAFF_CANDIDATES, TRAITS } from './staff';
import { HELPER_CARDS, TICKET_TEMPLATES, TICKET_TEXT_KEYS } from './tickets';
import { STRINGS } from './strings';
import { SUPPLIERS } from './suppliers';
import type { ContentBundle } from './validate';

export const CONTENT: ContentBundle = {
  eras: { file: 'src/content/eras.ts', name: 'ERAS', items: ERAS },
  priceLevel: { file: 'src/content/eras.ts', name: 'PRICE_LEVEL', curve: PRICE_LEVEL },
  ingredients: { file: 'src/content/dishes.ts', name: 'INGREDIENTS', items: INGREDIENTS },
  sides: { file: 'src/content/dishes.ts', name: 'SIDES', items: SIDES },
  dishes: { file: 'src/content/dishes.ts', name: 'DISHES', items: DISHES },
  suppliers: { file: 'src/content/suppliers.ts', name: 'SUPPLIERS', items: SUPPLIERS },
  traits: { file: 'src/content/staff.ts', name: 'TRAITS', items: TRAITS },
  staff: { file: 'src/content/staff.ts', name: 'STAFF_CANDIDATES', items: [...STAFF_CANDIDATES, BASELINE_ASSISTANT] },
  centres: { file: 'src/content/centres.ts', name: 'CENTRES', items: CENTRES },
  rivals: { file: 'src/content/centres.ts', name: 'RIVALS', items: RIVALS },
  rivalRules: { file: 'src/content/rivals.ts', fighter: FIGHTER_RULES, master: MASTER_RULES, textKeys: RIVAL_TEXT_KEYS },
  sources: { file: 'src/content/sources.ts', name: 'SOURCES', items: SOURCES },
  events: { file: 'src/content/events.ts', name: 'EVENTS', items: EVENTS },
  recipe: { file: 'src/content/recipe.ts', tasters: TASTERS, twists: TWISTS, crowdShift: CROWD_SHIFT },
  tickets: { file: 'src/content/tickets.ts', templates: TICKET_TEMPLATES, cards: HELPER_CARDS, textKeys: TICKET_TEXT_KEYS },
  strings: { file: 'src/content/strings.ts', values: STRINGS },
};
