// POST /api/hit  { id, src, ev: "open" | "play" }
// Called by js/visit.js when the game page opens and when a ride starts.
// Answers { players } so the page can show the count straight away.
import { json, validId, cleanSource, deviceOf, dayIST, placeOf, players } from '../_lib/shared.js';

export async function onRequestPost({ request, env }) {
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'not set up' }, 503);

  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: 'bad body' }, 400); }
  const { id } = body || {};
  if (!validId(id)) return json({ ok: false, error: 'bad id' }, 400);
  const ev = body.ev === 'play' ? 'play' : 'open';
  const now = Date.now();

  try {
    if (ev === 'open') {
      const { country, region, city } = placeOf(request);
      const fresh = await db.prepare(
        `INSERT OR IGNORE INTO visitors (id, first_seen, last_seen, visits, country, region, city, source, device)
         VALUES (?1, ?2, ?2, 1, ?3, ?4, ?5, ?6, ?7) RETURNING id`
      ).bind(id, now, country, region, city, cleanSource(body.src), deviceOf(request.headers.get('user-agent'))).first();

      const steps = [
        db.prepare(
          `INSERT INTO visit_days (id, day, opens) VALUES (?1, ?2, 1)
           ON CONFLICT (id, day) DO UPDATE SET opens = opens + 1`
        ).bind(id, dayIST(now)),
      ];
      if (fresh) {
        steps.push(db.prepare("UPDATE totals SET n = n + 1 WHERE k = 'visitors'"));
      } else {
        steps.push(db.prepare('UPDATE visitors SET last_seen = ?2, visits = visits + 1 WHERE id = ?1').bind(id, now));
      }
      await db.batch(steps);
    } else {
      // First ride ever for this browser: count one more player.
      const flipped = await db.prepare(
        'UPDATE visitors SET played = 1, played_at = ?2, last_seen = ?2 WHERE id = ?1 AND played = 0 RETURNING mine'
      ).bind(id, now).first();
      if (flipped && !flipped.mine) await db.prepare("UPDATE totals SET n = n + 1 WHERE k = 'players'").run();
    }
    return json({ ok: true, players: await players(db) });
  } catch (err) {
    console.error('hit failed', err && err.message);
    return json({ ok: false, error: 'failed' }, 500);
  }
}
