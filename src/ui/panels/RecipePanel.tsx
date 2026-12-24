import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { DISHES, SIDES } from '../../content/dishes';
import { OFFER_TEXT } from '../../content/offer';
import { AREAS, RECIPE, TASTERS, TWISTS, reasonKeys, type Area } from '../../content/recipe';
import { text } from '../../content/strings';
import { UI_TEXT } from '../../content/text';
import type { EffortSplit } from '../../content/types';
import { loadScrapbook, localStorageStore } from '../../platform';
import { crowdAt, pairingId, recipeDishes, splitTotal, trialCostCents, type TasterVerdict } from '../../sim';
import { formatCash } from '../format';
import type { PanelProps } from './types';
import './recipe.css';

const T = UI_TEXT.recipe;
const DEFAULT_SPLIT: EffortSplit = { technique: 3, ingredients: 2, speed: 3, value: 2 };
const REVEAL_STEPS: number = RECIPE.revealMs.length;

/** Set by the Taste and Refine buttons so only a fresh tasting plays the reveal. */
const fresh = { reveal: false };

const tenths = (t: number): string => `${Math.floor(t / 10)}.${t % 10}`;
const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export function reasonText(v: TasterVerdict, dish?: string): string {
  if (v.direction === 'keep') return text(reasonKeys.keep(v.area));
  const complaint = text(reasonKeys.complaint(v.area, v.direction));
  return v.praise ? `${text(reasonKeys.praise(v.praise, dish))}, ${T.but} ${complaint}.` : `${capital(complaint)}.`;
}

function knownPairings(): readonly string[] {
  const book = loadScrapbook(localStorageStore());
  return book.ok ? book.book.pairingsFound : [];
}

function Stepper({ area, split, onChange }: { area: Area; split: EffortSplit; onChange: (s: EffortSplit) => void }) {
  const label = T.areas[area];
  const left = 10 - splitTotal(split);
  const set = (delta: number) => onChange({ ...split, [area]: split[area] + delta });
  return (
    <div class="recipe-row" role="group" aria-label={label}>
      <span class="recipe-row-label">{label}</span>
      <button type="button" class="recipe-step" aria-label={T.less(label)} disabled={split[area] <= 0} onClick={() => set(-1)}>
        −
      </button>
      <output class="recipe-points" aria-label={`${label} points`}>
        {split[area]}
      </output>
      <button type="button" class="recipe-step" aria-label={T.more(label)} disabled={left <= 0 || split[area] >= 10} onClick={() => set(1)}>
        +
      </button>
    </div>
  );
}

/** Unfinished choices survive a tab change within the same tasting. */
let draft: { key: string; dish: string; twist: string | null; split: EffortSplit; side: string | null } | null = null;

