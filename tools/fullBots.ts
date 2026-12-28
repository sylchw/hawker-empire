import type { Action } from '../src/sim/actions';
import { bidLimits, setupCostCents } from '../src/sim/bidding';
import { outletBlocker, overseasBlocker, secondStallBlocker, unitBlocker } from '../src/sim/branches';
import { CITIES } from '../src/content/overseas';
import { monthIndex } from '../src/sim/calendar';
import { eventById } from '../src/sim/events';
import { startMonthOf } from '../src/sim/opening';
import type { GameState } from '../src/sim/state';
import { EMPIRE_BUFFER, empireStep, M1_BOTS, type M1Bot } from './m1Bots.ts';

const balanced = M1_BOTS.find((b) => b.name === 'balanced')!;
const GROWTH: readonly Action['type'][] = ['openSecondStall', 'openUnit', 'trainAssistant', 'closeSite', 'openKitchen', 'setKitchenShare', 'openOutlet', 'openOverseas'];
const withoutGrowth = (acts: readonly Action[]) => acts.filter((a) => !GROWTH.includes(a.type));

/** Grows as soon as it can afford to, with no buffer, and never closes a site. */
export const overexpander: M1Bot = {
  ...balanced,
  name: 'overexpander',
  decide: (s, rng) => {
    const base = withoutGrowth(balanced.decide(s, rng));
    if (!s.stall || s.stall.fair || s.month - startMonthOf(s) < 6) return base;
    const setup = setupCostCents(s.month);
    const a = s.crew.assistant;
    if (a && (a.trained ?? 0) === 0 && (s.crew.trainingMonths ?? 0) === 0 && s.cashCents >= 50_000) return [...base, { type: 'trainAssistant' }];
    if (secondStallBlocker(s) === null) return [...base, { type: 'openSecondStall', centre: s.stall.centre === 'cbdFoodCentre' ? 'estateMarket' : 'cbdFoodCentre', dish: s.stall.dish }];
    for (const c of ['estateCoffeeShop', 'mallFoodCourt']) {
      if (unitBlocker(s, c) === null && s.cashCents >= setup) return [...base, { type: 'openUnit', centre: c, dish: s.stall.dish }];
    }
    const more: Action[] = empireStep(s, 0, 0).filter((a) => a.type !== 'openOutlet' && a.type !== 'openOverseas');
    // It runs every outlet itself and goes to the furthest city it can pay for first.
    const outlet = ['heartlandMall', 'cityMall', 'airportOutlet'].find((c) => outletBlocker(s, c, false) === null);
    if (outlet) more.push({ type: 'openOutlet', centre: outlet, franchise: false });
    const city = [...CITIES].reverse().find((c) => overseasBlocker(s, c.id) === null);
    if (city) more.push({ type: 'openOverseas', city: city.id });
    return [...base, ...more];
  },
};

/** The choice a player who knows what is coming would make for each scheduled event. */
const FORESIGHT_CHOICES: Readonly<Record<string, string>> = {
  haze2015: 'masks',
  starGuide2016: 'polish',
  covid2020: 'delivery',
  covid2021: 'delivery',
  seafoodCut2021: 'changeMenu',
  cashless2020: 'accept',
  unesco2020: 'story',
  chickenBan2022: 'frozen',
  prices2023: 'raise',
  gst2023: 'passOn',
  gst2024: 'passOn',
  energy2026: 'lockIn',
  vouchers2026: 'signUp',
  rentHelp2026: 'keep',
  ltvp2025: 'notNow',
  hawkerTraining2020: 'notNow',
  succession2022: 'decline',
  bidRule2024: 'keepCooking',
};

/** Hold back growth before the Covid years, and keep a backup supplier ready for the 2022 ban. */
const careful = (s: GameState) => s.month >= monthIndex(2019, 6) && s.month < monthIndex(2021, 9);

/** Months of tenders since the fair ended. */
const tenderMonths = (s: GameState) => Math.max(0, s.month - startMonthOf(s) - 2);

export const foresight: M1Bot = {
  ...balanced,
  name: 'foresight',
  // It also bids a little higher each month it goes without a stall, rather than repeating a losing bid.
  bid: (s) => {
    for (const id of ['estateMarket', 'quietNewTown', 'cbdFoodCentre']) {
      const o = s.tender?.centres.find((c) => c.centre === id);
      if (!o || s.tender!.triedCentres.includes(id)) continue;
      const pct = 115 + 12 * tenderMonths(s);
      const { max } = bidLimits(o);
      return { centre: id, cents: Math.min(max, Math.round((o.lastWinningBidCents * pct) / 1000) * 10) };
    }
    return null;
  },
  decide: (s, rng) => {
    const acts = careful(s) ? withoutGrowth(balanced.decide(s, rng)) : [...balanced.decide(s, rng)];
    if (s.month >= monthIndex(2022, 4) && s.month < monthIndex(2022, 11) && !s.supply.backup && s.stall && !s.stall.fair) acts.push({ type: 'setBackup', id: 'wetMarket' });
    if (s.month === monthIndex(2020, 3) && !s.delivery) acts.push({ type: 'setDelivery', on: true });
    if (!careful(s)) acts.push(...empireStep(s, EMPIRE_BUFFER.foresight, 3));
    return acts;
  },
  choose: (s, ids, rng) => {
    const pending = s.events.pending[0];
    const want = pending ? FORESIGHT_CHOICES[pending.eventId] : undefined;
    if (want && ids.includes(want)) return want;
    void eventById;
    return balanced.choose(s, ids, rng);
  },
};

export const FULL_BOTS: readonly M1Bot[] = [...M1_BOTS, overexpander, foresight];
