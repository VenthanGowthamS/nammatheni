// The first page: the hills with a road sign at every place, then adventures, rides and places to start from.
// The pictures in img/ are taken from the game itself.
import * as THREE from 'three';
import { makeHome } from './home.js';
import { GOALS, starRow } from './goal.js';

const $ = s => document.querySelector(s), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
export const TA = { theni: 'தேனி', dam: 'வைகை அணை', ghat: 'போடிமெட்டு', munnar: 'மூணாறு', veerapandi: 'வீரபாண்டி', suruli: 'சுருளி அருவி', periyar: 'முல்லைப் பெரியாறு' };
// picture, area, ride, place to start beside, name, Tamil name
export const ADVS = [
  ['hills', 'ghat', 'kerala', 'bends', 'Drive a Kerala bus over the hairpin bends', 'கேரள பஸ்ஸில் மலைப் பாதை'], ['lake', 'periyar', 'boat', 'elephants', 'Boat past the elephants', 'யானைகள் அருகே படகு சவாரி'],
  ['tea', 'ghat', 'jeep', 'teaest', 'Take a jeep through the tea', 'தேயிலைத் தோட்டத்தில் ஜீப்'], ['dive', 'ghat', 'bike', 'dive', 'Dive at Anai Pillaiyar', 'அணை பிள்ளையாரில் டைவ்'],
  ['minibus', 'theni', 'bus', 'oldbus', 'Drive the mini bus', 'மினி பஸ் ஓட்டுங்கள்'], ['falls', 'suruli', 'chetak', 'sfalls', 'Stand under Suruli Falls', 'சுருளி அருவியில் குளியல்'],
  ['tractor', 'veerapandi', 'tractor', 'veera', 'Drive a loaded tractor', 'லோடு டிராக்டர் ஓட்டுங்கள்'], ['train', 'theni', 'cycle', 'station', 'Catch the train to Bodi', 'போடி ரயிலில் ஏறுங்கள்'],
  ['cart', 'veerapandi', 'bcart', 'snaanam', 'Bullock cart to the river', 'ஆற்றுக்கு மாட்டு வண்டி'], ['pedal', 'dam', 'tvs', 'boats', 'Pedal a boat at Vaigai Dam', 'வைகை அணையில் பெடல் படகு'],
  ['share', 'theni', 'share', 'newbus', 'Fill up a share auto', 'ஷேர் ஆட்டோவில் ஆள் ஏற்றுங்கள்'], ['school', 'theni', 'cycle', 'school', 'Cycle to school', 'சைக்கிளில் பள்ளிக்கு']
];
// more to do, without stars: what begin() needs, then the title and the Tamil title. fresh: gets a New badge
export const MORE = [
  ['elephant', { zone: 'periyar', ride: 'boat', key: 'elephants' }, 'See the elephants drink', 'யானைகள் தண்ணி குடிக்குது'],
  ['gov', { zone: 'ghat', ride: 'town', key: 'bends' }, 'Take the government bus up the hills', 'அரசு பஸ்ஸில் மலைப் பாதை'],
  ['seat', { zone: 'ghat', ride: 'auto', key: 'teaest', seat: true }, "Ride from the driver's seat", 'டிரைவர் சீட்டிலிருந்து ஓட்டுங்கள்']
];
const SPOTS = {
  theni: [['oldbus', 'Old Bus Stand'], ['newbus', 'New Bus Stand'], ['nehru', 'Nehru statue'], ['station', 'Railway station'], ['amin', 'Hotel Amin'], ['vvg', 'VVG Store'], ['school', 'NS Boys School'], ['nsgirls', 'NS Girls School'], ['marymatha', 'Mary Matha School'], ['collector', 'Collectorate'], ['vettri', 'Vettri Cinemas'], ['pethatchi', 'Pethatchi Vinayagar Temple'], ['meen', 'Meenakshi Temple'], ['kulfi', 'TSK Goosebumps Kulfi'], ['bridge', 'River bridge'], ['samadharma', 'Samadharmapuram'], ['odai', 'Post Office Odai Street']],
  ghat: [['pillaiyar', 'Anai Pillaiyar'], ['bends', 'Hairpin bends'], ['fallsv', 'Roadside waterfall'], ['tunnel', 'Tunnel'], ['elam', 'Cardamom estate'], ['teaest', 'Tea estate'], ['mettu', 'Bodimettu'], ['bodi', 'Bodi']],
  munnar: [['mstand', 'Munnar Bazaar'], ['csi', 'CSI Church'], ['basilica', 'Mount Carmel'], ['teamuseum', 'Tea Museum'], ['photo', 'Photo Point'], ['hydel', 'Hydel Park']],
  dam: [['spill', 'Dam sluices'], ['boats', 'Pedal boats'], ['garden', 'Dam garden'], ['lake', 'Reservoir view']],
  veerapandi: [['veera', 'Gowmariamman Temple'], ['kanni', 'Old river temple'], ['snaanam', 'River steps']],
  suruli: [['sfalls', 'The falls'], ['velappar', 'Velappar Temple'], ['surulipatti', 'Surulipatti']],
  periyar: [['landing', 'Boat landing'], ['elephants', 'Elephant bank'], ['palace', 'Lake Palace'], ['dam', 'Mullaiperiyar Dam']]
};
// the videos on the first page, newest first: YouTube id, picture in img/, title, Tamil title, and tall for a Short.
// No id yet: it shows as coming soon. Put the id from the YouTube link between the quotes and it plays.
export const FILMS = [
  ['', 'v-new', 'Elephants and hot parotta', 'யானையும் சூடான பரோட்டாவும்'],
  ['H_Cm4Ws0T0c', 'v-main', 'See the whole game', 'தேனியில் GTA மாதிரி ஒரு கேம்!'],
  ['zy8tuWjANq0', 'v-short', 'Where shall we go?', 'எங்க போகலாம்? எதுல போகலாம்?', 'tall']
];
const KINDS = [['Two wheels', ['cycle', 'bike', 'chetak', 'tvs', 'milk']], ['Buses and big ones', ['bus', 'kerala', 'town', 'lorry', 'tractor', 'van', 'mini']], ['Autos, cars and jeep', ['share', 'auto', 'jeep', 'car', 'maruti', 'indica', 'innova']], ['Carts', ['bcart', 'hcart']], ['Boats', ['boat', 'pedal']]];

