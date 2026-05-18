# "Tomorrow" — Steam Frame Countdown Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a satirical website that perpetually counts down to a Steam Frame announcement that is always "tomorrow", refreshed daily with an LLM "breaking news" bulletin sourced from r/SteamFrame, where every sentence has a crack-pipe `[source?]` button.

**Architecture:** Static Vite + React + TypeScript frontend on Netlify. A Netlify Scheduled Function (`daily-refresh`) fetches Reddit and calls OpenRouter once a day, writing the result to Netlify Blobs. A regular Function (`get-bulletin`) serves the cached JSON. The countdown is pure client-side math against local midnight, so it resets and "rolls" automatically with no explicit reset code. Pure logic lives in dependency-injected helper modules so functions stay thin and testable.

**Tech Stack:** Vite, React 18, TypeScript, Vitest, @testing-library/react, jsdom, @netlify/functions, @netlify/blobs, OpenRouter API.

---

## File Structure

| File | Responsibility |
|------|----------------|
| `shared/types.ts` | Shared `RedditPost` and `Bulletin` types (used by frontend + functions) |
| `shared/fallback.ts` | Hardcoded fallback `Bulletin` for first-run / failure |
| `src/lib/countdown.ts` | Pure countdown math (next midnight, duration, "tomorrow" label) |
| `src/components/Countdown.tsx` | Live ticking countdown UI |
| `src/components/Bulletin.tsx` | Renders headline + sentences + `[source?]` crack-pipe reveal |
| `src/components/PostsFeed.tsx` | Renders the source Reddit posts as links |
| `src/App.tsx` | Page assembly + fetches bulletin on load |
| `src/styles.css` | Dark, Steam-ish theme |
| `netlify/lib/reddit.ts` | Fetch + parse r/SteamFrame top posts |
| `netlify/lib/llm.ts` | OpenRouter prompt build, call, response parse |
| `netlify/lib/refresh.ts` | Dependency-injected daily-refresh orchestration |
| `netlify/lib/store.ts` | Thin Netlify Blobs read/write adapter |
| `netlify/functions/daily-refresh.ts` | Scheduled function — wires real deps into `refresh.ts` |
| `netlify/functions/get-bulletin.ts` | Function — serves cached bulletin or fallback |
| `netlify.toml` | Netlify build config |
| `public/crack-pipe.png` | The crack pipe meme image asset |

---

## Task 1: Project Scaffold & Tooling

**Files:**
- Create: whole project scaffold via Vite
- Create: `shared/types.ts`
- Modify: `vite.config.ts`
- Create: `src/test/setup.ts`

- [ ] **Step 1: Scaffold the Vite project into the current directory**

Run:
```bash
npm create vite@latest . -- --template react-ts
npm install
```
Expected: Vite creates `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/`. If prompted about the non-empty directory, choose to ignore/continue (the only existing items are `.claude/` and `docs/`).

- [ ] **Step 2: Install test + Netlify dependencies**

Run:
```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
npm install @netlify/functions @netlify/blobs
```
Expected: installs succeed, packages appear in `package.json`.

- [ ] **Step 3: Initialise git**

Run:
```bash
git init
git add -A
git commit -m "chore: scaffold Vite React TypeScript project"
```
Expected: initial commit created. (Commit messages in this plan use NO `Co-Authored-By` trailer.)

- [ ] **Step 4: Create the test setup file**

Create `src/test/setup.ts`:
```ts
import '@testing-library/jest-dom';
```

- [ ] **Step 5: Add Vitest config to `vite.config.ts`**

Replace the contents of `vite.config.ts` with:
```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'netlify/**/*.test.ts'],
  },
});
```

- [ ] **Step 6: Add the `test` script to `package.json`**

In `package.json`, add to the `"scripts"` block:
```json
"test": "vitest run"
```

- [ ] **Step 7: Create shared types**

Create `shared/types.ts`:
```ts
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
```

- [ ] **Step 8: Verify the toolchain runs**

