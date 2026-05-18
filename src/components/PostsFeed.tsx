import type { RedditPost } from '../../shared/types';

export function PostsFeed({ posts }: { posts: RedditPost[] }) {
  if (posts.length === 0) {
    return null;
  }
  return (
    <section className="posts-feed">
      <h3>Today&apos;s field reports from r/SteamFrame</h3>
      <ul>
        {posts.map((post, i) => (
          <li key={i}>
            <a href={post.permalink} target="_blank" rel="noreferrer">
              {post.title}
            </a>{' '}
            <span className="score">▲ {post.score}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
