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
