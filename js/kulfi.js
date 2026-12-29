// TSK Goosebumps Kulfi on Sree Selva Ganapathy Avenue, just north of 60 Feet Scheme Road: the yellow and purple front with its freezer.
import * as THREE from 'three';
import { Geo, SPH, CYL8, rng, BLANK } from './kit.js';
import { person, flushHeads } from './places.js';
const F = "'Baloo Thambi 2',sans-serif", YEL = '#ffc814', PUR = '#4a1a8c';
// the shop's own sign style: white letters in a purple cloud on yellow, cream dripping from the top
function paintSign(c, w, h, ta) {
  c.width = w; c.height = h; const g = c.getContext('2d'), s = h / 300, X = w / 2; const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#ffd935'); bg.addColorStop(1, '#ffb30a'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fffdf4'; g.beginPath(); g.moveTo(0, 0); for (let i = 0, n = Math.round(w / (52 * s)); i <= n; i++) { const x = i / n * w, d = (16 + (i * 37 % 5) * 9) * s, r = w / n / 2; g.lineTo(x - r * .62, 10 * s); g.lineTo(x - r * .62, d); g.arc(x, d, r * .62, Math.PI, 0, true); g.lineTo(x + r * .62, 10 * s); } g.lineTo(w, 0); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const text = (t, x, y, z, fill, out, thick) => { g.font = `800 ${z * s}px ${F}`; g.lineWidth = thick * s; g.strokeStyle = out; g.strokeText(t, x, y * s); g.fillStyle = fill; g.fillText(t, x, y * s); };
  const k = Math.min(1, w / s / 860); for (const pass of [1, 0]) { const o = pass ? PUR : '#2b0c5c', q = pass ? 40 : 12; if (pass) { g.save(); } text('TSK', X - 60 * k * s, 70, 66 * k, YEL, o, q * k); text('Goosebumps', X, 146, 124 * k, '#fff', o, q * k); text('KULFI', X, 226, 80 * k, YEL, o, q * k); if (pass) g.restore(); }
  // the kulfi on its stick
  g.save(); g.translate(X + 62 * k * s, 72 * s); g.rotate(.28); g.fillStyle = '#c98a4a'; g.fillRect(-5 * k * s, 26 * k * s, 10 * k * s, 44 * k * s); g.fillStyle = '#fff3d2'; g.strokeStyle = PUR; g.lineWidth = 6 * k * s; g.beginPath(); g.roundRect(-20 * k * s, -44 * k * s, 40 * k * s, 76 * k * s, 18 * k * s); g.stroke(); g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = ['#7aa23a', '#b5562c', '#a51f3a'][i % 3]; g.fillRect((-13 + i * 11 % 26) * k * s, (-34 + i * 17 % 56) * k * s, 5 * k * s, 4 * k * s); } g.restore();
  if (ta) text(ta, X, 280, 30, '#7a0f1c', '#ffe27a', 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const plate = (w, h, px, ta) => { const c = document.createElement('canvas'), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: BLANK, emissive: 0xffffff, emissiveMap: BLANK, emissiveIntensity: .18 })), none = () => { }; m.onBeforeRender = () => { m.onBeforeRender = none; m.material.map = m.material.emissiveMap = paintSign(c, px, Math.round(px * h / w), ta); }; return m; };
