import type { RedditPost } from '../../shared/types';

interface RedditChildData {
  title?: unknown;
  score?: unknown;
  permalink?: unknown;
}

interface RedditListing {
  data?: { children?: { data?: RedditChildData }[] };
}

function topUrl(limit: number): string {
  return `https://www.reddit.com/r/SteamFrame/top.json?t=day&limit=${limit}`;
}

export function parseRedditTop(json: unknown, limit: number): RedditPost[] {
  const children = (json as RedditListing)?.data?.children ?? [];
  return children
    .map((c) => c?.data)
    .filter((d): d is RedditChildData => Boolean(d))
    .slice(0, limit)
    .map((d) => ({
      title: String(d.title ?? ''),
      score: Number(d.score ?? 0),
      permalink: `https://www.reddit.com${String(d.permalink ?? '')}`,
    }));
}

export async function fetchTopPosts(limit: number): Promise<RedditPost[]> {
  const res = await fetch(topUrl(limit), {
    headers: { 'User-Agent': 'tomorrow-steamframe/1.0 (countdown site)' },
  });
  if (!res.ok) {
    throw new Error(`Reddit fetch failed: ${res.status}`);
  }
  return parseRedditTop(await res.json(), limit);
}
