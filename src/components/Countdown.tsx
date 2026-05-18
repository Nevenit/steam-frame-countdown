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
