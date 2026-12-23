import { UI_TEXT } from '../content/text';
import { monthOf, yearOf } from '../sim';

const dollars = new Intl.NumberFormat('en-US');

export function formatDate(month: number): string {
  return `${UI_TEXT.months[monthOf(month) - 1]} ${yearOf(month)}`;
}

export function formatCash(cents: number): string {
  const d = Math.round(Math.abs(cents) / 100);
  return `${cents < 0 ? '-' : ''}$${dollars.format(d)}`;
}

export function formatPrice(cents: number): string {
  return `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}
