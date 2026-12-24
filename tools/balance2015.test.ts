import { expect, it } from 'vitest';
import { FULL_2015_BANDS, fullTable } from './balance2015';

it('all seven bots survive the full 2015 run inside their bands', () => {
  const out = fullTable(1000).filter((r) => r.survivalPct < FULL_2015_BANDS[r.bot]![0] || r.survivalPct > FULL_2015_BANDS[r.bot]![1]).map((r) => `${r.bot} ${r.survivalPct}%`);
  expect(out).toEqual([]);
}, 240_000);
