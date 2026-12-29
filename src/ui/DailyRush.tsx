import { useState } from 'preact/hooks';
import { DISHES } from '../content/dishes';
import { text } from '../content/strings';
import { DAILY_TEXT as T } from '../content/daily';
import { daysPlayed, loadDaily, localStorageStore, recordDaily } from '../platform';
import { dailyFor, dailyNumber, dailyState, shareText, type DailyResult } from '../sim/daily';
import { resultOf } from '../sim/lunchRush';
import { RushScreen } from './rush/RushScreen';
import './title.css';

/** The Daily Rush: the same rush for everyone today, counted once; earlier days are practice. */
export function DailyRush({ onBack, now = () => new Date() }: { readonly onBack: () => void; readonly now?: () => Date }) {
  const store = localStorageStore();
  const d = now();
  const today = dailyNumber(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const [n, setN] = useState(today);
  const [rec, setRec] = useState(() => loadDaily(store));
  const [playing, setPlaying] = useState(false);
  const [last, setLast] = useState<{ n: number; result: DailyResult; counted: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  const day = dailyFor(n);
  const counted = rec.results[String(n)];
  if (playing) {
    return (
      <RushScreen
        state={dailyState(day)}
        mode="normal"
        onDone={(_taps, run) => {
          const r = resultOf(run, 'normal');
          const result = { stars: r.stars, served: r.served, bestStreak: r.bestStreak };
          const saved = recordDaily(store, rec, n, today, result);
          setRec(saved.rec);
          setLast({ n, result, counted: saved.counted });
          setCopied(false);
          setPlaying(false);
        }}
      />
    );
  }
  const shown = last && last.n === n ? last.result : counted;
  const share = shown ? shareText(n, shown) : null;
  return (
    <main class="title daily">
      <h1>{T.heading.replace('{n}', String(n))}</h1>
      <p>{T.dish.replace('{dish}', text(DISHES.find((d) => d.id === day.dish)!.name))}</p>
      <p>{T.twists[day.twist]}</p>
      <p class="daily-days">{T.days.replace('{n}', String(daysPlayed(rec)))}</p>
      {n !== today && <p class="daily-note">{T.practiceNote}</p>}
      {last && last.n === n && <p role="status">{last.counted ? T.counted : T.practised}</p>}
      {share && (
        <div class="daily-share">
          <p>{share}</p>
          <button
            type="button"
            class="title-continue"
            onClick={() => {
              void navigator.clipboard?.writeText(share).then(() => setCopied(true), () => setCopied(false));
            }}
          >
            {copied ? T.copied : T.copy}
          </button>
        </div>
      )}
      <button type="button" class="title-continue" onClick={() => setPlaying(true)}>
        {n === today && !counted ? T.play : T.practise}
      </button>
      <div class="daily-days-nav" role="group" aria-label={T.otherDays}>
        <button type="button" disabled={n <= 1} onClick={() => setN(n - 1)}>
          {T.earlier}
        </button>
        <button type="button" disabled={n >= today} onClick={() => setN(n + 1)}>
          {T.later}
        </button>
      </div>
      <button type="button" class="daily-back" onClick={onBack}>
        {T.back}
      </button>
    </main>
  );
}
