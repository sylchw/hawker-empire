import { useState } from 'preact/hooks';
import { DISHES, SIDES } from '../content/dishes';
import { REGULAR_RULES } from '../content/regulars';
import { text } from '../content/strings';
import { UI_TEXT } from '../content/text';
import { regularById, waving } from '../sim/regulars';
import type { Action, GameState } from '../sim';
import './sheet.css';

const T = UI_TEXT.regulars;

/** A regular with something to say waves from the queue; a tap hears the next part of their story. */
export function WavingRegular({ state, dispatch }: { state: GameState; dispatch: (a: Action) => boolean }) {
  const [heard, setHeard] = useState<{ name: string; story: string; gift: string | null } | null>(null);
  const w = waving(state);
  if (heard) {
    return (
      <div class="sheet-backdrop">
        <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="regular-title">
          <h2 id="regular-title">{T.title.replace('{name}', heard.name)}</h2>
          <p>{heard.story}</p>
          {heard.gift && <p class="sheet-note">{heard.gift}</p>}
          <div class="sheet-choices">
            <button type="button" class="sheet-choice" onClick={() => setHeard(null)}>
              {T.close}
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (!w) return null;
  const def = regularById(w.id);
  const talk = () => {
    const story = def.story[w.told]!;
    const last = w.told === 2;
    const dish = state.stall ? DISHES.find((d) => d.id === state.stall!.dish) : undefined;
    const before = state.regulars.hints.length;
    if (!dispatch({ type: 'talkToRegular', id: w.id })) return;
    let gift: string | null = null;
    if (last) {
      gift = T.gift[def.gift].replace('{name}', def.name);
      if (def.gift === 'pairingHint') {
        const side = dish?.pairings.find((p) => !state.recipe.pairingsFound.includes(`${dish.id}:${p}`) && !state.regulars.hints.slice(0, before).includes(`${dish.id}:${p}`));
        gift = side ? gift.replace('{side}', text(SIDES.find((x) => x.id === side)!.name)) : null;
      }
    }
    setHeard({ name: def.name, story, gift });
  };
  return (
    <button type="button" class="regular-wave" onClick={talk} data-wait={REGULAR_RULES.waitMonths}>
      {T.waving.replace('{name}', def.name)}
    </button>
  );
}
