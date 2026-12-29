import type { DailyTwist } from '../sim/daily';

export const DAILY_TEXT = {
  open: 'Daily Rush',
  openBlurb: 'One Lunch Rush a day, the same for everyone.',
  heading: 'Daily Rush {n}',
  dish: 'Today’s dish: {dish}',
  twists: {
    none: 'No twist today: just you and the queue.',
    secondWok: 'Twist: a second wok is ready, so your first wrong plate keeps the streak.',
    quickHands: 'Twist: quick hands, so a wrong plate locks for only a moment.',
    auntieStepsIn: 'Twist: Auntie steps in to help at the counter.',
    kopiBreak: 'Twist: a kopi break before the rush, so the recipe is faster.',
  } as Record<DailyTwist, string>,
  days: 'Days played: {n}',
  practiceNote: 'An earlier day: play it for practice. Only today’s rush counts.',
  counted: 'Counted for today.',
  practised: 'Practice only: today’s result was already counted, or this is another day.',
  play: 'Play today’s rush',
  practise: 'Play for practice',
  copy: 'Copy the result',
  copied: 'Copied',
  otherDays: 'Other days',
  earlier: 'Earlier day',
  later: 'Later day',
  back: 'Back to the title',
} as const;
