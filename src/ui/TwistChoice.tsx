import { TWIST_TEXT, TWISTS } from '../content/twists';
import { loadScrapbook, localStorageStore } from '../platform';
import { haveFor } from './looks';

interface Props {
  readonly chosen: string | undefined;
  readonly onChoose: (twist: string | undefined) => void;
}

/** Starting twists the scrapbook has unlocked, and what the locked ones need. */
export function TwistChoice({ chosen, onChoose }: Props) {
  const b = loadScrapbook(localStorageStore());
  const book = b.ok ? b.book : null;
  return (
    <fieldset class="title-twists">
      <legend>{TWIST_TEXT.heading}</legend>
      <label>
        <input type="radio" name="twist" checked={chosen === undefined} onChange={() => onChoose(undefined)} />
        <strong>{TWIST_TEXT.none}</strong> <span>{TWIST_TEXT.noneText}</span>
      </label>
      {TWISTS.map((t) => {
        const open = book !== null && haveFor(book, t.needs.kind) >= t.needs.count;
        return (
          <label key={t.id} class={open ? undefined : 'locked'}>
            <input type="radio" name="twist" disabled={!open} checked={chosen === t.id} onChange={() => onChoose(t.id)} />
            <strong>{t.name}</strong>{' '}
            <span>{open ? t.text : TWIST_TEXT.locked.replace('{need}', TWIST_TEXT.needs[t.needs.kind].replace('{n}', String(t.needs.count)))}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
