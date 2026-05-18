import { describe, it, expect, vi } from 'vitest';
import { refreshBulletin } from './refresh';
import type { Bulletin } from '../../shared/types';

const posts = [{ title: 't', score: 1, permalink: 'p' }];
const fixedNow = new Date('2026-05-18T09:00:00.000Z');

function baseDeps() {
  return {
    fetchPosts: vi.fn().mockResolvedValue(posts),
    generateBulletin: vi.fn().mockResolvedValue({ headline: 'H', sentences: ['s'] }),
    writeBulletin: vi.fn().mockResolvedValue(undefined),
    now: () => fixedNow,
    log: vi.fn(),
  };
}

describe('refreshBulletin', () => {
  it('writes a complete bulletin on success', async () => {
    const deps = baseDeps();
    const result = await refreshBulletin(deps);
    expect(result.ok).toBe(true);
    const written: Bulletin = deps.writeBulletin.mock.calls[0][0];
    expect(written).toEqual({
      date: '2026-05-18',
      generatedAt: '2026-05-18T09:00:00.000Z',
      posts,
      headline: 'H',
      sentences: ['s'],
    });
  });

  it('does NOT write when fetching posts fails', async () => {
    const deps = baseDeps();
    deps.fetchPosts = vi.fn().mockRejectedValue(new Error('reddit down'));
    const result = await refreshBulletin(deps);
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/reddit down/);
    expect(deps.writeBulletin).not.toHaveBeenCalled();
  });

  it('does NOT write when the LLM fails', async () => {
    const deps = baseDeps();
    deps.generateBulletin = vi.fn().mockRejectedValue(new Error('llm down'));
    const result = await refreshBulletin(deps);
    expect(result.ok).toBe(false);
    expect(deps.writeBulletin).not.toHaveBeenCalled();
  });
});
