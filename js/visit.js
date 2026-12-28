// Anonymous visitor count, the same idea as the Pannaipuram app:
// each browser gets a random id the first time, kept in localStorage.
// On open we send the id and the link the visitor came from; on the first
// ride we send "play". The site's /api/hit adds a rough place (country,
// state, city) from Cloudflare. If /api/hit is not there (another host, or
// a deploy without Functions), we save straight to Supabase with only the
// browser's time zone as the place. No name, contact or exact location.

const KEY = 'namma-theni:visitor-id';
export const SUPABASE_URL = 'https://eoiaexdbnyzysolgwitw.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_Tst1x0WwRtjbneQF2a_C-g_2KmrfihS';

function visitorId() {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = 'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem(KEY, id);
      // Two tabs opened at once can both make an id: keep whichever was saved.
      id = localStorage.getItem(KEY) || id;
    }
    return id;
  } catch { return null; }
}

// Where the visitor came from. A link like ?src=theni-friends wins; then the
// site that sent them; then "direct" (WhatsApp often sends no referrer, so a
// ?src= tag on the shared link is the reliable way to tell groups apart).
const NAMES = [
  [/(^|\.)(wa\.me|whatsapp\.com)$/, 'whatsapp'], [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, 'facebook'],
  [/(^|\.)instagram\.com$/, 'instagram'], [/(^|\.)(t\.co|twitter\.com|x\.com)$/, 'x'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'], [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'linkedin'],
  [/(^|\.)(t\.me|telegram\.org)$/, 'telegram'], [/(^|\.)google\.[a-z.]+$/, 'google'], [/(^|\.)bing\.com$/, 'bing'],
  [/(^|\.)reddit\.com$/, 'reddit'], [/(^|\.)github\.com$/, 'github'],
];
export function sourceOf(search = location.search, referrer = document.referrer, here = location.hostname) {
  const p = new URLSearchParams(search);
  const tag = p.get('src') || p.get('ref') || p.get('utm_source');
  if (tag) return tag;
  if (referrer && /^android-app:\/\/com\.whatsapp/.test(referrer)) return 'whatsapp';
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, '');
    if (host && host !== here) { const hit = NAMES.find(([re]) => re.test(host)); return hit ? hit[1] : host; }
  } catch { /* no referrer */ }
  return 'direct';
}

const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { return null; } };
const device = () => /iPad|Tablet|Android(?!.*Mobile)/i.test(navigator.userAgent) ? 'tablet' : /Mobi|iPhone|Android/i.test(navigator.userAgent) ? 'phone' : 'computer';

let viaApi = true; // set to false once /api/hit is found missing
async function send(ev, src) {
  const id = visitorId();
  if (!id) return null;
  const tz = zone();
  if (viaApi) {
    try {
      const r = await fetch('/api/hit', { method: 'POST', headers: { 'content-type': 'application/json' }, keepalive: true, body: JSON.stringify({ id, ev, src, tz }) });
      // A JSON answer means the function ran (even if the store failed).
      if ((r.headers.get('content-type') || '').includes('json')) { const j = await r.json(); return j.ok ? j.players : null; }
    } catch { return null; }
    viaApi = false; // a page or a 404/405 came back: no Functions on this host
  }
  try {
    const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/nt_hit', {
      method: 'POST', headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ p_id: id, p_ev: ev, p_src: src ?? null, p_tz: tz, p_device: device() }),
    });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

function show(n) {
  const el = document.getElementById('played');
  if (!el || !(n > 0)) return;
  el.querySelector('b').textContent = n.toLocaleString('en-IN');
  el.hidden = false;
  document.body.classList.add('counted');
}

export function startVisit() {
  if (/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname) && !/[?&]count=1/.test(location.search)) return;
  const opened = send('open', sourceOf()).then(show);
  let played = false;
  addEventListener('namma:play', () => {
    if (played) return; played = true;
    opened.then(() => send('play')).then(show);
  });
}

startVisit();
