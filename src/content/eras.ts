import type { Era, PriceCurve } from './types';

export const ERAS: readonly Era[] = [
  { id: 'streets', name: 'era.streets', fromYear: 1965, toYear: 1985 },
  { id: 'centres', name: 'era.centres', fromYear: 1986, toYear: 1996 },
  { id: 'bids', name: 'era.bids', fromYear: 1997, toYear: 2014 },
  { id: 'viral', name: 'era.viral', fromYear: 2015, toYear: 2026 },
];

export const PRICE_LEVEL: PriceCurve = [
  [1965, 10],
  [1975, 20],
  [1985, 32],
  [1997, 50],
  [2005, 56],
  [2015, 72],
  [2022, 86],
  [2025, 100],
  [2026, 104],
];
