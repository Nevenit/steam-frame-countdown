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
