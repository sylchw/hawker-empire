import { FAME, type FameChannel } from '../content/fame';
import { monthIndex } from './calendar';
import { clamp, divRound, hashText } from './intmath';

export interface FameState {
  readonly buzz: number;
  readonly star: boolean;
  /** First month after a lost star that no longer hurts. */
  readonly lostStarUntil: number;
  /** A video month: demand spikes in this month only. */
  readonly videoMonth: number;
}

/** A fame channel that moved demand this month, for the report. */
export interface FameLine {
  readonly channel: FameChannel;
  readonly demandPct: number;
}

export const newFame = (): FameState => ({ buzz: 0, star: false, lostStarUntil: -1, videoMonth: -1 });

const at = (d: { year: number; month: number }) => monthIndex(d.year, d.month);

/** Each channel's demand change this month. */
export function fameLines(f: FameState, month: number): FameLine[] {
  const lines: FameLine[] = [];
  const buzz = divRound(f.buzz * FAME.demandPerBuzzPct, 1);
  if (buzz > 0) lines.push({ channel: month >= at(FAME.blogsFrom) ? 'blog' : 'wordOfMouth', demandPct: buzz });
  if (f.star) lines.push({ channel: 'star', demandPct: FAME.starDemandPct });
  if (month < f.lostStarUntil) lines.push({ channel: 'lostStar', demandPct: FAME.lostStarDemandPct });
  if (month === f.videoMonth) lines.push({ channel: 'video', demandPct: FAME.videoDemandPct });
  return lines;
}

export const fameDemandPct = (f: FameState, month: number): number => Math.max(0, 100 + fameLines(f, month).reduce((s, l) => s + l.demandPct, 0));

export const fameQualityPct = (f: FameState): number => (f.star ? FAME.starQualityPct : 100);

export interface FameMonth {
  readonly seed: string;
  readonly month: number;
  readonly reputation: number;
  /** Event fame points running this month. */
  readonly eventFame: number;
  /** Hygiene grade on the sign, for the star guide. */
  readonly grade: string | null;
  /** Extra buzz a month, from the Social savvy trick. */
  readonly bonus?: number;
}

/** Ends a month: buzz fades and grows, the guide judges each July, and a video may go viral next month. */
export function stepFame(f: FameState, m: FameMonth): FameState {
  const blog = m.month >= at(FAME.blogsFrom) ? FAME.blogBoostPct : 100;
  const word = m.reputation > FAME.wordOfMouthFrom ? divRound((m.reputation - FAME.wordOfMouthFrom) * FAME.wordOfMouthPer10, 10) : 0;
  const events = divRound(m.eventFame * FAME.buzzPerEventPoint * blog, 100);
  const buzz = clamp(f.buzz - divRound(f.buzz * FAME.fadePct, 100) + word + events + (m.bonus ?? 0), 0, FAME.maxBuzz);
  const roll = (what: string) => hashText(`${m.seed}/fame/${what}/${m.month}`) % 100;
  let { star, lostStarUntil } = f;
  if (m.month >= at(FAME.starFrom) && (m.month % 12) + 1 === FAME.starMonth) {
    const clean = m.grade === null || m.grade === 'A' || m.grade === 'B';
    if (star && (m.reputation < FAME.keepReputation || !clean)) {
      star = false;
      lostStarUntil = m.month + 1 + FAME.lostStarMonths;
    } else if (!star && m.reputation >= FAME.starReputation && clean && roll('star') < FAME.starChancePct) star = true;
  }
  const videoChance = FAME.videoBaseChancePct + divRound(buzz * FAME.videoChancePerBuzz10, 10);
  const video = m.month + 1 >= at(FAME.videosFrom) && roll('video') < videoChance ? m.month + 1 : f.videoMonth;
  return { buzz, star, lostStarUntil, videoMonth: video };
}
