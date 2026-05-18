import type { RedditPost } from '../../shared/types';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'openai/gpt-4o-mini';

export function buildPrompt(posts: RedditPost[]): string {
  const list = posts.map((p, i) => `${i + 1}. ${p.title}`).join('\n');
  return [
    'You are a deadpan breaking-news anchor covering the imminent (but never-arriving)',
    'announcement of Valve\'s "Steam Frame" VR headset. The announcement is always',
    '"tomorrow" and never actually happens. Treat it as urgent developing news.',
    '',
    "Today's top posts from r/SteamFrame (use them as field reports):",
    list || '(no posts today)',
    '',
    'Write a short bulletin: a punchy all-caps-style headline and 4-6 short,',
    'self-contained sentences. Each sentence must read as a confident factual claim.',
    'Be dry and funny, never break character.',
    '',
    'Return ONLY a JSON object, no prose, no code fences:',
    '{"headline": string, "sentences": string[]}',
  ].join('\n');
}

export function parseLLMResponse(raw: string): { headline: string; sentences: string[] } {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) {
    throw new Error('LLM response contained no JSON object');
  }
  let parsed: { headline?: unknown; sentences?: unknown };
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    throw new Error('LLM response was not valid JSON');
  }
  if (typeof parsed.headline !== 'string' || !Array.isArray(parsed.sentences)) {
    throw new Error('LLM response missing headline or sentences');
  }
  return {
    headline: parsed.headline,
    sentences: parsed.sentences.map((s: unknown) => String(s)),
  };
}

export async function callOpenRouter(prompt: string): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not set');
  }
  const model = process.env.OPENROUTER_MODEL ?? DEFAULT_MODEL;
  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
    }),
  });
  if (!res.ok) {
    throw new Error(`OpenRouter failed: ${res.status}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? '';
}

export async function generateBulletin(
  posts: RedditPost[],
): Promise<{ headline: string; sentences: string[] }> {
  return parseLLMResponse(await callOpenRouter(buildPrompt(posts)));
}
