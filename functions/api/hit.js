// POST /api/hit  { id, ev: "open" | "play", src, tz }
// Called by js/visit.js. Adds the rough place Cloudflare knows for the
// connection (country, state, city) and saves it in Supabase.
// Answers { ok, players } so the first page can show the count.
import { json, deviceOf, placeOf, rpc } from '../_lib/shared.js';

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'bad body' }, 400); }
  if (!b || typeof b.id !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(b.id)) return json({ ok: false, error: 'bad id' }, 400);
  const args = {
    p_id: b.id,
    p_ev: b.ev === 'play' ? 'play' : 'open',
    p_src: typeof b.src === 'string' ? b.src.slice(0, 80) : null,
    p_tz: typeof b.tz === 'string' ? b.tz.slice(0, 60) : null,
    p_device: deviceOf(request.headers.get('user-agent')),
    ...placeOf(request),
  };
  try {
    const r = await rpc(env, 'nt_hit', args);
    if (!r.ok) return json({ ok: false, error: 'store failed' }, 502);
    return json({ ok: true, players: await r.json() });
  } catch {
    return json({ ok: false, error: 'store failed' }, 502);
  }
}
