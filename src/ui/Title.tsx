import type { SituationId } from '../content/situations';
import { useState } from 'preact/hooks';
import { OPENING } from '../content/opening';
import { text } from '../content/strings';
import { GAME_TITLE, UI_TEXT } from '../content/text';
import { DISHES } from '../content/dishes';
import { ScrapbookLooks } from './ScrapbookLooks';
import { DAILY_TEXT } from '../content/daily';
import { TwistChoice } from './TwistChoice';
import { canBeHalal } from '../sim/offer';
import './title.css';

const T = UI_TEXT.title;
const D = UI_TEXT.dishChoice;

interface Props {
  readonly canContinue: boolean;
  readonly pairings: number;
  readonly onContinue: () => void;
  readonly onDaily: () => void;
  readonly onStart: (dish: string, twist: string | undefined, situation: SituationId) => void;
}

export function Title({ canContinue, pairings, onContinue, onDaily, onStart }: Props) {
  const [choosing, setChoosing] = useState<SituationId | null>(null);
  const [twist, setTwist] = useState<string | undefined>(undefined);
  if (choosing) {
    return (
      <main class="title">
        <h1>{D.title}</h1>
        <p>{D.body}</p>
        <div class="title-cards">
          {OPENING.dishes.map((id) => (
            <button type="button" class="title-card" key={id} disabled={twist === 'halalFromDayOne' && !canBeHalal(id)} onClick={() => onStart(id, twist, choosing)}>
              <strong>{text(DISHES.find((d) => d.id === id)!.name)}</strong>
              <span>{D.dishes[id]}</span>
            </button>
          ))}
        </div>
        <TwistChoice chosen={twist} onChoose={setTwist} />
      </main>
    );
  }
  return (
    <main class="title">
      <h1>{GAME_TITLE}</h1>
      <p>{T.tagline}</p>
      {canContinue && (
        <button type="button" class="title-continue" onClick={onContinue}>
          {T.continue}
        </button>
      )}
      <h2>{T.choose}</h2>
      <div class="title-cards">
        <button type="button" class="title-card" onClick={() => setChoosing('2015')}>
          <strong>{T.situations.s2015.name}</strong>
          <span>{T.situations.s2015.blurb}</span>
        </button>
        <button type="button" class="title-card" onClick={() => setChoosing('1997')}>
          <strong>{T.situations.s1997.name}</strong>
          <span>{T.situations.s1997.blurb}</span>
        </button>
        {(['s1965'] as const).map((k) => (
          <button type="button" class="title-card" key={k} disabled aria-disabled="true">
            <strong>{T.situations[k].name}</strong>
            <span>{T.situations[k].blurb}</span>
            <em>{T.coming}</em>
          </button>
        ))}
      </div>
      <button type="button" class="title-card title-daily" onClick={onDaily}>
        <strong>{DAILY_TEXT.open}</strong>
        <span>{DAILY_TEXT.openBlurb}</span>
      </button>
      <p class="title-scrapbook">{T.scrapbook.replace('{n}', String(pairings)).replace('{total}', String(DISHES.reduce((n, d) => n + d.pairings.length, 0)))}</p>
      <ScrapbookLooks />
    </main>
  );
}
