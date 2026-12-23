import { describe, expect, it } from 'vitest';
import { GAME_TITLE } from './text';

describe('text', () => {
  it('has a title', () => {
    expect(GAME_TITLE).toBe('Hawker Empire');
  });
});
