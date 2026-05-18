import { readBulletin } from '../lib/store';
import { FALLBACK_BULLETIN } from '../../shared/fallback';

export default async function handler(): Promise<Response> {
  let bulletin = FALLBACK_BULLETIN;
  try {
    const stored = await readBulletin();
    if (stored) {
      bulletin = stored;
    }
  } catch (e) {
    console.log(`get-bulletin read failed, serving fallback: ${e}`);
  }
  return new Response(JSON.stringify(bulletin), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
