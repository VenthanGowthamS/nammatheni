// POST /api/hit  { id, ev: "open" | "play" }
// Called by js/visit.js. Answers { ok, players } so the first page can show the count.
import { json, rpc } from '../_lib/shared.js';

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'bad body' }, 400); }
  if (!b || typeof b.id !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(b.id)) return json({ ok: false, error: 'bad id' }, 400);
  try {
    const r = await rpc(env, 'nt_hit', { p_id: b.id, p_ev: b.ev === 'play' ? 'play' : 'open' });
    if (!r.ok) return json({ ok: false, error: 'store failed' }, 502);
    return json({ ok: true, players: await r.json() });
  } catch {
    return json({ ok: false, error: 'store failed' }, 502);
  }
}
