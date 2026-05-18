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
