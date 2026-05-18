import { describe, it, expect } from 'vitest';
import { FALLBACK_BULLETIN } from '../../shared/fallback';

describe('FALLBACK_BULLETIN', () => {
  it('has a headline and at least one sentence', () => {
    expect(FALLBACK_BULLETIN.headline.length).toBeGreaterThan(0);
    expect(FALLBACK_BULLETIN.sentences.length).toBeGreaterThan(0);
  });

  it('has an empty posts array', () => {
    expect(FALLBACK_BULLETIN.posts).toEqual([]);
  });
});
