import { expect, it } from 'vitest';
import { runFixedGames } from './fixedGames';

it('ten fixed games match their recorded results in Node', () => {
  const results = runFixedGames();
  expect(results).toHaveLength(10);
  expect(results).toMatchSnapshot();
});
