// Anonymous visitor count, the same idea as the Pannaipuram app:
// each browser gets a random id the first time, kept in localStorage.
// On open we tell /api/hit the id and the link the visitor came from;
// on the first ride we tell it "play". Cloudflare adds a rough place
// (country, state, city). No name, contact or exact location is sent.
// If the counter is not there (for example on another host), nothing shows.

const KEY = 'namma-theni:visitor-id';
const API = '/api/';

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

const send = (ev, extra = {}) => {
  const id = visitorId();
  if (!id) return Promise.resolve(null);
  return fetch(API + 'hit', {
    method: 'POST', headers: { 'content-type': 'application/json' }, keepalive: true,
    body: JSON.stringify({ id, ev, ...extra }),
  }).then(r => (r.ok ? r.json() : null)).catch(() => null);
};

function show(n) {
  const el = document.getElementById('played');
  if (!el || !(n > 0)) return;
  el.querySelector('b').textContent = n.toLocaleString('en-IN');
  el.hidden = false;
  document.body.classList.add('counted');
}

export function startVisit() {
  if (/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname) && !/[?&]count=1/.test(location.search)) return;
  send('open', { src: sourceOf() }).then(r => r && show(r.players));
  let played = false;
  addEventListener('namma:play', () => {
    if (played) return; played = true;
    send('play').then(r => r && show(r.players));
  });
}

startVisit();
