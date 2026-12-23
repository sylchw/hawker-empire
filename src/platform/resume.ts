import { SAVE_TEXT } from '../content/saveText';
import { monthOf, yearOf } from '../sim/calendar';

export const BACKUP_SUGGESTION_AFTER_MS = 60 * 60 * 1000;

/** True once the player has spent an hour in the game. */
export const shouldSuggestBackup = (playedMs: number): boolean => playedMs >= BACKUP_SUGGESTION_AFTER_MS;

export const backupSuggestionText = (): string => SAVE_TEXT.backupSuggestion;

export function formatDollars(cents: number): string {
  const whole = Math.trunc(Math.abs(cents) / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${cents < 0 ? '-' : ''}$${whole}`;
}

export function monthLabel(month: number): string {
  return `${SAVE_TEXT.months[monthOf(month) - 1] ?? ''} ${yearOf(month)}`;
}

interface Resumable {
  readonly state: { readonly month: number; readonly cashCents: number; readonly finished?: boolean };
}

/** One plain sentence for the return screen. */
export function resumeLine(save: Resumable, nextUp?: string): string {
  const fill = (t: string, vars: Record<string, string>): string => t.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');
  const vars = { date: monthLabel(save.state.month), cash: formatDollars(save.state.cashCents) };
  if (save.state.finished) return fill(SAVE_TEXT.resumeFinished, vars);
  const next = nextUp?.trim();
  return fill(SAVE_TEXT.resume, vars) + (next ? fill(SAVE_TEXT.resumeNext, { next }) : '');
}