export function planKulfi(W) {
  const [x, z] = W.xy(10.0049347, 77.4843196), r = W.road(x, z); if (!r || r.o > 8) return; if (!r.s.w.name) r.s.w.name = 'Sree Selva Ganapathy Avenue';
  W.shops.push({ en: 'TSK GOOSEBUMPS KULFI', ta: 'கூஸ்பம்ப்ஸ் குல்ஃபி', road: new RegExp('^' + r.s.w.name + '$'), x: x + 8, z, w: 10, d: 9, floors: 2, hue: '#f3e6c4', style: { bg: YEL, fg: PUR, edge: PUR }, lift: 1.75, key: 'kulfi', name: 'TSK Goosebumps Kulfi', text: 'Kulfi with pista and nuts, on Sree Selva Ganapathy Avenue near the Meenakshi Sundareswarar temple. Stop for one on a hot day.', sign: () => plate(9.4, 3, 1200, 'கூஸ்பம்ப்ஸ் குல்ஃபி'), raise: raiseKulfi });
}
function raiseKulfi(W, G, q, vx, vz, y) {
  const B = new Geo, r = rng(81), a = Math.atan2(vx, vz), ux = vz, uz = -vx, at = (s, t) => [q[0] + ux * s + vx * t, q[1] + uz * s + vz * t], box = (s, t, y0, w, h, d, k) => { const p = at(s, t); B.box(p[0], y + y0, p[1], w, h, d, k, ux, uz); };
  // chest freezer with the sign printed on it, and the owner behind it
  box(-2, -.9, .1, 2.7, .82, .95, YEL); box(-2, -.9, .92, 2.78, .1, 1.02, '#f4f4f0'); box(-2, -.9, 1.02, .06, .05, .9, '#8f9498'); for (const e of [1, -1]) for (const t of [-.5, -1.3]) box(-2 + e * 1.2, t, 0, .1, .1, .1, '#33363a');
  const f = plate(2.6, .78, 900); { const p = at(-2, -.9 + .485); f.position.set(p[0], y + .51, p[1]); f.rotation.y = a; G.add(f); }
  { const p = at(-2, -1.75); person(B, r, p[0], y, p[1], a, 'stand'); }
  // yellow chairs with people eating
  for (const [s, face, who] of [[1.1, -Math.PI / 2, 1], [2.3, Math.PI / 2, 1], [3.6, .2, 0]]) { box(s, -.6, .42, .46, .05, .46, '#ffd21a'); for (const i of [1, -1]) for (const j of [1, -1]) box(s + i * .19, -.6 + j * .19, 0, .05, .42, .05, '#ffd21a'); const p = at(s - Math.sin(face) * .22, -.6 - Math.cos(face) * .22), h = a + face; B.box(p[0], y + .45, p[1], .46, .48, .05, '#ffd21a', Math.cos(h), -Math.sin(h)); if (who) { const m = at(s, -.6); person(B, r, m[0], y, m[1], a + face, 'sit'); const e = at(s + Math.sin(face) * .42, -.6 + Math.cos(face) * .42); kulfi(B, e[0], y + 1.02, e[1], .42); } }
  // a big kulfi by the door, so nobody rides past it
  { const p = at(4.3, .1); B.add(CYL8, PUR, p[0], y + .12, p[1], 0, 0, 0, .42, .24, .42); kulfi(B, p[0], y + 1.45, p[1], 3.4, a); }
  const m = new THREE.Mesh(B.done(), W.mPlain); m.castShadow = m.receiveShadow = true; G.add(m); flushHeads(G);
  const p = at(-2, -.9); W.addWall?.(p[0], p[1], 2.8, 1.1, ux, uz, y - .5, y + 1.1);
}
function kulfi(B, x, y, z, s, a = 0) { B.add(CYL8, '#c98a4a', x, y - .3 * s, z, 0, 0, 0, .022 * s, .26 * s, .022 * s); B.add(CYL8, '#fff0c8', x, y, z, 0, 0, 0, .085 * s, .3 * s, .085 * s); B.add(SPH, '#fff0c8', x, y + .15 * s, z, 0, 0, 0, .085 * s, .07 * s, .085 * s); B.add(SPH, '#fff0c8', x, y - .15 * s, z, 0, 0, 0, .085 * s, .03 * s, .085 * s); for (let i = 0; i < 16; i++) { const t = i * 2.4 + a; B.add(SPH, ['#7aa23a', '#b5562c', '#a51f3a', '#5f8f2e'][i % 4], x + Math.sin(t) * .084 * s, y + (-.13 + i * .0185) * s, z + Math.cos(t) * .084 * s, 0, 0, 0, .012 * s); } }
