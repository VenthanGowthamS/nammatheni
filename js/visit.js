// Anonymous player count: each browser gets a random id the first time, kept in localStorage.
// "open" when the page opens, "play" on the first ride. Only the id is sent: no name, place or link.
// The site's /api/hit saves it. If /api/hit is not there (another host, or a deploy without
// Functions) or fails, we save straight to Supabase, and try again a little later if that fails too.

const KEY = 'namma-theni:visitor-id', PLAYED = 'namma-theni:play-sent';
export const SUPABASE_URL = 'https://eoiaexdbnyzysolgwitw.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_Tst1x0WwRtjbneQF2a_C-g_2KmrfihS';

const make = () => 'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
let mem = null; // for browsers that do not let a page keep anything
export function visitorId() {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      localStorage.setItem(KEY, mem ||= make());
      // Two tabs opened at once can both make an id: keep whichever was saved.
      id = localStorage.getItem(KEY) || mem;
    }
    return id;
  } catch { return mem ||= make(); }
}

export const post = (url, body, headers = {}, ms = 0) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, keepalive: true, body: JSON.stringify(body), ...(ms && window.AbortSignal?.timeout && { signal: AbortSignal.timeout(ms) }) });
let viaApi = true; // set to false once /api/hit is found missing
// the number of players, or null when it could not be saved
async function once(id, ev) {
  if (viaApi) {
    try {
      const r = await post('/api/hit', { id, ev });
      if ((r.headers.get('content-type') || '').includes('json')) { const j = await r.json(); if (j.ok) return j.players; }
      else viaApi = false; // a page or a 404/405 came back: no Functions on this host
    } catch { /* try the other way */ }
  }
  try {
    const r = await post(SUPABASE_URL + '/rest/v1/rpc/nt_hit', { p_id: id, p_ev: ev }, { apikey: SUPABASE_KEY });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
async function send(ev) {
  const id = visitorId();
  for (const wait of [0, 4000, 15000, 60000]) { if (wait) await new Promise(r => setTimeout(r, wait)); const n = await once(id, ev); if (n !== null) return n; }
  return null;
}

let most = 0; // answers can come back out of order
function show(n) {
  const el = document.getElementById('played');
  if (!el || !(n > most)) return;
  const from = most, b = el.querySelector('b'), put = v => { b.textContent = v.toLocaleString('en-IN'); };
  most = n; el.classList.toggle('big', n > 999);
  document.getElementById('pwho').textContent = n === 1 ? 'person has played' : 'people have played';
  if (kept() === 'yes') document.getElementById('pnext').innerHTML = 'You are one of them! <i lang="ta">நீங்களும்!</i>';
  // on phones the board sits right under the title, however many lines that takes
  const name = document.querySelector('.name'), low = () => { const s = name.querySelector('.sub'), e = s.offsetHeight && getComputedStyle(s).visibility !== 'hidden' ? s : name.querySelector('.by'); el.style.setProperty('--nb', name.offsetTop + e.offsetTop + e.offsetHeight + 'px'); };
  document.body.classList.add('counted');
  if (el.hidden) { low(); if (window.ResizeObserver) new ResizeObserver(low).observe(name); }
  el.hidden = false;
  // roll the number up to where it is now
  const t0 = performance.now(), ms = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1300;
  const roll = t => { if (most !== n) return; const k = ms ? Math.min(1, Math.max(0, t - t0) / ms) : 1; put(Math.round(from + (n - from) * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(roll); else el.classList.add('rolled'); };
  put(ms ? from : n); requestAnimationFrame(roll);
}

const kept = v => { try { return v ? localStorage.setItem(PLAYED, v) : localStorage.getItem(PLAYED); } catch { return null; } };
const play = () => { kept('waiting'); return send('play').then(n => { if (n !== null) kept('yes'); show(n); }); };

export function startVisit() {
  if (/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname) && !/[?&]count=1/.test(location.search)) return;
  let played = false;
  if (kept() === 'waiting') { played = true; play(); } // a ride last time that never got saved
  else send('open').then(show);
  addEventListener('namma:play', () => { if (!played) { played = true; play(); } }); // straight away: people may leave soon
}

startVisit();