export function front({ S, R, SPEC, ZONES, touch, begin, choose }) {
  let H = null, size0 = '', t = 0; const pinBox = $('#pins'), pins = {}, V = new THREE.Vector3, name = k => ZONES.find(z => z[0] === k)[1], pic = (src, alt = '') => { const i = el('img'); i.src = 'img/' + src + '.webp?4'; /* raise the number when the pictures change: phones keep the old ones for a day */ i.alt = alt; i.loading = 'lazy'; i.decoding = 'async'; i.onerror = () => { i.style.visibility = 'hidden'; }; return i; };
  for (const [k, n] of ZONES) { const b = el('button', 'pin'), s = el('b', '', TA[k]); s.lang = 'ta'; b.append(s, el('span', '', n)); b.setAttribute('aria-label', 'Start at ' + n); b.onclick = () => zone(k); pinBox.append(b); pins[k] = { b, up: 0 }; }
  const got = {};
  for (const [id, z, ride, key, title, ta] of ADVS) { const b = el('button', 'adv'), c = el('span', 'cap'), a = el('small', '', ta); a.lang = 'ta'; c.append(el('b', '', title), a); const p = el('span', 'pica'), w = el('span', 'got'); w.hidden = true; p.append(pic('a-' + id), w); b.append(p, c); b.onclick = () => begin({ id, zone: z, ride, key: GOALS[id].from || key, title, ta }); $('#advs').append(b); got[id] = w; }
  // the new things: on the first screen as four small pictures, and as tiles after the adventures
  const fresh = () => { const b = el('span', 'fresh', 'New'); return b; }, tile = (id, o, title, ta) => { const b = el('button', 'adv'), c = el('span', 'cap'), a = el('small', '', ta), p = el('span', 'pica'); a.lang = 'ta'; c.append(el('b', '', title), a); p.append(pic('a-' + id), fresh()); b.append(p, c); b.onclick = () => begin({ ...o, title, ta }); return b; };
  $('#advs').prepend(...MORE.slice(1).map(m => tile(...m)));
  for (const [src, text, ta, go] of [['a-parotta', 'Make parotta', 'பரோட்டா', () => $('#mkp').click()], ...MORE.map(([id, o, title, t], i) => ['a-' + id, ['See elephants', 'Government bus', "Driver's seat"][i], ['யானைகள்', 'அரசு பஸ்', 'டிரைவர் சீட்'][i], () => begin({ ...o, title, ta: t })])]) { const b = el('button'), s = el('small', '', ta), i = pic(src); i.loading = 'eager'; s.lang = 'ta'; b.append(i, el('b', '', text), s); b.onclick = go; $('#tries').append(b); }
  const rideB = {}; for (const [n, L] of KINDS) { const g = el('div', 'rgroup'); g.style.setProperty('--n', L.length); g.append(el('h3', '', n)); const row = el('div', 'rrow'); for (const k of L) { const b = el('button', 'ride'); b.setAttribute('role', 'radio'); const a = el('small', '', SPEC[k].ta); a.lang = 'ta'; b.append(pic('r-' + k), el('b', '', SPEC[k].name), a); b.onclick = () => { if (SPEC[k].water !== SPEC[S.ride].water && !!SPEC[k].water !== (S.zone === 'periyar')) { choose({ ride: k, zone: SPEC[k].water ? 'periyar' : 'theni' }); } else choose({ ride: k }); sync(); }; row.append(b); rideB[k] = b; } g.append(row); $('#rides').append(g); }
  for (const [k, n, line] of ZONES) { const a = el('article', 'spot'), h = el('div', 'head'), b = el('b', '', n), s = el('span', '', TA[k]); s.lang = 'ta'; h.append(b, s, el('p', '', line)); const c = el('div', 'chips'); for (const [key, label] of SPOTS[k]) { const q = el('button', '', label); q.onclick = () => begin({ zone: k, key }); c.append(q); } a.append(pic('z-' + k, n), h, c); $('#spots').append(a); }
  // the Start bar steps aside while the adventures are on the screen, because each of those starts by itself
  $('#start').addEventListener('scroll', () => { const s = $('#start'), a = s.scrollTop, on = a > s.clientHeight * .45 && $('#rides').getBoundingClientRect().top > s.clientHeight * .72; $('#pick').classList.toggle('away', on); }, { passive: true });
  const scrollTo = e => $('#start').scrollTo({ top: $('#start').scrollTop + e.getBoundingClientRect().top - 14, behavior: 'smooth' });
  $('#down').onclick = () => scrollTo($('#advh')); $('#watch').onclick = () => { scrollTo($('#film')); };
  $('#mkp').onclick = () => begin({ zone: 'theni', key: 'naagar', eat: 'mine', title: 'Naagar Parotta Stall' }); $('#eatp').onclick = () => begin({ zone: 'theni', key: 'everest', eat: 'plain', title: 'Everest Hotel' });
  // a picture first; YouTube itself is loaded only when somebody taps play, so the page stays quick
  let film = FILMS.findIndex(f => f[0]); const screen = $('#film .screen');
  function rest() { const [, src, t, ta, tall] = FILMS[film], b = el('button', 'play'), s = el('small', '', ta); s.lang = 'ta'; b.append(pic(src), el('i'), el('b', '', t), s); b.setAttribute('aria-label', 'Play the video: ' + t); b.onclick = play; screen.classList.toggle('tall', !!tall); screen.replaceChildren(b); [...$('#film .strip').children].forEach((q, i) => q.setAttribute('aria-pressed', i === film)); }
  function play() { const [id, , t] = FILMS[film], f = el('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`; f.title = t; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; screen.replaceChildren(f); }
  FILMS.forEach(([id, src, t, ta], i) => { const b = el('button'), c = el('span', '', t); b.append(pic(src), c); if (id) b.onclick = () => { film = i; rest(); play(); }; else { const s = el('em', '', 'Coming soon '), q = el('i', '', 'விரைவில்'); q.lang = 'ta'; s.append(q); c.prepend(s); b.className = 'soon'; b.disabled = true; } $('#film .strip').append(b); }); $('#film .strip').hidden = FILMS.length < 2; rest();
  function zone(k) { choose({ zone: k }); H?.focus(k); sync(); }
  function sync() { for (const k in pins) pins[k].b.setAttribute('aria-pressed', k === S.zone); for (const k in rideB) rideB[k].setAttribute('aria-checked', k === S.ride); $('#pickt b').textContent = name(S.zone); $('#pickt span').textContent = SPEC[S.ride].name; let n = 0; for (const id in got) { const k = S.stars[id] || 0; n += k; got[id].hidden = !k; got[id].textContent = starRow(k); got[id].setAttribute('aria-label', k + ' of 3 stars'); } $('#won').hidden = !n; $('#won').textContent = n + ' of ' + ADVS.length * 3 + ' stars'; }
  const ready = makeHome(touch).then(async h => { await R.compileAsync(h.scene, h.cam); H = h; size0 = ''; $('#start').classList.add('on'); }).catch(e => { console.error(e); $('#start').classList.add('flat'); });
  // on a phone the map begins under the title and the players count, and no sign climbs over them
  let roof = 0; const under = () => Math.max(...['.name .by', '.name .sub', '#played'].map(q => { const e = $(q), r = e.getBoundingClientRect(); return e.offsetParent && r.height && getComputedStyle(e).visibility !== 'hidden' ? r.bottom + $('#start').scrollTop : 0; }));
  if (window.ResizeObserver) new ResizeObserver(() => { size0 = ''; }).observe($('#played'));
  const cv = R.domElement; const fit = () => { const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight, k = w + 'x' + h; if (k === size0 || !H) return; size0 = k; let bar = h - ($('#pick').getBoundingClientRect().top || h - 84), tall = w < h * 1.05, low = h < 480, W2 = pins.periyar.b.offsetWidth / 2 + 6, y0 = tall ? (roof = under()) + Math.min(74, h * .085) : low ? 78 : 120; if (!tall) roof = 0; { const q = $('#tries'), T = q.offsetHeight && q.getBoundingClientRect().top + $('#start').scrollTop; if (T) { bar = h - T; } } H.size(w, h, tall ? [Math.min(W2, w * .2), y0, w - Math.min(W2, w * .2), h - bar - ($('#tries').offsetHeight ? 16 : 62)] : [W2 + 14, y0, w - W2 - 8, h - bar - (low ? 40 : 24)], tall); H.jump(); };
  // signs stand on their places; where two would overlap, one gets a taller post
  function place(dt) { const VW = cv.clientWidth, VH = cv.clientHeight; const L = []; for (const k in pins) { const v = H.spot(k, V), q = pins[k]; q.x = (v.x + 1) / 2 * VW; q.y = (1 - v.y) / 2 * VH; q.w = q.b.offsetWidth; q.h = q.b.offsetHeight; L.push(q); } L.sort((a, b) => b.y - a.y); const done = []; for (const q of L) { let up = 16; for (let n = 0; n < 12; n++) { const hit = done.find(o => Math.abs(o.x - q.x) < (o.w + q.w) / 2 + 5 && Math.abs((o.y - o.goal - o.h / 2) - (q.y - up - q.h / 2)) < (o.h + q.h) / 2 + 5); if (!hit) break; up = q.y - (hit.y - hit.goal - hit.h) + 6; } q.goal = Math.max(16, up); if (q.y - q.goal - q.h < roof + 4) q.goal = Math.max(8, q.y - q.h - 4 - roof); done.push(q); q.up += (q.goal - q.up) * Math.min(1, dt ? dt * 6 : 1); const x = Math.max(q.w / 2 + 4, Math.min(VW - q.w / 2 - 4, q.x)); q.b.style.transform = `translate(${(x - q.w / 2).toFixed(1)}px,${(q.y - q.up - q.h).toFixed(1)}px)`; q.b.style.zIndex = q.b.getAttribute('aria-pressed') === 'true' ? 300 : Math.max(1, 200 - Math.round(q.up)); q.b.style.setProperty('--post', q.up.toFixed(1) + 'px'); q.b.style.setProperty('--at', (q.x - x + q.w / 2).toFixed(1) + 'px'); } }
  return { ready, sync, resize() { size0 = ''; }, show(on) { rest(); $('#start').hidden = $('#pick').hidden = !on; document.body.classList.toggle('menu', on); if (on) { size0 = ''; $('#start').scrollTop = 0; $('#pick').classList.remove('away'); sync(); } }, frame(dt) { if (!H) return; fit(); if ($('#start').scrollTop > cv.clientHeight * .95) return; t += dt; H.tick(dt, t); place(dt); R.render(H.scene, H.cam); }, get home() { return H; } };
}
