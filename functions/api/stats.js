// GET  /api/stats            (header  x-stats-key: <STATS_KEY>)  -> the private numbers
// POST /api/stats {id, mine} (same header)                         -> mark or unmark the owner's own device
// STATS_KEY is a secret set in the Cloudflare dashboard; without it nothing is shown.
import { json, validId, sameKey, dayIST } from '../_lib/shared.js';

const allowed = (request, env) => sameKey(request.headers.get('x-stats-key') || '', env.STATS_KEY || '');

export async function onRequestGet({ request, env }) {
  const db = env.DB;
  if (!db || !env.STATS_KEY) return json({ ok: false, error: 'not set up' }, 503);
  if (!allowed(request, env)) return json({ ok: false, error: 'wrong key' }, 401);

  const now = Date.now(), H = 3600000, D = 24 * H;
  const since30 = dayIST(now - 29 * D);
  const q = (sql, ...b) => db.prepare(sql).bind(...b);
  try {
    const [totals, countries, places, sources, devices, daily, recent, mine] = await db.batch([
      q(`SELECT COUNT(*) AS visitors,
                SUM(played) AS players,
                COALESCE(SUM(visits), 0) AS opens,
                SUM(CASE WHEN last_seen > ?1 THEN 1 ELSE 0 END) AS live_5m,
                SUM(CASE WHEN last_seen > ?2 THEN 1 ELSE 0 END) AS active_24h,
                SUM(CASE WHEN last_seen > ?3 THEN 1 ELSE 0 END) AS active_7d,
                SUM(CASE WHEN visits > 1 THEN 1 ELSE 0 END) AS came_back
         FROM visitors WHERE mine = 0`, now - 5 * 60000, now - D, now - 7 * D),
      q(`SELECT COALESCE(country, '?') AS country, COUNT(*) AS visitors, SUM(played) AS players
         FROM visitors WHERE mine = 0 GROUP BY 1 ORDER BY visitors DESC LIMIT 50`),
      q(`SELECT COALESCE(city, '?') AS city, COALESCE(region, '') AS region, COALESCE(country, '?') AS country,
                COUNT(*) AS visitors, SUM(played) AS players
         FROM visitors WHERE mine = 0 GROUP BY 1, 2, 3 ORDER BY visitors DESC LIMIT 100`),
      q(`SELECT COALESCE(source, 'direct') AS source, COUNT(*) AS visitors, SUM(played) AS players
         FROM visitors WHERE mine = 0 GROUP BY 1 ORDER BY visitors DESC LIMIT 50`),
      q(`SELECT COALESCE(device, '?') AS device, COUNT(*) AS visitors FROM visitors WHERE mine = 0 GROUP BY 1 ORDER BY 2 DESC`),
      q(`SELECT d.day, COUNT(*) AS visitors, SUM(d.opens) AS opens,
                SUM(CASE WHEN v.first_seen IS NOT NULL AND date(v.first_seen / 1000 + 19800, 'unixepoch') = d.day THEN 1 ELSE 0 END) AS new_visitors
         FROM visit_days d JOIN visitors v ON v.id = d.id
         WHERE d.day >= ?1 AND v.mine = 0 GROUP BY d.day ORDER BY d.day DESC`, since30),
      q(`SELECT id, first_seen, last_seen, visits, played, country, region, city, source, device, mine
         FROM visitors ORDER BY last_seen DESC LIMIT 40`),
      q(`SELECT COUNT(*) AS n FROM visitors WHERE mine = 1`),
    ]);
    return json({
      ok: true,
      at: now,
      totals: { ...totals.results[0], own_devices: mine.results[0].n },
      countries: countries.results,
      places: places.results,
      sources: sources.results,
      devices: devices.results,
      daily: daily.results,
      recent: recent.results,
    });
  } catch (err) {
    console.error('stats failed', err && err.message);
    return json({ ok: false, error: 'failed' }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  const db = env.DB;
  if (!db || !env.STATS_KEY) return json({ ok: false, error: 'not set up' }, 503);
  if (!allowed(request, env)) return json({ ok: false, error: 'wrong key' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: 'bad body' }, 400); }
  if (!validId(body && body.id)) return json({ ok: false, error: 'bad id' }, 400);
  const want = body.mine ? 1 : 0;
  try {
    const row = await db.prepare('UPDATE visitors SET mine = ?2 WHERE id = ?1 AND mine != ?2 RETURNING played')
      .bind(body.id, want).first();
    // Keep the public player count in step: own devices are left out of it.
    if (row && row.played) await db.prepare("UPDATE totals SET n = MAX(0, n + ?1) WHERE k = 'players'").bind(want ? -1 : 1).run();
    return json({ ok: true, changed: !!row });
  } catch {
    return json({ ok: false, error: 'failed' }, 500);
  }
}
