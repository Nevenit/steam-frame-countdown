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
