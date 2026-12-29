import { HIRING } from '../../content/hiring';
import { text } from '../../content/strings';
import { TRAITS } from '../../content/staff';
import { UI_TEXT } from '../../content/text';
import type { StaffCandidate } from '../../content/types';
import { candidateById, crewCapacityPct, monthlyWageCents, yearOf } from '../../sim';
import { formatCash, formatDate } from '../format';
import { regularById } from '../../sim/regulars';
import type { PanelProps } from './types';
import './people.css';
import { Succession } from './Succession';

const { people } = UI_TEXT;

type Level = 'low' | 'mid' | 'high';
const level = (v: number): Level => (v >= 70 ? 'high' : v >= 40 ? 'mid' : 'low');
const stat = (kind: 'skill' | 'speed' | 'stamina' | 'loyalty', v: number) => text(`staff.hint.${kind}.${level(v)}`);

function fatigueWords(f: number): string {
  return text(f < 25 ? 'staff.fatigue.fresh' : f < 50 ? 'staff.fatigue.warm' : f < 75 ? 'staff.fatigue.tired' : 'staff.fatigue.worn');
}

function loyaltyWords(l: number): string {
  return text(l >= 60 ? 'staff.loyalty.high' : l >= HIRING.warnLoyalty ? 'staff.loyalty.mid' : 'staff.loyalty.low');
}

function Meter({ label, value, words, tone }: { label: string; value: number; words: string; tone: 'good' | 'bad' }) {
  return (
    <div class="meter">
      <div class="meter-head">
        <span>{label}</span>
        <span class="meter-words">{words}</span>
      </div>
      <div class={`meter-bar meter-${tone}`} role="meter" aria-label={people.meter(label, value, words)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
        <div class="meter-fill" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function Traits({ c }: { c: StaffCandidate }) {
  const trait = TRAITS.find((t) => t.id === c.trait)!;
  return (
    <>
      <p class="trait">
        <strong>{text(trait.name)}.</strong> {text(trait.description)}
      </p>
      <ul class="trades">
        {(['skill', 'speed', 'stamina', 'loyalty'] as const).map((k) => (
          <li key={k}>
            <strong>{people.labels[k]}:</strong> {stat(k, c[k])}
          </li>
        ))}
      </ul>
    </>
  );
}

function Candidate({ c, year, onHire }: { c: StaffCandidate; year: number; onHire: () => void }) {
  return (
    <li class="candidate">
      <h4>{text(c.name)}</h4>
      <p class="wage">
        {people.wage}: {formatCash(monthlyWageCents(c.id, year))} {people.perMonth}
      </p>
      <Traits c={c} />
      <button type="button" class="action" onClick={onHire}>
        {people.hire} {text(c.name)}
      </button>
    </li>
  );
}

export function PeoplePanel({ model, dispatch, enqueue }: PanelProps) {
  const { state } = model;
  const crew = state.crew;
  const year = yearOf(state.month);
  const a = crew.assistant;
  return (
    <div class="people">
      {a ? (
        <section aria-label={people.teamHeading}>
          <h3>{people.teamHeading}</h3>
          <div class="member">
            <h4>{text(candidateById(a.id).name)}</h4>
            <p class="wage">
              {people.wage}: {formatCash(state.staffWagesCents)} {people.perMonth}
            </p>
            <Traits c={candidateById(a.id)} />
            <Meter label={people.tiredness} value={a.fatigue} words={fatigueWords(a.fatigue)} tone="bad" />
            <Meter label={people.loyalty} value={a.loyalty} words={loyaltyWords(a.loyalty)} tone="good" />
            <p>{people.trainedLevel.replace('{n}', String(a.trained ?? 0))}</p>
            {(crew.trainingMonths ?? 0) > 0 && <p>{people.training}</p>}
            <button type="button" class="action" disabled={(a.trained ?? 0) >= 2 || (crew.trainingMonths ?? 0) > 0} onClick={() => dispatch({ type: 'trainAssistant' })}>
              {(a.trained ?? 0) >= 2 ? people.fullyTrained : people.train}
            </button>
            <button type="button" class="action" onClick={() => dispatch({ type: 'dismiss' })}>
              {people.dismiss}
            </button>
          </div>
        </section>
      ) : (
        <section aria-label={people.heading}>
          <h3>{people.heading}</h3>
          <p>{people.intro}</p>
          <p>{people.applicants.replace('{n}', String(crew.offer.length))}</p>
          {crew.offer.length > 0 && (
            <ul class="candidates">
              {crew.offer.map((id) => (
                <Candidate key={id} c={candidateById(id)} year={year} onHire={() => dispatch({ type: 'hire', candidateId: id })} />
              ))}
            </ul>
          )}
        </section>
      )}
      <section aria-label={UI_TEXT.regulars.heading}>
        <h3>{UI_TEXT.regulars.heading}</h3>
        {state.regulars.list.length === 0 ? (
          <p>{UI_TEXT.regulars.none}</p>
        ) : (
          <ul class="regulars">
            {state.regulars.list.map((r) => (
              <li key={r.id}>
                <Meter label={regularById(r.id).name} value={r.heart} words={r.gifted ? UI_TEXT.regulars.gifted : UI_TEXT.regulars.told.replace('{n}', String(r.told))} tone="good" />
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-label={people.you}>
        <h3>{people.you}</h3>
        <Meter label={people.tiredness} value={crew.ownerFatigue} words={fatigueWords(crew.ownerFatigue)} tone="bad" />
        <p class="wage">
          {people.capacity}: {crewCapacityPct(crew)}%
        </p>
        {(crew.familyMonths ?? 0) > 0 ? (
          <p>{people.familyHelping}</p>
        ) : state.month < (crew.familyNext ?? 0) ? (
          <p>{people.familyBusy.replace('{date}', formatDate(crew.familyNext!))}</p>
        ) : (
          <button type="button" class="action" onClick={() => dispatch({ type: 'familyHelp' })}>
            {people.family}
          </button>
        )}
      </section>
      <Succession model={model} dispatch={dispatch} enqueue={enqueue} />
    </div>
  );
}
