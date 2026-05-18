import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PostsFeed } from './PostsFeed';
import type { RedditPost } from '../../shared/types';

const posts: RedditPost[] = [
  { title: 'Frame leak', score: 99, permalink: 'https://www.reddit.com/a' },
];

describe('PostsFeed', () => {
  it('renders each post as a link to its permalink', () => {
    render(<PostsFeed posts={posts} />);
    const link = screen.getByRole('link', { name: /Frame leak/ });
    expect(link).toHaveAttribute('href', 'https://www.reddit.com/a');
  });

  it('renders nothing when there are no posts', () => {
    const { container } = render(<PostsFeed posts={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
