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
