import { describe, it, expect, vi, afterEach } from 'vitest';
import { parseRedditTop, fetchTopPosts } from './reddit';

const sampleJson = {
  data: {
    children: [
      { data: { title: 'Frame announced tomorrow', score: 99, permalink: '/r/SteamFrame/a' } },
      { data: { title: 'Source?', score: 42, permalink: '/r/SteamFrame/b' } },
      { data: { title: 'Third post', score: 10, permalink: '/r/SteamFrame/c' } },
    ],
  },
};

describe('parseRedditTop', () => {
  it('maps children to RedditPost objects with absolute permalinks', () => {
    const posts = parseRedditTop(sampleJson, 5);
    expect(posts[0]).toEqual({
      title: 'Frame announced tomorrow',
      score: 99,
      permalink: 'https://www.reddit.com/r/SteamFrame/a',
    });
  });

  it('respects the limit', () => {
    expect(parseRedditTop(sampleJson, 2)).toHaveLength(2);
  });

  it('returns an empty array for malformed input', () => {
    expect(parseRedditTop({}, 5)).toEqual([]);
  });
});

describe('fetchTopPosts', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fetches and parses posts', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleJson,
    });
    vi.stubGlobal('fetch', fetchMock);
    const posts = await fetchTopPosts(2);
    expect(posts).toHaveLength(2);
    expect(posts[0].title).toBe('Frame announced tomorrow');
    expect(fetchMock.mock.calls[0][0]).toContain('limit=2');
  });

  it('throws when the response is not ok', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    await expect(fetchTopPosts(2)).rejects.toThrow(/503/);
  });
});
