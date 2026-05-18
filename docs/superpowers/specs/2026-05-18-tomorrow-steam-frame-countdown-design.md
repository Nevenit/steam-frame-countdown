# "Tomorrow" — Steam Frame Perpetual Announcement Countdown

**Date:** 2026-05-18
**Status:** Approved design

## Summary

A satirical website that perpetually insists the Steam Frame will be announced
*tomorrow*. A live countdown ticks down to midnight; when it reaches zero it
silently resets and "tomorrow" rolls forward — the joke never pays off. Once a
day the site pulls the top posts from [r/SteamFrame](https://www.reddit.com/r/SteamFrame/)
and an LLM "breaking news anchor" turns them into an urgent bulletin, where
every sentence carries a `[source?]` button that reveals a crack pipe image
(the running subreddit joke about citation requests).

## Goals

- A countdown that always reads "tomorrow" and never resolves.
- A daily, automatically refreshed bulletin sourced from the subreddit.
- The crack pipe `[source?]` gag on every sentence of the bulletin.
- Free hosting; no exposed API keys.

## Non-Goals (YAGNI)

- No database, no user accounts, no authentication.
- No "days since" counter.
- Multiple subreddits — one hardcoded subreddit only.

## Architecture

- **Frontend:** Vite + React + TypeScript, static build, deployed on the
  Netlify free tier. Dark, Steam-ish theme; plain CSS.
- **Backend:** Netlify Functions.
  - `daily-refresh` — a Netlify **Scheduled Function** (cron, ~once daily).
    Fetches Reddit, calls OpenRouter, writes the result to storage.
  - `get-bulletin` — a regular Function the page calls on load; reads the
    cached JSON from storage and returns it.
- **Storage:** Netlify Blobs holds the current day's bulletin JSON.
- **Secret:** `OPENROUTER_API_KEY` set as a Netlify environment variable, used
  only inside `daily-refresh`. It never reaches the browser.

## Data Flow

1. `daily-refresh` runs on its schedule.
2. Fetches `https://www.reddit.com/r/SteamFrame/top.json?t=day&limit=10`
   (public JSON, no authentication required).
3. Selects the top ~5 posts (title, score, permalink).
4. Sends the post titles to OpenRouter with the "breaking news anchor" prompt.
   The LLM returns JSON: `{ headline, sentences: [...] }`.
5. Writes `{ date, generatedAt, posts, headline, sentences }` to Netlify Blobs.
6. On page load the frontend calls `get-bulletin`, then renders the countdown,
   the bulletin, and the posts feed.

## Countdown Behaviour

- Client-side only. Counts down `HH:MM:SS` to the next local midnight.
- At `00:00:00` it resets to ~24 hours and the displayed announcement date
  rolls to the new "tomorrow" — no page reload.
- The headline always reads: "The Steam Frame will be announced **tomorrow**",
  followed by tomorrow's date.

## The Page

- **Hero:** the "announced tomorrow" headline, tomorrow's date, and the live
  countdown to local midnight.
- **Bulletin:** the anchor's `headline`, then each `sentence` rendered with a
  trailing `[source?]` link. Clicking any one reveals the crack pipe image.
  Every sentence is treated as a claim — no LLM-side tagging (chosen for
  robustness and because the joke lands harder when *everything* is "sourced").
- **Posts feed:** the ~5 source posts as links back to Reddit.

## LLM Integration

- Provider: OpenRouter, called from `daily-refresh` only.
- Persona: deadpan "breaking news anchor" treating the non-announcement as
  urgent developing news and citing the day's posts as field reports.
- Output contract: JSON `{ headline: string, sentences: string[] }`.
- The frontend appends `[source?]` to every entry in `sentences`.

## Error Handling

- Reddit or LLM fetch fails → `daily-refresh` does **not** overwrite the blob;
  the previous day's bulletin remains. The site never goes blank.
- Empty blob (first deploy) → a hardcoded fallback bulletin ships in the code.
- `get-bulletin` fails on the frontend → static fallback text is shown; the
  countdown works regardless of backend state.

## Testing

TDD where logic warrants it:

- Countdown math (time-to-midnight, reset, "tomorrow" date) with a mocked clock.
- Reddit response parsing (top-N selection, field extraction).
- Bulletin JSON shaping / fallback selection.
- The OpenRouter call is mocked in tests.

## Tech Stack

- Vite + React + TypeScript.
- `@netlify/functions`, `@netlify/blobs`.
- `netlify.toml` for build config and the scheduled function cron.
- Plain CSS, dark theme.
