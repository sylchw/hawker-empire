import { fx, returning, withReturn } from './randomCards';
import type { EventDef } from './types';

/** Choices that come back, from docs/events.md. Ref is the trigger card's number with a ">". */
export const RETURN_EVENTS: readonly EventDef[] = [
  returning({ id: 'studentReturns', ref: 'R22>', recalls: { event: 'hungryStudent', choice: 'feed' }, choices: [
    { id: 'thank', effects: [fx('reputation', 1, 6), fx('fame', 2, 3)] },
    { id: 'askHelp', effects: [fx('cashCents', 150_000, 1)] },
  ] }),
  returning({ id: 'reviewersReturn', ref: 'R2>', recalls: { event: 'fakeReviewers', choice: 'giveIn' }, choices: [
    { id: 'refuse', effects: [fx('reputation', -1, 3)] },
    { id: 'giveIn', effects: [fx('cashCents', -30_000, 1), fx('reputation', -1, 1, 1)] },
  ] }),
  returning({ id: 'loudestFan', ref: 'R5>', recalls: { event: 'waitArgument', choice: 'apologise' }, choices: [
    { id: 'thank', effects: [fx('demandPct', 6, 6)] },
    { id: 'freeMeal', effects: [fx('cashCents', -2_000, 1), fx('reputation', 1, 6), fx('demandPct', 3, 6)] },
  ] }),
  returning({ id: 'sourReview', ref: 'R5>>', recalls: { event: 'waitArgument', choice: 'standFirm' }, choices: [
    { id: 'reply', effects: [fx('reputation', -1, 2), fx('demandPct', -2, 2)] },
    { id: 'ignore', effects: [fx('demandPct', -6, 3)] },
  ] }),
  returning({ id: 'grandchildJob', ref: 'R21>', recalls: { event: 'missingRegular', choice: 'visit' }, choices: [
    { id: 'hire', effects: [fx('cashCents', -100_000, 12), fx('demandPct', 8, 12)] },
    { id: 'decline', effects: [fx('reputation', -1, 2)] },
  ] }),
  returning({ id: 'mastersDish', ref: 'R9>', recalls: { event: 'oldMasterRetires', choice: 'apprentice' }, choices: [
    { id: 'feature', effects: [fx('fame', 3, 4), fx('ingredientCostPct', 5, 4)] },
    { id: 'quiet', effects: [fx('reputation', 1, 6)] },
  ] }),
];

/** Which choice brings each return back, and how many months later. */
const LINKS: readonly (readonly [string, string, string, number, number])[] = [
  ['hungryStudent', 'feed', 'studentReturns', 96, 180],
  ['fakeReviewers', 'giveIn', 'reviewersReturn', 3, 12],
  ['waitArgument', 'apologise', 'loudestFan', 24, 60],
  ['waitArgument', 'standFirm', 'sourReview', 24, 60],
  ['missingRegular', 'visit', 'grandchildJob', 12, 36],
  ['oldMasterRetires', 'apprentice', 'mastersDish', 60, 120],
];

export function linkReturns(events: readonly EventDef[]): EventDef[] {
  return events.map((e) => LINKS.filter((l) => l[0] === e.id).reduce((acc, l) => withReturn(acc, l[1], l[2], l[3], l[4]), e));
}
