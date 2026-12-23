import { FIRST_YEAR, LAST_YEAR } from '../content/situations';

/** Game months are counted from January 1965 = 0. */
export function monthIndex(year: number, month: number): number {
  return (year - FIRST_YEAR) * 12 + (month - 1);
}

export function yearOf(index: number): number {
  return FIRST_YEAR + Math.floor(index / 12);
}

export function monthOf(index: number): number {
  return (index % 12) + 1;
}

export const FINAL_MONTH = monthIndex(LAST_YEAR, 12);
