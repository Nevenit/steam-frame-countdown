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
