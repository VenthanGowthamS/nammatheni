// Shared helpers for the visitor-count functions.

export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

// The id the browser made: "v-<time>-<random>". Anything else is refused.
export const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(id);

// A short, tidy source label: letters, digits, dot, dash, underscore.
export const cleanSource = s => {
  const t = String(s || '').toLowerCase().trim().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return t || 'direct';
};

export const deviceOf = ua => {
  const u = String(ua || '');
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(u)) return 'tablet';
  if (/Mobi|iPhone|Android/i.test(u)) return 'phone';
  return 'computer';
};

// Day in India time, since most players are in Tamil Nadu.
export const dayIST = (ms = Date.now()) => new Date(ms + 330 * 60000).toISOString().slice(0, 10);

const short = (v, n) => (v == null || v === '' ? null : String(v).slice(0, n));

// Rough place from Cloudflare's view of the connection. The IP itself is never kept.
export const placeOf = request => {
  const cf = request.cf || {};
  return { country: short(cf.country, 8), region: short(cf.region, 60), city: short(cf.city, 60) };
};

export const players = async db => {
  const r = await db.prepare("SELECT n FROM totals WHERE k = 'players'").first();
  return r ? r.n : 0;
};

// Constant-time compare for the stats key.
export const sameKey = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || !b) return false;
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
};
