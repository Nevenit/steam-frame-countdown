import { describe, it, expect, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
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

  it('updates the timer every second as time passes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 18, 23, 59, 50)); // 10s before midnight
    render(<Countdown />);
    expect(screen.getByTestId('timer').textContent).toBe('00:00:10');
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByTestId('timer').textContent).toBe('00:00:08');
    vi.useRealTimers();
  });
});
