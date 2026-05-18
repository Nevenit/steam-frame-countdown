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
