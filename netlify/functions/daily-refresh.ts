import type { Config } from '@netlify/functions';
import { fetchTopPosts } from '../lib/reddit';
import { generateBulletin } from '../lib/llm';
import { writeBulletin } from '../lib/store';
import { refreshBulletin } from '../lib/refresh';

export default async function handler(): Promise<Response> {
  const result = await refreshBulletin({
    fetchPosts: () => fetchTopPosts(5),
    generateBulletin,
    writeBulletin,
    now: () => new Date(),
    log: (message) => console.log(message),
  });
  return new Response(JSON.stringify(result), {
    status: result.ok ? 200 : 500,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const config: Config = {
  schedule: '@daily',
};
