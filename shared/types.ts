export interface RedditPost {
  title: string;
  score: number;
  permalink: string;
}

export interface Bulletin {
  date: string;
  generatedAt: string;
  posts: RedditPost[];
  headline: string;
  sentences: string[];
}