export function RecipePanel({ model, dispatch }: PanelProps) {
  const state = model.state;
  const { project, launched, pairingsFound } = state.recipe;
  const crowd = crowdAt(state);
  const dishes = recipeDishes();
  const draftKey = `${state.seed}/${project ? project.tastings : 0}/${launched ? 1 : 0}`;
  const saved = draft?.key === draftKey ? draft : null;
  const [dishId, setDishId] = useState(() => saved?.dish ?? (launched && dishes.includes(launched.dish) ? launched.dish : (dishes[0] ?? '')));
  const [twist, setTwist] = useState<string | null>(saved ? saved.twist : null);
  const [split, setSplit] = useState<EffortSplit>(saved?.split ?? (project ? project.split : DEFAULT_SPLIT));
  const [side, setSide] = useState<string | null>(saved ? saved.side : project ? project.side : null);
  useEffect(() => {
    draft = { key: draftKey, dish: dishId, twist, split, side };
  }, [draftKey, dishId, twist, split, side]);
  const [step, setStep] = useState<number>(REVEAL_STEPS);
  const [known] = useState(knownPairings);
  const activeDish = project ? project.dish : dishId;
  const dish = DISHES.find((d) => d.id === activeDish);

  const tastings = project ? project.tastings : 0;
  const [run, setRun] = useState(0);
  useLayoutEffect(() => {
    if (!project || !fresh.reveal) return;
    fresh.reveal = false;
    setStep(0);
    setRun((n) => n + 1);
  }, [tastings]);
  const tastersRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (run === 0) return;
    tastersRef.current?.scrollIntoView({ block: 'start' });
    const ids = RECIPE.revealMs.map((ms, i) => window.setTimeout(() => setStep((s) => Math.max(s, i + 1)), ms));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [run]);

  useEffect(() => {
    if (run === 0 || step === 0) return;
    const block = tastersRef.current;
    const latest = step >= REVEAL_STEPS ? block?.querySelector('.recipe-total') : block?.querySelectorAll('.recipe-taster')[step - 1];
    latest?.scrollIntoView({ block: 'nearest' });
  }, [step, run]);

  const isKnown = (sideId: string) => known.includes(pairingId(activeDish, sideId)) || pairingsFound.includes(pairingId(activeDish, sideId));
  const refines = project ? project.tastings - 1 : 0;
  const cost = trialCostCents(state, project ? refines + 1 : 0, side);
  const canPay = state.cashCents >= cost;
  const locked = project !== null && project.lastMonth >= state.month;
  const maxed = project !== null && refines >= RECIPE.maxRefines;
  const ready = splitTotal(split) === 10;

  const taste = () => {
    fresh.reveal = true;
    const ok = project
      ? dispatch({ type: 'recipeRefine', split, side })
      : dispatch({ type: 'recipeStart', dish: dishId, twist, split, side });
    if (!ok) fresh.reveal = false;
  };
  const skip = () => setStep(REVEAL_STEPS);
  const pickDish = (id: string) => {
    setDishId(id);
    setTwist(null);
    setSide(null);
  };

  const twists = TWISTS.filter((t) => t.dish === dishId);
  const tasting = project?.tasting;

  return (
    <div class="recipe">
      <p class="recipe-line">{crowd ? T.crowdHint[crowd] : T.crowdNone}</p>
      <p class="recipe-line recipe-know">
        {T.knowHow}: <strong>{state.knowHow}</strong>
      </p>
      {launched && !project && <p class="recipe-line">{T.launched(text(DISHES.find((d) => d.id === launched.dish)?.name ?? ''), tenths(launched.scoreTenths))}</p>}

      {project && tasting && (
        <section ref={tastersRef} class="recipe-block recipe-scores" aria-label={T.scoreTitle} onClick={step < REVEAL_STEPS ? skip : undefined}>
          <h3>
            {T.projectTitle} {text(dish?.name ?? '')}
            {project.twist ? ` · ${text(TWISTS.find((t) => t.id === project.twist)?.name ?? '')}` : ''}
          </h3>
          {state.offer.storage === 'frozen' && <p class="recipe-line">{OFFER_TEXT.tasterFrozen}</p>}
          <ul class="recipe-tasters">
            {TASTERS.map((t, i) => {
              const v = tasting.verdicts[i]!;
              const shown = step > i;
              return (
                <li key={t.id} class="recipe-taster" data-shown={shown}>
                  <span class="recipe-taster-name">{text(t.name)}</span>
                  {shown ? (
                    <>
                      <span class="recipe-taster-score">{tenths(v.scoreTenths)}</span>
                      <span class="recipe-taster-reason">{reasonText(v, project.dish)}</span>
                      {v.direction !== 'keep' && (
                        <span class="recipe-chip">
                          {T.change[v.direction]} {T.areas[v.area]}
                        </span>
                      )}
                    </>
                  ) : (
                    <span class="recipe-taster-reason">{T.judging}</span>
                  )}
                </li>
              );
            })}
          </ul>
          {step >= REVEAL_STEPS ? (
            <>
              <p class="recipe-total" role="status">
                {T.dishScore}: <strong>{tenths(tasting.scoreTenths)}</strong> {T.outOf}
              </p>
              {tasting.pairing && (
                <p class="recipe-pairing">
                  {T.pairingFound(text(SIDES.find((s) => s.id === tasting.pairing)?.name ?? ''))}
                </p>
              )}
            </>
          ) : (
            <button type="button" class="recipe-button recipe-skip" onClick={skip}>
              {T.skip}
            </button>
          )}
        </section>
      )}

      {project && step >= REVEAL_STEPS && (
        <div class="recipe-actions">
          <button type="button" class="recipe-button recipe-primary" onClick={() => dispatch({ type: 'recipeLaunch' })}>
            {T.launch}
          </button>
          <button type="button" class="recipe-button" onClick={() => dispatch({ type: 'recipeDrop' })}>
            {T.drop}
          </button>
        </div>
      )}

      {!project && (
        <section class="recipe-block" aria-label={T.dish}>
          <h3>{T.dish}</h3>
          <div class="recipe-choices">
            {dishes.map((id) => (
              <button type="button" key={id} class="recipe-button" aria-pressed={id === dishId} onClick={() => pickDish(id)}>
                {text(DISHES.find((d) => d.id === id)?.name ?? id)}
              </button>
            ))}
          </div>
          <h3>{T.twist}</h3>
          <div class="recipe-choices">
            <button type="button" class="recipe-button" aria-pressed={twist === null} onClick={() => setTwist(null)}>
              {T.noTwist}
            </button>
            {twists.map((t) => (
              <button type="button" key={t.id} class="recipe-button" aria-pressed={twist === t.id} onClick={() => setTwist(t.id)}>
                {text(t.name)}
              </button>
            ))}
          </div>
        </section>
      )}

      {(!project || step >= REVEAL_STEPS) && !maxed && (
        <section class="recipe-block" aria-label={T.effort}>
          <h3>{T.effort}</h3>
          <p class="recipe-line" role="status">
            {T.pointsLeft(10 - splitTotal(split))}
          </p>
          {AREAS.map((a) => (
            <Stepper key={a} area={a} split={split} onChange={setSplit} />
          ))}
          <h3>{T.side}</h3>
          <div class="recipe-choices">
            <button type="button" class="recipe-button" aria-pressed={side === null} onClick={() => setSide(null)}>
              {T.noSide}
            </button>
            {SIDES.map((s) => (
              <button type="button" key={s.id} class="recipe-button" aria-pressed={side === s.id} onClick={() => setSide(s.id)}>
                {text(s.name)}
                {isKnown(s.id) && <span class="recipe-known">{T.known}</span>}
              </button>
            ))}
          </div>
          <button type="button" class="recipe-button recipe-primary" disabled={!ready || !canPay || locked} onClick={taste}>
            {project ? T.refine(formatCash(cost)) : T.taste(formatCash(cost))}
          </button>
          {!canPay && <p class="recipe-line">{T.noCash}</p>}
          {locked && <p class="recipe-line">{T.nextMonth}</p>}
        </section>
      )}
      {maxed && step >= REVEAL_STEPS && <p class="recipe-line">{T.fullyRefined}</p>}
    </div>
  );
}
