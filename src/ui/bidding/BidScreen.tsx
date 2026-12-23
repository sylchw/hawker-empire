import { useEffect, useState } from 'preact/hooks';
import { CENTRES } from '../../content/centres';
import { text } from '../../content/strings';
import { UI_TEXT } from '../../content/text';
import type { Action, GameState } from '../../sim';
import { bidLimits, breakEvenPlates, setupDueCents, type BidResult } from '../../sim/bidding';
import { formatCash } from '../format';
import '../sheet.css';
import './bidding.css';

const T = UI_TEXT.bidding;
const STEP = 5_000;
const REVEAL_MS = 450;
const fill = (t: string, vars: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');
const centreName = (id: string) => text(CENTRES.find((c) => c.id === id)?.name ?? id);

type Risk = keyof typeof T.risk;
const riskOf = (bid: number, assessed: number): Risk => (bid <= assessed ? 'fair' : bid <= assessed * 2 ? 'high' : 'wild');

interface Props {
  readonly state: GameState;
  readonly dispatch: (a: Action) => boolean;
  /** Called when the player has seen a winning result. */
  readonly onDone: (result: BidResult) => void;
}

function Envelopes({ result, onDone, onRetry, canRetry, onClose }: { result: BidResult; onDone: () => void; onRetry: () => void; canRetry: boolean; onClose: () => void }) {
  const [shown, setShown] = useState(0);
  const total = result.envelopes.length;
  useEffect(() => {
    if (shown >= total) return;
    const id = window.setTimeout(() => setShown(shown + 1), shown === total - 1 ? REVEAL_MS * 2 : REVEAL_MS);
    return () => window.clearTimeout(id);
  }, [shown, total]);
  const done = shown >= total;
  return (
    <div class="bid-envelopes" aria-label={T.opening}>
      <h3>{T.opening}</h3>
      <ol>
        {result.envelopes.slice(0, shown).map((e, i) => (
          <li key={i} class={e.bidder === 'player' ? 'mine' : ''}>
            <span>{e.bidder === 'player' ? T.yourEnvelope : fill(T.rivalEnvelope, { n: String(e.bidder) })}</span>
            <strong>{formatCash(e.cents)}</strong>
          </li>
        ))}
      </ol>
      {!done && (
        <div class="sheet-choices">
          <button type="button" class="sheet-choice" onClick={() => setShown(total)}>{T.skip}</button>
        </div>
      )}
      {done && (
        <>
          <p class="bid-outcome" role="status">{fill(result.won ? T.won : T.lost, { gap: formatCash(result.marginCents) })}</p>
          <div class="sheet-choices">
            {result.won ? (
              <button type="button" class="sheet-choice" onClick={onDone}>{T.openStall}</button>
            ) : (
              <>
                {canRetry && <button type="button" class="sheet-choice" onClick={onRetry}>{T.tryAnother}</button>}
                <button type="button" class="sheet-choice" onClick={onClose}>{T.close}</button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function BidScreen({ state, dispatch, onDone }: Props) {
  const tender = state.tender;
  const open = tender ? tender.centres.filter((c) => !tender.triedCentres.includes(c.centre)) : [];
  const [centre, setCentre] = useState(open[0]?.centre ?? '');
  const [bid, setBid] = useState(open[0]?.assessedRentCents ?? 0);
  const [revealing, setRevealing] = useState<BidResult | null>(null);

  const pick = (id: string) => {
    const offer = tender?.centres.find((c) => c.centre === id);
    if (!offer) return;
    setCentre(id);
    setBid(offer.assessedRentCents);
  };

  const place = () => {
    if (dispatch({ type: 'placeBid', centre, bidCents: bid })) setRevealing({ centre, month: state.month } as BidResult);
  };

  const result = revealing && state.lastBid && state.lastBid.centre === revealing.centre && state.lastBid.month === revealing.month ? state.lastBid : null;
  const offer = tender?.centres.find((c) => c.centre === centre);
  const setup = setupDueCents(state);

  return (
    <div class="sheet-backdrop">
      <div class="sheet bid-sheet" role="dialog" aria-modal="true" aria-labelledby="bid-title">
        <h2 id="bid-title">{T.title}</h2>
        {result ? (
          <Envelopes
            key={`${result.centre}-${result.month}-${result.playerCents}`}
            result={result}
            onDone={() => onDone(result)}
            canRetry={open.length > 0}
            onRetry={() => {
              setRevealing(null);
              const next = open[0];
              if (next) pick(next.centre);
            }}
            onClose={() => dispatch({ type: 'closeTender' })}
          />
        ) : (
          tender &&
          offer && (
            <>
              <p>{T.intro}</p>
              <div class="bid-centres" role="radiogroup" aria-label={T.title}>
                {tender.centres.map((c) => {
                  const tried = tender.triedCentres.includes(c.centre);
                  return (
                    <button type="button" role="radio" aria-checked={c.centre === centre} disabled={tried} class="bid-centre" key={c.centre} onClick={() => pick(c.centre)}>
                      <strong>{centreName(c.centre)}</strong>
                      <span>{T.footfall}: {c.footfall.toLocaleString('en-SG')}</span>
                      <span>{T.assessed}: {formatCash(c.assessedRentCents)}</span>
                      <span>{T.lastWin}: {formatCash(c.lastWinningBidCents)}</span>
                      {tried && <em>{T.tried}</em>}
                    </button>
                  );
                })}
              </div>
              <div class="bid-form">
                <span class="bid-label" id="bid-label">{T.yourBid}</span>
                <div class="bid-stepper" role="group" aria-labelledby="bid-label">
                  <button type="button" aria-label={T.less} onClick={() => setBid(Math.max(bidLimits(offer).min, bid - STEP))}>−</button>
                  <output aria-live="polite">{formatCash(bid)}</output>
                  <button type="button" aria-label={T.more} onClick={() => setBid(Math.min(bidLimits(offer).max, bid + STEP))}>+</button>
                </div>
                <p class={`bid-risk bid-risk-${riskOf(bid, offer.assessedRentCents)}`}>
                  {T.risk[riskOf(bid, offer.assessedRentCents)]} {T.term}
                </p>
                <p>{fill(T.breakEven, { plates: String(Math.ceil(breakEvenPlates(bid, state.priceCents, state.month) / 26)) })}</p>
                {setup > 0 && <p data-testid="bid-setup">{fill(T.setup, { cost: formatCash(setup) })}</p>}
                <p data-testid="bid-left">{fill(T.cashLeft, { cash: formatCash(state.cashCents - setup) })}</p>
                {state.cashCents - setup < bid * 3 && <p class="bid-risk bid-risk-wild" role="alert">{fill(T.thin, { months: String(Math.max(0, Math.floor((state.cashCents - setup) / bid))) })}</p>}
                <div class="sheet-choices">
                  <button type="button" class="sheet-choice primary" onClick={place}>{T.place}</button>
                  <button type="button" class="sheet-choice" onClick={() => dispatch({ type: 'closeTender' })}>{T.close}</button>
                </div>
              </div>
            </>
          )
        )}
      </div>
    </div>
  );
}
