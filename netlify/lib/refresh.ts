import type { Bulletin, RedditPost } from '../../shared/types';

export interface RefreshDeps {
  fetchPosts: () => Promise<RedditPost[]>;
  generateBulletin: (posts: RedditPost[]) => Promise<{ headline: string; sentences: string[] }>;
  writeBulletin: (bulletin: Bulletin) => Promise<void>;
  now: () => Date;
  log: (message: string) => void;
}

export interface RefreshResult {
  ok: boolean;
  error?: string;
}

export async function refreshBulletin(deps: RefreshDeps): Promise<RefreshResult> {
  try {
    const posts = await deps.fetchPosts();
    const { headline, sentences } = await deps.generateBulletin(posts);
    const now = deps.now();
    await deps.writeBulletin({
      date: now.toISOString().slice(0, 10),
      generatedAt: now.toISOString(),
      posts,
      headline,
      sentences,
    });
    return { ok: true };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    deps.log(`refresh failed, keeping previous bulletin: ${error}`);
    return { ok: false, error };
  }
}
