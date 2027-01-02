// "Tell us": the player writes a message and we can read it in the Pannaipuram admin app.
// Loaded only when somebody opens the form. With the message go the random player id, and where in
// the game they were (area, ride, place, phone type), so a problem can be found and fixed.
import { SUPABASE_URL, SUPABASE_KEY, visitorId, post } from './visit.js';

const $ = s => document.querySelector(s), box = $('#tell'), form = $('#tell form'), msg = $('#tellm'), who = $('#telln'), err = $('#tell .err'), send = $('#tell [type=submit]'), kinds = [...box.querySelectorAll('[data-kind]')];
const DRAFT = 'namma-theni:tell', keep = v => { try { return v === undefined ? localStorage.getItem(DRAFT) || '' : v ? localStorage.setItem(DRAFT, v) : localStorage.removeItem(DRAFT); } catch { return ''; } };
let where = () => ({}), busy = false;

const choose = k => kinds.forEach(b => b.setAttribute('aria-checked', b.dataset.kind === k));
const fail = t => { err.textContent = t; err.hidden = !t; };

// the kind of phone or computer, in a few words
function device() {
  const u = navigator.userAgent, ver = r => (u.match(r) || [])[1], os = /iPhone|iPad/.test(u) ? 'iPhone or iPad ' + (ver(/OS (\d+)/) || '') : /Android/.test(u) ? 'Android ' + (ver(/Android (\d+)/) || '') : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : /Linux|CrOS/.test(u) ? 'Linux' : 'other';
  const b = [['Edge', /EdgA?\/(\d+)/], ['Samsung Internet', /SamsungBrowser\/(\d+)/], ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Safari', /Version\/(\d+)/]].find(q => q[1].test(u));
  return { device: os.trim(), browser: b ? b[0] + ' ' + ver(b[1]) : 'other', screen: innerWidth + ' x ' + innerHeight };
}

// 'ok', 'many' (too many today), 'short', or null when it could not be sent
async function save(b) {
  try {
    const r = await post('/api/feedback', b, {}, 12000);
    if ((r.headers.get('content-type') || '').includes('json')) { const j = await r.json(); if (j.result) return j.result; }
  } catch { /* try the other way */ }
  try {
    const r = await post(SUPABASE_URL + '/rest/v1/rpc/nt_feedback_add', { p_id: b.id, p_kind: b.kind, p_msg: b.message, p_name: b.name, p_info: b.info }, { apikey: SUPABASE_KEY }, 12000);
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

form.onsubmit = async e => {
  e.preventDefault(); if (busy) return;
  const message = msg.value.trim(); if (message.length < 3) { fail('Write a few words first. ரெண்டு வார்த்தை எழுதுங்க.'); msg.focus(); return; }
  busy = true; send.disabled = true; send.textContent = 'Sending…'; fail('');
  const r = await save({ id: visitorId(), kind: kinds.find(b => b.getAttribute('aria-checked') === 'true').dataset.kind, message, name: who.value.trim(), info: { ...where(), ...device() } });
  busy = false; send.disabled = false; send.textContent = 'Send';
  if (r === 'ok') { keep(''); msg.value = ''; box.classList.add('sent'); $('#tell .thanks button').focus(); }
  else fail(r === 'many' ? 'You have sent many messages today. Please try again tomorrow. Your text is kept here.' : 'It did not go. Check your internet and press Send again. Your text is kept here.');
};
msg.oninput = () => { keep(msg.value); fail(''); };
kinds.forEach((b, i) => { b.onclick = () => choose(b.dataset.kind); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const n = kinds[(i + d + kinds.length) % kinds.length]; choose(n.dataset.kind); n.focus(); } }; });
// typing must never drive the ride; Escape closes
box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') box.querySelector('[data-close]').click(); });

export function open(from) {
  where = from || where; box.classList.remove('sent'); fail(''); if (!msg.value) msg.value = keep();
  box.hidden = false; box.scrollTop = 0; if (matchMedia('(hover:hover)').matches) msg.focus(); // on a phone the keyboard would hide the form
}
