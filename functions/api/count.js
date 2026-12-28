// GET /api/count  ->  { players }
// The public number shown on the first page. Cached for a minute.
import { json, players } from '../_lib/shared.js';

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ ok: false, error: 'not set up' }, 503);
  try {
    return json({ ok: true, players: await players(env.DB) }, 200, { 'cache-control': 'public, max-age=60' });
  } catch {
    return json({ ok: false, error: 'failed' }, 500);
  }
}
