import { expect, it } from 'vitest';
import { yearOf } from '../src/sim/calendar';
import { M1_BOTS, playM1 } from './m1Bots';

it('Balanced reaches stage 4, a coffee shop or food court, between 2018 and 2021', () => {
  const bot = M1_BOTS.find((b) => b.name === 'balanced')!;
  const years = Array.from({ length: 1000 }, (_, i) => playM1(bot, `full-${i}`, Number.POSITIVE_INFINITY).stage4Month)
    .filter((m): m is number => m !== null)
    .map(yearOf)
    .sort((a, b) => a - b);
  expect(years.length).toBeGreaterThan(500);
  const median = years[Math.floor(years.length / 2)]!;
  expect(median).toBeGreaterThanOrEqual(2018);
  expect(median).toBeLessThanOrEqual(2021);
  expect(years.filter((y) => y >= 2018 && y <= 2021).length / years.length).toBeGreaterThan(0.6);
}, 120_000);