Run:
```bash
npm test
npm run build
```
Expected: `npm test` reports "No test files found" (exit 0 is fine, no failures). `npm run build` completes without errors.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "chore: add Vitest, Netlify deps, shared types"
```

---

## Task 2: Countdown Logic

**Files:**
- Create: `src/lib/countdown.ts`
- Test: `src/lib/countdown.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/lib/countdown.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { getNextMidnight, getMsUntilMidnight, formatDuration, getTomorrowLabel } from './countdown';

describe('countdown', () => {
  it('getNextMidnight returns the upcoming local midnight', () => {
    const now = new Date(2026, 4, 18, 22, 30, 0); // 18 May 2026, 22:30
    const midnight = getNextMidnight(now);
    expect(midnight.getDate()).toBe(19);
    expect(midnight.getHours()).toBe(0);
    expect(midnight.getMinutes()).toBe(0);
  });

  it('getMsUntilMidnight returns ms remaining until midnight', () => {
    const now = new Date(2026, 4, 18, 23, 0, 0); // exactly 1h before midnight
    expect(getMsUntilMidnight(now)).toBe(60 * 60 * 1000);
  });

  it('formatDuration formats ms as zero-padded HH:MM:SS', () => {
    expect(formatDuration(3661000)).toBe('01:01:01');
    expect(formatDuration(0)).toBe('00:00:00');
    expect(formatDuration(-5000)).toBe('00:00:00');
  });

  it('getTomorrowLabel returns tomorrow as a readable date', () => {
    const now = new Date(2026, 4, 18, 12, 0, 0);
    expect(getTomorrowLabel(now)).toBe('Tuesday, May 19, 2026');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- src/lib/countdown.test.ts`
Expected: FAIL — `countdown` module not found.

- [ ] **Step 3: Write the implementation**

Create `src/lib/countdown.ts`:
```ts
export function getNextMidnight(now: Date): Date {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return next;
}

export function getMsUntilMidnight(now: Date): number {
  return getNextMidnight(now).getTime() - now.getTime();
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function getTomorrowLabel(now: Date): string {
  const t = new Date(now);
  t.setDate(t.getDate() + 1);
  return t.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- src/lib/countdown.test.ts`
Expected: PASS — all 4 tests green.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add countdown math helpers"
```

---

## Task 3: Countdown Component

**Files:**
- Create: `src/components/Countdown.tsx`
- Test: `src/components/Countdown.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `src/components/Countdown.test.tsx`:
```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Countdown } from './Countdown';

describe('Countdown', () => {
  it('renders the "announced tomorrow" headline', () => {
    render(<Countdown />);
    expect(screen.getByText(/announced/i)).toBeInTheDocument();
    expect(screen.getByText(/tomorrow/i)).toBeInTheDocument();
  });

  it('renders a HH:MM:SS timer', () => {
    render(<Countdown />);
    expect(screen.getByTestId('timer').textContent).toMatch(/^\d{2}:\d{2}:\d{2}$/);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- src/components/Countdown.test.tsx`
Expected: FAIL — `Countdown` module not found.

- [ ] **Step 3: Write the implementation**

Create `src/components/Countdown.tsx`:
```tsx
import { useEffect, useState } from 'react';
import { getMsUntilMidnight, formatDuration, getTomorrowLabel } from '../lib/countdown';

export function Countdown() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="countdown">
      <p className="hero-line">
        The Steam Frame will be announced <strong>tomorrow</strong>
      </p>
      <p className="tomorrow-date">{getTomorrowLabel(now)}</p>
      <p className="timer" data-testid="timer">
        {formatDuration(getMsUntilMidnight(now))}
      </p>
    </div>
  );
}
```

Note: no explicit reset code is needed — once `now` crosses midnight, `getMsUntilMidnight` returns ~24h again and `getTomorrowLabel` rolls forward automatically.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- src/components/Countdown.test.tsx`
Expected: PASS — both tests green.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add live Countdown component"
```

---

## Task 4: Reddit Fetch & Parse

**Files:**
- Create: `netlify/lib/reddit.ts`
- Test: `netlify/lib/reddit.test.ts`

- [ ] **Step 1: Write the failing test**

Create `netlify/lib/reddit.test.ts`:
```ts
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
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleJson,
    }));
    const posts = await fetchTopPosts(2);
    expect(posts).toHaveLength(2);
    expect(posts[0].title).toBe('Frame announced tomorrow');
  });

  it('throws when the response is not ok', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    await expect(fetchTopPosts(2)).rejects.toThrow(/503/);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- netlify/lib/reddit.test.ts`
Expected: FAIL — `reddit` module not found.

- [ ] **Step 3: Write the implementation**

Create `netlify/lib/reddit.ts`:
```ts
import type { RedditPost } from '../../shared/types';

const TOP_URL = 'https://www.reddit.com/r/SteamFrame/top.json?t=day&limit=10';

export function parseRedditTop(json: unknown, limit: number): RedditPost[] {
  const children = (json as any)?.data?.children ?? [];
  return children
    .map((c: any) => c?.data)
    .filter(Boolean)
    .slice(0, limit)
    .map((d: any) => ({
      title: String(d.title ?? ''),
      score: Number(d.score ?? 0),
      permalink: `https://www.reddit.com${d.permalink ?? ''}`,
    }));
}

export async function fetchTopPosts(limit: number): Promise<RedditPost[]> {
  const res = await fetch(TOP_URL, {
    headers: { 'User-Agent': 'tomorrow-steamframe/1.0 (countdown site)' },
  });
  if (!res.ok) {
    throw new Error(`Reddit fetch failed: ${res.status}`);
  }
  return parseRedditTop(await res.json(), limit);
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- netlify/lib/reddit.test.ts`
Expected: PASS — all 5 tests green.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add Reddit top-posts fetch and parse"
```

---

## Task 5: LLM Helpers

**Files:**
- Create: `netlify/lib/llm.ts`
- Test: `netlify/lib/llm.test.ts`

- [ ] **Step 1: Write the failing test**

Create `netlify/lib/llm.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { buildPrompt, parseLLMResponse } from './llm';

const posts = [
  { title: 'Frame leak', score: 5, permalink: 'x' },
  { title: 'Release date confirmed?', score: 3, permalink: 'y' },
];

describe('buildPrompt', () => {
  it('includes every post title', () => {
    const prompt = buildPrompt(posts);
    expect(prompt).toContain('Frame leak');
    expect(prompt).toContain('Release date confirmed?');
  });

  it('asks for JSON with headline and sentences', () => {
    const prompt = buildPrompt(posts);
    expect(prompt).toContain('headline');
    expect(prompt).toContain('sentences');
  });
});

describe('parseLLMResponse', () => {
  it('parses plain JSON', () => {
    const out = parseLLMResponse('{"headline":"BREAKING","sentences":["one","two"]}');
    expect(out).toEqual({ headline: 'BREAKING', sentences: ['one', 'two'] });
  });

  it('parses JSON wrapped in code fences', () => {
    const out = parseLLMResponse('```json\n{"headline":"H","sentences":["s"]}\n```');
    expect(out).toEqual({ headline: 'H', sentences: ['s'] });
  });

  it('throws when required fields are missing', () => {
    expect(() => parseLLMResponse('{"headline":"H"}')).toThrow(/sentences/);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- netlify/lib/llm.test.ts`
Expected: FAIL — `llm` module not found.

- [ ] **Step 3: Write the implementation**

Create `netlify/lib/llm.ts`:
```ts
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
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();
  const parsed = JSON.parse(cleaned);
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
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- netlify/lib/llm.test.ts`
Expected: PASS — all 5 tests green.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add OpenRouter LLM bulletin helpers"
```

---

## Task 6: Fallback Bulletin

**Files:**
- Create: `shared/fallback.ts`
- Test: `src/lib/fallback.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/lib/fallback.test.ts`:
```ts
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
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- src/lib/fallback.test.ts`
Expected: FAIL — `fallback` module not found.

- [ ] **Step 3: Write the implementation**

Create `shared/fallback.ts`:
```ts
import type { Bulletin } from './types';

export const FALLBACK_BULLETIN: Bulletin = {
  date: '1970-01-01',
  generatedAt: '1970-01-01T00:00:00.000Z',
  posts: [],
  headline: 'BREAKING: STEAM FRAME ANNOUNCEMENT CONFIRMED FOR TOMORROW',
  sentences: [
    'Sources close to the matter indicate the announcement is imminent.',
    'Valve has declined to confirm, deny, or acknowledge the headset exists.',
    'Analysts agree tomorrow is the most likely day, as it has been every day prior.',
    'This bulletin will update once the daily field reports come in.',
  ],
};
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- src/lib/fallback.test.ts`
Expected: PASS — both tests green.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add fallback bulletin"
```

---

## Task 7: Refresh Orchestration

**Files:**
- Create: `netlify/lib/refresh.ts`
- Test: `netlify/lib/refresh.test.ts`

- [ ] **Step 1: Write the failing test**

Create `netlify/lib/refresh.test.ts`:
```ts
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
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- netlify/lib/refresh.test.ts`
Expected: FAIL — `refresh` module not found.

- [ ] **Step 3: Write the implementation**

Create `netlify/lib/refresh.ts`:
```ts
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
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- netlify/lib/refresh.test.ts`
Expected: PASS — all 3 tests green.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add daily-refresh orchestration"
```

---

## Task 8: Netlify Blobs Store Adapter

**Files:**
- Create: `netlify/lib/store.ts`

This is a thin adapter over the `@netlify/blobs` SDK with no branching logic, so it has no unit test — it is exercised end-to-end by the functions in Tasks 9–10.

- [ ] **Step 1: Write the implementation**

Create `netlify/lib/store.ts`:
```ts
import { getStore } from '@netlify/blobs';
import type { Bulletin } from '../../shared/types';

const STORE_NAME = 'bulletin';
const KEY = 'current';

export async function readBulletin(): Promise<Bulletin | null> {
  const store = getStore(STORE_NAME);
  return (await store.get(KEY, { type: 'json' })) as Bulletin | null;
}

export async function writeBulletin(bulletin: Bulletin): Promise<void> {
  const store = getStore(STORE_NAME);
  await store.setJSON(KEY, bulletin);
}
```

- [ ] **Step 2: Verify it type-checks via the build**

Run: `npm test`
Expected: PASS — all existing tests still green (no new tests; this confirms nothing broke).

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add Netlify Blobs store adapter"
```

---

## Task 9: daily-refresh Scheduled Function

**Files:**
- Create: `netlify/functions/daily-refresh.ts`

- [ ] **Step 1: Write the implementation**

Create `netlify/functions/daily-refresh.ts`:
```ts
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
```

- [ ] **Step 2: Verify nothing broke**

Run: `npm test`
Expected: PASS — all existing tests still green.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add daily-refresh scheduled function"
```

---

## Task 10: get-bulletin Function

**Files:**
- Create: `netlify/functions/get-bulletin.ts`

- [ ] **Step 1: Write the implementation**

Create `netlify/functions/get-bulletin.ts`:
```ts
import { readBulletin } from '../lib/store';
import { FALLBACK_BULLETIN } from '../../shared/fallback';

export default async function handler(): Promise<Response> {
  let bulletin = FALLBACK_BULLETIN;
  try {
    const stored = await readBulletin();
    if (stored) {
      bulletin = stored;
    }
  } catch (e) {
    console.log(`get-bulletin read failed, serving fallback: ${e}`);
  }
  return new Response(JSON.stringify(bulletin), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
```

- [ ] **Step 2: Verify nothing broke**

Run: `npm test`
Expected: PASS — all existing tests still green.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add get-bulletin function"
```

---

## Task 11: Bulletin Component

**Files:**
- Create: `src/components/Bulletin.tsx`
- Test: `src/components/Bulletin.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `src/components/Bulletin.test.tsx`:
```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Bulletin } from './Bulletin';
import type { Bulletin as BulletinData } from '../../shared/types';

const data: BulletinData = {
  date: '2026-05-18',
  generatedAt: '2026-05-18T09:00:00.000Z',
  posts: [],
  headline: 'BREAKING NEWS',
  sentences: ['First claim.', 'Second claim.'],
};

describe('Bulletin', () => {
  it('renders the headline and every sentence', () => {
    render(<Bulletin bulletin={data} />);
    expect(screen.getByText('BREAKING NEWS')).toBeInTheDocument();
    expect(screen.getByText(/First claim/)).toBeInTheDocument();
    expect(screen.getByText(/Second claim/)).toBeInTheDocument();
  });

  it('renders a [source?] button per sentence', () => {
    render(<Bulletin bulletin={data} />);
    expect(screen.getAllByRole('button', { name: /source/i })).toHaveLength(2);
  });

  it('reveals the crack pipe image when a [source?] button is clicked', async () => {
    render(<Bulletin bulletin={data} />);
    expect(screen.queryByAltText(/source/i)).not.toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: /source/i })[0]);
    expect(screen.getByAltText(/source/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Install the user-event test dependency**

Run: `npm install -D @testing-library/user-event`
Expected: install succeeds.

- [ ] **Step 3: Run the test to verify it fails**

Run: `npm test -- src/components/Bulletin.test.tsx`
Expected: FAIL — `Bulletin` module not found.

- [ ] **Step 4: Write the implementation**

Create `src/components/Bulletin.tsx`:
```tsx
import { useState } from 'react';
import type { Bulletin as BulletinData } from '../../shared/types';

export function Bulletin({ bulletin }: { bulletin: BulletinData }) {
  const [sourceOpen, setSourceOpen] = useState(false);

  return (
    <section className="bulletin">
      <h2>{bulletin.headline}</h2>
      {bulletin.sentences.map((sentence, i) => (
        <p key={i} className="claim">
          {sentence}{' '}
          <button
            type="button"
            className="source-btn"
            onClick={() => setSourceOpen(true)}
          >
            [source?]
          </button>
        </p>
      ))}
      {sourceOpen && (
        <div
          className="source-overlay"
          onClick={() => setSourceOpen(false)}
          role="presentation"
        >
          <img src="/crack-pipe.png" alt="source" />
          <p>Click anywhere to dismiss.</p>
        </div>
      )}
    </section>
  );
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `npm test -- src/components/Bulletin.test.tsx`
Expected: PASS — all 3 tests green.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add Bulletin component with crack-pipe source reveal"
```

---

## Task 12: PostsFeed Component

**Files:**
- Create: `src/components/PostsFeed.tsx`
- Test: `src/components/PostsFeed.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `src/components/PostsFeed.test.tsx`:
```tsx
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
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- src/components/PostsFeed.test.tsx`
Expected: FAIL — `PostsFeed` module not found.

- [ ] **Step 3: Write the implementation**

Create `src/components/PostsFeed.tsx`:
```tsx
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
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- src/components/PostsFeed.test.tsx`
Expected: PASS — both tests green.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add PostsFeed component"
```

---

## Task 13: App Assembly, Data Fetch & Styling

**Files:**
- Modify: `src/App.tsx` (replace scaffold contents)
- Modify: `src/main.tsx` (ensure it imports `styles.css`)
- Create: `src/styles.css`
- Test: `src/App.test.tsx`
- Delete: `src/App.css` and `src/index.css` (unused scaffold files)

- [ ] **Step 1: Write the failing test**

Create `src/App.test.tsx`:
```tsx
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from './App';

describe('App', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('renders the countdown immediately', () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<App />);
    expect(screen.getByTestId('timer')).toBeInTheDocument();
  });

  it('falls back to the fallback bulletin when the fetch fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<App />);
    expect(
      await screen.findByText(/STEAM FRAME ANNOUNCEMENT CONFIRMED/i),
    ).toBeInTheDocument();
  });

  it('renders the fetched bulletin when the fetch succeeds', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        date: '2026-05-18',
        generatedAt: '2026-05-18T09:00:00.000Z',
        posts: [],
        headline: 'LIVE BULLETIN',
        sentences: ['It is happening.'],
      }),
    }));
    render(<App />);
    expect(await screen.findByText('LIVE BULLETIN')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- src/App.test.tsx`
Expected: FAIL — `App` is not exported as a named export (the scaffold uses a default export).

- [ ] **Step 3: Replace `src/App.tsx`**

Replace the entire contents of `src/App.tsx` with:
```tsx
import { useEffect, useState } from 'react';
import { Countdown } from './components/Countdown';
import { Bulletin } from './components/Bulletin';
import { PostsFeed } from './components/PostsFeed';
import { FALLBACK_BULLETIN } from '../shared/fallback';
import type { Bulletin as BulletinData } from '../shared/types';

export function App() {
  const [bulletin, setBulletin] = useState<BulletinData>(FALLBACK_BULLETIN);

  useEffect(() => {
    fetch('/.netlify/functions/get-bulletin')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('bad response'))))
      .then((data: BulletinData) => setBulletin(data))
      .catch(() => {
        /* keep the fallback bulletin */
      });
  }, []);

  return (
    <main className="app">
      <header className="site-header">
        <h1>Steam Frame Countdown</h1>
        <p className="tagline">The official(ly unofficial) tracker.</p>
      </header>
      <Countdown />
      <Bulletin bulletin={bulletin} />
      <PostsFeed posts={bulletin.posts} />
      <footer className="site-footer">
        <p>Not affiliated with Valve. The announcement is always tomorrow.</p>
      </footer>
    </main>
  );
}

export default App;
```

- [ ] **Step 4: Update `src/main.tsx`**

Open `src/main.tsx`. Ensure it imports the new stylesheet and the `App` component. The import line for styles should read:
```tsx
import './styles.css';
```
Remove any `import './index.css'` line. The `App` import (`import App from './App'`) still works because `App.tsx` keeps a default export.

- [ ] **Step 5: Delete unused scaffold CSS**

Run:
```bash
rm -f src/App.css src/index.css
```
Expected: files removed. (If `src/App.tsx` still imported `./App.css`, Step 3 already removed that import by replacing the file.)

- [ ] **Step 6: Create `src/styles.css`**

Create `src/styles.css`:
```css
:root {
  --bg: #1b2838;
  --panel: #2a3f5a;
  --accent: #66c0f4;
  --text: #c7d5e0;
  --warn: #d94a4a;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: 'Motiva Sans', Arial, Helvetica, sans-serif;
}

.app {
  max-width: 720px;
  margin: 0 auto;
  padding: 2rem 1rem 4rem;
}

.site-header { text-align: center; }
.site-header h1 { color: #fff; margin-bottom: 0.25rem; }
.tagline { color: var(--accent); margin-top: 0; }

.countdown {
  background: var(--panel);
  border-radius: 8px;
  padding: 2rem 1rem;
  text-align: center;
  margin: 1.5rem 0;
}
.hero-line { font-size: 1.4rem; margin: 0 0 0.5rem; }
.hero-line strong { color: var(--accent); }
.tomorrow-date { color: var(--accent); margin: 0 0 1rem; }
.timer {
  font-size: 3rem;
  font-weight: bold;
  color: #fff;
  letter-spacing: 0.1em;
  margin: 0;
}

.bulletin {
  background: var(--panel);
  border-left: 4px solid var(--warn);
  border-radius: 4px;
  padding: 1rem 1.25rem;
  margin: 1.5rem 0;
}
.bulletin h2 { color: var(--warn); margin-top: 0; }
.claim { line-height: 1.6; }

.source-btn {
  background: none;
  border: none;
  color: var(--accent);
  cursor: pointer;
  font-size: inherit;
  padding: 0;
  text-decoration: underline;
}

.source-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 10;
}
.source-overlay img { max-width: 90vw; max-height: 70vh; }

.posts-feed { margin: 1.5rem 0; }
.posts-feed a { color: var(--accent); }
.score { color: #8aa; font-size: 0.85rem; }

.site-footer {
  text-align: center;
  color: #6b8299;
  font-size: 0.85rem;
  margin-top: 2rem;
}
```

- [ ] **Step 7: Run the tests to verify they pass**

Run: `npm test`
Expected: PASS — every test in the suite green, including the 3 new `App` tests.

- [ ] **Step 8: Verify the production build**

Run: `npm run build`
Expected: build completes with no TypeScript or bundler errors.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: assemble App page, data fetch, and dark theme"
```

---

## Task 14: Netlify Config, Crack Pipe Asset & Final Verification

**Files:**
- Create: `netlify.toml`
- Create: `public/crack-pipe.png`
- Create: `.gitignore` entry check

- [ ] **Step 1: Create `netlify.toml`**

Create `netlify.toml`:
```toml
[build]
  command = "npm run build"
  publish = "dist"
  functions = "netlify/functions"

[functions]
  node_bundler = "esbuild"
```
The schedule for `daily-refresh` is declared in the function file itself (`export const config = { schedule: '@daily' }` from Task 9), so no `[functions.daily-refresh]` block is needed here.

- [ ] **Step 2: Add the crack pipe image**

Save any crack pipe meme image (PNG) to `public/crack-pipe.png`. Vite copies everything in `public/` to the site root, so `Bulletin.tsx` can reference it as `/crack-pipe.png`. Any non-empty PNG at that path satisfies the requirement.

- [ ] **Step 3: Confirm `node_modules` and `dist` are git-ignored**

Open `.gitignore` (created by the Vite scaffold). Confirm it contains `node_modules` and `dist`. If `dist` is missing, add a line `dist`.

- [ ] **Step 4: Run the full test suite**

Run: `npm test`
Expected: PASS — every test green.

- [ ] **Step 5: Run the production build**

Run: `npm run build`
Expected: build succeeds; `dist/` is produced and `dist/crack-pipe.png` exists.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: add Netlify config and crack pipe asset"
```

- [ ] **Step 7: Manual deployment notes (not a code step)**

To go live on Netlify: connect the repo (or `netlify deploy`), then set two environment variables in the Netlify UI — `OPENROUTER_API_KEY` (required) and optionally `OPENROUTER_MODEL` (defaults to `openai/gpt-4o-mini`). Netlify Blobs and the scheduled function need no extra configuration. The first daily run populates the bulletin; until then the site serves `FALLBACK_BULLETIN`.

---

## Self-Review Notes

- **Spec coverage:** Countdown (Tasks 2–3), Reddit fetch (Task 4), LLM summary (Task 5), fallback (Task 6), refresh orchestration with "don't overwrite on failure" (Task 7), Blobs storage (Task 8), scheduled `daily-refresh` (Task 9), `get-bulletin` (Task 10), bulletin UI with `[source?]` on every sentence (Task 11), posts feed (Task 12), page + error-handled fetch (Task 13), Netlify hosting + secret env var (Task 14). All spec sections map to tasks.
- **Type consistency:** `RedditPost` and `Bulletin` are defined once in `shared/types.ts`; `refresh.ts` `RefreshDeps` uses the same `generateBulletin` shape (`{ headline, sentences }`) that `llm.ts` exports; `readBulletin`/`writeBulletin` names match between `store.ts` and the functions.
- **Secret safety:** `OPENROUTER_API_KEY` is read only in `llm.ts` (server-side), invoked only by `daily-refresh`. Nothing in `src/` touches it.
