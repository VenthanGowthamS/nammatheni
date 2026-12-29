// What it takes to finish each adventure, and the finish screen with stars and money.
import { ADVS } from './front.js';
const $ = s => document.querySelector(s), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
// to: ride to this place. act: do the thing the guide asks for at this stop. carry: take this many people where they want to go.
// from: start beside another place than the one in the list. go: metres still to do after getting in. secs: time for the second star
export const GOALS = {
  hills: { to: 'fallsv', done: 'Every bend, all the way to the waterfall' }, lake: { to: 'palace', done: 'Past the elephants to the Lake Palace' }, tea: { to: 'mettu', done: 'Through the tea to Bodimettu' },
  dive: { act: 'dive', secs: 150, done: 'A proper dive at Anai Pillaiyar', task: 'Climb the steps and dive from the edge' }, minibus: { to: 'newbus', done: 'Old Bus Stand to New Bus Stand' }, falls: { act: 'sfalls', secs: 150, done: 'Soaked under Suruli Falls', task: 'Walk in and stand under the falls' },
  tractor: { to: 'vbridge', done: 'The load reached the river bridge' }, train: { act: 'station', go: 500, secs: 240, done: 'You caught the train', task: 'Get on the train at the platform' }, cart: { from: 'vbridge', to: 'snaanam', done: 'The bulls reached the bathing steps' },
  pedal: { act: 'boats', go: 120, secs: 210, done: 'Out on the lake, by leg power', task: 'Walk down the ramp and pedal out on the lake' }, share: { carry: 3, secs: 540, done: 'Three people reached their stops', task: 'Take 3 people where they want to go' }, school: { from: 'oldbus', act: 'school', done: 'In through the gate, on time', task: 'Cycle to school and walk in through the gate' }
};
export const BUMPS = 2;
export const mmss = s => { s = Math.max(0, Math.ceil(s)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
export const km = m => m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m) + ' m';
export const starRow = n => '★'.repeat(n) + '☆'.repeat(3 - n);
// the next one nobody has finished yet, else the next in the list
export function after(id, stars) { const i = ADVS.findIndex(a => a[0] === id), L = [...ADVS.slice(i + 1), ...ADVS.slice(0, Math.max(0, i))]; return L.find(a => !stars[a[0]]) || L[0]; }
export const asked = a => ({ id: a[0], zone: a[1], ride: a[2], key: GOALS[a[0]]?.from || a[3], title: a[4], ta: a[5] });
// r: { ta, title, line, stars, why: [[text, got]], facts: [[name, value]], money, best, again, next, nextName, stay }
export function finish(r) {
  const D = $('#done'); D.querySelector('[lang=ta]').textContent = r.ta; D.querySelector('h2').textContent = r.title; D.querySelector('.line').textContent = r.line;
  const st = D.querySelector('.stars'); st.setAttribute('aria-label', r.stars + ' of 3 stars'); st.replaceChildren(...[0, 1, 2].map(i => { const e = el('i', i < r.stars ? 'on' : '', '★'); e.style.animationDelay = .15 + i * .28 + 's'; return e; }));
  D.querySelector('.why').replaceChildren(...r.why.map(([t, ok]) => { const e = el('li', ok ? 'ok' : '', t); e.prepend(el('b', '', ok ? '★' : '☆')); return e; }));
  D.querySelector('.facts').replaceChildren(...r.facts.map(([k, v]) => { const e = el('p'); e.append(el('span', '', k), el('b', '', v)); return e; }));
  const M = D.querySelector('.money'); M.hidden = !r.money; M.textContent = r.money || '';
  const B = D.querySelectorAll('.go button'), set = (b, f, t) => { b.hidden = !f; if (t) b.lastElementChild.textContent = t; b.onclick = () => { D.hidden = true; f(); }; };
  set(B[0], r.next, r.nextName); B[1].hidden = !r.again; B[1].onclick = () => { D.hidden = true; r.again(); }; B[2].onclick = () => { D.hidden = true; r.stay?.(); };
  D.hidden = false; D.scrollTop = 0; (r.next ? B[0] : B[2]).focus({ preventScroll: true });
}
