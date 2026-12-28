// Shared helpers for the player count.

// The count lives in the Pannaipuram Supabase project (nt_visitors table).
// This is Supabase's public "publishable" key: it can only call nt_hit and
// nt_players, and every table in that project is closed to it.
export const SUPABASE_URL = 'https://eoiaexdbnyzysolgwitw.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_Tst1x0WwRtjbneQF2a_C-g_2KmrfihS';

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export const rpc = (env, name, args) =>
  fetch(`${env.SUPABASE_URL || SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_KEY || SUPABASE_KEY, 'content-type': 'application/json' },
    body: JSON.stringify(args),
  });
