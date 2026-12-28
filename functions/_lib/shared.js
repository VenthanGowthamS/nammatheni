// Shared helpers for the visitor-count function.

// The visitor tables live in the Pannaipuram Supabase project (nt_ tables).
// This is Supabase's public "publishable" key: it can only call the nt_
// functions, and every table in that project is closed to it.
export const SUPABASE_URL = 'https://eoiaexdbnyzysolgwitw.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_Tst1x0WwRtjbneQF2a_C-g_2KmrfihS';

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export const deviceOf = ua => {
  const u = String(ua || '');
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(u)) return 'tablet';
  if (/Mobi|iPhone|Android/i.test(u)) return 'phone';
  return 'computer';
};

// Rough place from Cloudflare's view of the connection. The IP itself is never sent on.
export const placeOf = request => {
  const cf = request.cf || {};
  return { p_country: cf.country || null, p_region: cf.region || null, p_city: cf.city || null };
};

export const rpc = (env, name, args) =>
  fetch(`${env.SUPABASE_URL || SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_KEY || SUPABASE_KEY, 'content-type': 'application/json' },
    body: JSON.stringify(args),
  });
