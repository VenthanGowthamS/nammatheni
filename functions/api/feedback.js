// POST /api/feedback  { id, kind, message, name, info }
// Called by js/tell.js. Answers { result: "ok" | "many" | "short" }.
import { json, rpc } from '../_lib/shared.js';

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: 'bad body' }, 400); }
  if (!b || typeof b.id !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(b.id) || typeof b.message !== 'string') return json({ error: 'bad message' }, 400);
  const info = b.info && typeof b.info === 'object' && !Array.isArray(b.info) ? b.info : {};
  try {
    const r = await rpc(env, 'nt_feedback_add', { p_id: b.id, p_kind: String(b.kind || 'idea'), p_msg: b.message.slice(0, 1000), p_name: typeof b.name === 'string' ? b.name.slice(0, 100) : null, p_info: info });
    if (!r.ok) return json({ error: 'store failed' }, 502);
    return json({ result: await r.json() });
  } catch {
    return json({ error: 'store failed' }, 502);
  }
}
