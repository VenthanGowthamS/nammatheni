// Three town temples built from how they really look: Pethatchi Vinayagar beside the railway gate, Ganesa Kandha Perumal at NRT Nagar,
// and Meenakshi Sundareswarar on Madurai Road.
import * as THREE from 'three';
import { Geo, rng, pick, SPH, CONE, CYL8 } from './kit.js';
import { frame } from './places.js';
import { kitOf, tree } from './grounds.js';
import { gopuram } from './landmarks.js';
import { lit, shut } from './doors.js';

export function planKovil(W, P) {
  const r = W.road(150, -541); if (!r) return; const s = r.s, l = Math.hypot(s.dx, s.dz); let nx = -s.dz / l, nz = s.dx / l; if (nx > 0) { nx = -nx; nz = -nz; } // away from the road, to the west
  const cx = s.ax + s.dx * r.t, cz = s.az + s.dz * r.t, o = s.w.hw + 2.2, x = cx + nx * o, z = cz + nz * o; W.petha = { x: x + nx * 7, z: z + nz * 7, fx: x, fz: z, ux: nz, uz: -nx, y: r.y };
  { const q = (s, t, r) => W.clear.push([x + nz * s + nx * t, z - nx * s + nz * t, r]); q(0, 7, 13); q(-19, 7, 11); q(17, 7, 9); q(-32, 6, 7); q(46, 5, 9); } /* free on both sides, so it is seen from far along the road */ P('pethatchi', 'Pethatchi Vinayagar Temple', 'பெத்தாட்சி விநாயகர் கோவில்', 'The cream stone temple beside the railway gate on Periyakulam Road.', { x: W.petha.x, z: W.petha.z, y: r.y, road: [cx, cz] }, 15);
}

const CR = '#eccf8e', C2 = '#d9b668', C3 = '#f7e4b0';
// a cream stone tower: square storeys with small shrines on the corners, a ribbed dome and a brass pot
function vimanam(B, put, w, h, seed = 1) {
  const r = rng(seed), n = h > 5 ? 3 : 2, box = (s, t, y, a, b, c, k) => put(s, t, y, a, b, c, k); let y = 0; const th = h * .56 / n;
  for (let i = 0; i < n; i++) { const a = w * (1 - i * .2); box(0, 0, y, a * .9, th, a * .9, CR); box(0, 0, y + th * .78, a * 1.04, th * .1, a * 1.04, C3); box(0, 0, y + th * .88, a * .98, th * .12, a * .98, C2);
    for (const [s, t] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { box(s * a * .46, t * a * .46, y + th * .08, a * (t ? .3 : .08), th * .66, a * (s ? .3 : .08), C3); box(s * a * .5, t * a * .5, y + th * .1, a * (t ? .16 : .06), th * .48, a * (s ? .16 : .06), pick(r, ['#c9a45a', '#d8b878', '#b98f4c'])); }
    for (const s of [1, -1]) for (const t of [1, -1]) { box(s * a * .41, t * a * .41, y + th, a * .19, th * .2, a * .19, CR); put.g(SPH, C3, s * a * .41, t * a * .41, y + th * 1.24, a * .11, a * .1, a * .11); put.g(CONE, C2, s * a * .41, t * a * .41, y + th * 1.42, a * .02, a * .08, a * .02); }
    y += th; }
  const d = w * .31; box(0, 0, y, d * 1.5, h * .06, d * 1.5, CR); y += h * .06; put.g(CYL8, C3, 0, 0, y + h * .02, d * 1.15, h * .045, d * 1.15); put.g(SPH, CR, 0, 0, y + h * .13, d * .98, h * .15, d * .98);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; put.g(SPH, C2, Math.cos(a) * d * .82, Math.sin(a) * d * .82, y + h * .12, d * .16, h * .12, d * .16); } for (const [s, t] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put.g(SPH, C3, s * d * .86, t * d * .86, y + h * .11, d * (t ? .36 : .14), h * .1, d * (s ? .36 : .14));
  put.g(CYL8, C3, 0, 0, y + h * .275, d * .42, h * .03, d * .42); put.g(SPH, '#e0a83a', 0, 0, y + h * .32, d * .16, h * .035, d * .16); put.g(CONE, '#e0a83a', 0, 0, y + h * .39, d * .06, h * .08, d * .06);
}

export function raiseKovil(W, G0) {
  const c = W.petha, G = new THREE.Group, F = frame(c.fx, c.fz, c.ux, c.uz), B = new Geo, K = kitOf(W, G, F, B), y = c.y + .02, r = rng(23), wl = '#a9a6a0', face = Math.atan2(F.uz, -F.ux); G0.add(G);
  // s grows to the south (the railway), t away from the road
  K.box(0, 6.6, y - 1.6, 21.5, 1.72, 13.4, '#a9a59b'); K.deck(0, 6.6, 21.5, 13.4, y + .12);
  // grey compound wall with two green gates
  const seg = (a, b) => { const w = b - a, m = (a + b) / 2; K.box(m, .2, y + .1, w, 1.75, .28, wl); K.box(m, .2, y + 1.85, w + .06, .14, .42, '#c4c0b8'); for (let i = 0; i < w / 1.5; i++) K.box(a + (i + .5) * w / Math.ceil(w / 1.5), .04, y + .35, .06, 1.35, .05, '#8f8c86'); K.wall(m, .2, w, .3, y - 1, y + 2.4); };
  seg(-10.6, -4.2); seg(-1.6, 3.4); seg(6, 10.6); for (const [a, b] of [[-4.2, -1.6], [3.4, 6]]) for (const [h, e] of [[a, 1], [b, -1]]) { K.box(h, .2, y + .1, .5, 2.75, .5, '#a5a39d'); K.box(h, .2, y + 2.85, .66, .16, .66, C2); }
  for (const [a, b] of [[-4.2, -1.6], [3.4, 6]]) { shut(lit(F, B, (a + b) / 2, .2, y + .12), b - a - .5, 2.35, { wood: '#1f5b3c', panel: '#2f7a52', stud: '#d9c06a', gap: '#123a26' }); K.wall((a + b) / 2, .2, b - a, .3, y - 1, y + 2.6); }
  for (const s of [-10.7, 10.7]) { K.box(s, 6.8, y + .1, .28, 2.2, 13, wl); K.wall(s, 6.8, .3, 13, y - 1, y + 2.4); } K.box(0, 13.2, y + .1, 21.6, 2.4, .28, wl); K.wall(0, 13.2, 21.6, .3, y - 1, y + 2.5);
  // the open pillared hall over both gates; sloping stone eaves
  const Y = y + .12, hall = (s0, w, t0, d, h) => { for (const [i, n] of [[0, Math.round(w / 2.4)]]) for (let a = 0; a <= n; a++) for (const t of [t0 + .3, t0 + d - .3]) { const s = s0 - w / 2 + .35 + a / n * (w - .7); if (Math.abs(s + 3.6) < .3) continue; K.box(s, t, Y, .52, .55, .52, C2); K.box(s, t, Y + .55, .34, h - 1.15, .34, CR); K.box(s, t, Y + h * .5, .44, .18, .44, C3); K.box(s, t, Y + h - .62, .56, .22, .56, C3); K.box(s, t, Y + h - .4, .95, .4, .5, C2); K.wall(s, t, .4, .4, Y - 1, Y + h); }
    K.box(s0, t0 + d / 2, Y + h, w, .34, d, CR); for (const e of [-1, 1]) { const q = (s, t, yy) => { const p = F.at(s, t); return [p[0], yy, p[1]]; }, t = e < 0 ? t0 : t0 + d; B.quad(q(s0 - w / 2 - .5, t + e * .95, Y + h - .28), q(s0 + w / 2 + .5, t + e * .95, Y + h - .28), q(s0 + w / 2 + .1, t, Y + h + .34), q(s0 - w / 2 - .1, t, Y + h + .34), [-F.uz * e * .5, .85, F.ux * e * .5], C3); B.quad(q(s0 - w / 2 - .5, t + e * .95, Y + h - .29), q(s0 + w / 2 + .5, t + e * .95, Y + h - .29), q(s0 + w / 2 + .1, t, Y + h + .1), q(s0 - w / 2 - .1, t, Y + h + .1), [0, -1, 0], C2); } K.box(s0, t0 + .2, Y + h + .34, w + .2, .36, .5, CR); K.box(s0, t0 + .2, Y + h + .7, w + .3, .1, .6, C3); for (let i = 0, n = Math.round(w / 1.1); i <= n; i++) { const p = F.at(s0 - w / 2 + i / n * w, t0 + .2); B.add(SPH, C2, p[0], Y + h + .92, p[1], 0, 0, 0, .16, .18, .16); } };
  hall(4.7, 6.4, 1.1, 5.6, 3.3); hall(-3.6, 9.4, 1.1, 5.6, 3.7);
  // the rooms behind, shut; the towers stand over them
  for (const [s0, w, h, g] of [[-3.6, 4.4, 3.7, 1.05], [-8, 3.4, 3.7, .75], [4.7, 3.8, 3.3, .75]]) { const t0 = 7.6, d = 4.6; for (const e of [1, -1]) { K.box(s0 + e * (w / 2 - .15), t0 + d / 2, Y, .3, h, d, CR); K.wall(s0 + e * (w / 2 - .15), t0 + d / 2, .3, d, Y - 1, Y + h); K.box(s0 + e * (w / 2 + g) / 2, t0, Y, w / 2 - g, h, .3, CR); K.wall(s0 + e * (w / 2 + g) / 2, t0, w / 2 - g, .3, Y - 1, Y + h); K.box(s0 + e * (g + .1), t0 - .18, Y, .18, 2.4, .14, '#c9952a'); } K.box(s0, t0, Y + 2.6, g * 2 + .3, h - 2.6, .3, CR); K.box(s0, t0 - .18, Y + 2.4, g * 2 + .4, .2, .14, '#c9952a'); K.box(s0, t0 + d - .18, Y, w - .3, h, .04, '#7a1f1a'); K.box(s0, t0 + d, Y, w, h, .3, '#f2ede2'); K.wall(s0, t0 + d, w, .3, Y - 1, Y + h); K.box(s0, t0 + d / 2, Y + h, w + .4, .3, d + .4, C3); K.wall(s0, t0 + 2.2, w - .6, .5, Y - 1, Y + 1); shut(lit(F, B, s0, t0, Y), g * 2, 2.6); K.wall(s0, t0, g * 2, .3, Y - 1, Y + h); }
  const roof = (s, h) => lit(F, B, s, 9.9, Y + h + .3); vimanam(B, roof(-3.6, 3.7), 5, 11.2, 3); vimanam(B, roof(-8.3, 3.7), 4, 8.8, 5); vimanam(B, roof(4.7, 3.3), 4, 8, 9); vimanam(B, lit(F, B, 9, 11, Y + 2.5), 2.5, 4.6, 12); K.box(9, 11, Y, 2.7, 2.5, 2.7, CR);
  // the arched niche above the middle gate, with a stone lattice
  { const q = lit(F, B, -2.9, 1.5, Y + 4.1); q(0, 0, 0, 2.7, .3, .8, C2); for (const e of [1, -1]) { q(e * 1.1, 0, .3, .32, 1.35, .6, C3); q.g(SPH, C2, e * 1.1, -.1, 1.7, .22, .2, .3); } for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; q.g(SPH, i % 2 ? C3 : C2, Math.cos(a) * 1.12, 0, 1.62 + Math.sin(a) * 1.05, .22, .22, .34); } q(0, .22, .3, 1.9, 1.9, .1, '#c7a868'); for (let i = -2; i <= 2; i++) q(i * .36, -.02, .35, .1, 1.7, .1, C3); for (const h of [.8, 1.35]) q(0, -.04, h, 1.8, .09, .1, C3); q.g(CONE, C2, 0, 0, 2.95, .1, .4, .1); }
  // the name board and a notice
  K.sign(-2.9, -.17, Y + 2.86, 1, ['அருள்மிகு பெத்தாட்சி விநாயகர் கோவில்', 'PETHATCHI VINAYAGAR TEMPLE'], { w: 5.8, h: 1, bg: '#1f5b4c', fg: '#ffffff', edge: '#ffd94a' }); K.box(1.2, .02, y + .5, 1.15, 1.35, .05, '#f0d23a'); for (let i = 0; i < 6; i++) K.box(1.2, -.01, y + .65 + i * .18, .9, .05, .02, i % 2 ? '#c8102e' : '#1f6b45');
  // a flower seller's table
  { const p = F.at(1.5, -.75); K.box(1.5, -.9, y, 1.5, .78, .8, '#8a5a34'); for (let i = 0; i < 26; i++) { const q = F.at(.95 + r() * 1.1, -1.15 + r() * .5); B.add(SPH, pick(r, ['#ffc21a', '#fff', '#e0402a', '#f58a3a', '#e06aa6']), q[0], y + .83, q[1], 0, 0, 0, .09, .07, .09); } }
  // stalls under a blue sheet beside the wall: flowers and coconuts; neem trees on the open ground
  { const q = (s, t, h) => { const p = F.at(s, t); return [p[0], h, p[1]]; }, bl = '#2f6fd0', a0 = 11.4, a1 = 19.6; K.box(15.5, 3, y - .3, 8.6, .36, 5, '#b8ad98'); K.wall(15.5, 3.6, 7.6, 2.6, y - 1, y + 2.6);
    for (const [up, k] of [[1, bl], [-1, '#265bb0']]) B.quad(q(a0, -.5, y + 2.55 - (up < 0) * .02), q(a1, -.5, y + 2.55 - (up < 0) * .02), q(a1, 5.4, y + 3.35 - (up < 0) * .02), q(a0, 5.4, y + 3.35 - (up < 0) * .02), [0, up, 0], k); for (let i = 0; i < 14; i++) K.box(a0 + (i + .5) * (a1 - a0) / 14, -.5, y + 2.33, .54, .24, .03, i % 2 ? '#ffffff' : bl);
    for (const s of [a0 + .1, 15.5, a1 - .1]) for (const [t, h] of [[-.3, 2.5], [5.2, 3.3]]) K.box(s, t, y, .09, h, .09, '#6a5a44'); K.box(15.5, 5.2, y, 8.2, 2.9, .1, '#c9b48a');
    for (const [s, k] of [[13.4, 0], [17.6, 1]]) { K.box(s, 1, y + .06, 3.4, .78, 1.1, '#9a6236'); K.box(s, .98, y + .84, 3.5, .06, 1.2, '#7a4a26'); for (let i = 0; i < 34; i++) { const p = F.at(s - 1.5 + r() * 3, .6 + r() * .85); B.add(SPH, k ? pick(r, ['#ffb31a', '#fff', '#e0402a', '#ffd84a', '#e06aa6']) : pick(r, ['#7a5230', '#8f6338', '#5f9a3a', '#f0cf3a']), p[0], y + .98, p[1], 0, 0, 0, k ? .13 : .12, k ? .09 : .13, .12); }
      for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const p = F.at(s - 1.6 + i * .4, .1); B.add(SPH, k ? ['#ffb31a', '#ffffff', '#e0402a'][i % 3] : ['#ffd84a', '#fff'][i % 2], p[0], y + 2.3 - j * .11, p[1], 0, 0, 0, .07, .06, .07); } }
    K.sign(15.5, -.56, y + 2.72, 1, ['பூ · தேங்காய்', 'FLOWERS · COCONUT'], { w: 4.6, h: .66, bg: '#c4201c', fg: '#fff', edge: '#ffe14a' });
    for (const [s, t, h] of [[-14.5, 15, 1.15], [-23, 13, 1], [-19, 19, 1.2], [-31, 14, 1.1]]) { const p = F.at(s, t); tree(W, B, r, p[0], W.ground(p[0], p[1]), p[1], h); } }
  K.put(B); W.live.push((dt, p) => { G.visible = Math.hypot(p.x - c.x, p.z - c.z) < (W.lite ? 420 : 650); });
}

// Meenakshi Sundareswarar: a tall painted gopuram on the left, the yellow and maroon striped hall along the road
export function raiseMeen(W, G0, p) {
  const G = new THREE.Group, F = frame(p.x + p.fx * 6, p.z + p.fz * 6, -p.fz, p.fx), B = new Geo, K = kitOf(W, G, F, B), y = p.y - .1, r = rng(31), face = Math.atan2(p.fx, p.fz), ye = '#ffcf1a', mr = '#8a1f1a'; G0.add(G);
  // s grows to the left as you face the temple
  const gs = 7.4, gw = 8.6, gd = 6.4; K.box(-1, 6, y - 1.4, 27, 1.5, 13.4, '#b3aa9c'); K.deck(-1, 6, 27, 13.4, y + .1); const Y = y + .1;
  // the stone foot of the tower with its great carved door
  for (const e of [1, -1]) { K.box(gs + e * 2.95, 1.4 + gd / 2, Y, 2.7, 4.5, gd, '#a08a70'); for (let i = 0; i < 3; i++) { K.box(gs + e * (1.95 + i * 1), 1.32, Y, .26, 4.2, .22, '#b9a588'); K.box(gs + e * (1.95 + i * 1), 1.28, Y + 2.2, .36, .26, .3, '#8f7a60'); } K.box(gs + e * 1.72, 1.25, Y, .3, 4.1, .34, '#c8372b'); }
  K.box(gs, 1.4 + gd / 2, Y + 4, gw, .5, gd, '#a08a70'); K.box(gs, 2.1, Y, 3.3, 4, .3, '#7a4526'); for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { K.box(gs - 1.35 + i * .54, 1.93, Y + .22 + j * .54, .42, .42, .06, '#935a32'); K.box(gs - 1.35 + i * .54, 1.89, Y + .37 + j * .54, .12, .12, .05, '#d9a83a'); } K.box(gs, 1.92, Y, .06, 4, .08, '#4a2814');
  K.wall(gs, 1.4 + gd / 2, gw, gd, y - 1, y + 20);
  // painted eaves, then the tiers full of figures
  for (const [h, k, a] of [[4.5, '#f3e9d2', 1.1], [4.68, '#2f8fc9', 1.13], [4.84, '#e0402a', 1.1], [5, '#f4b52a', 1.06]]) K.box(gs, 1.4 + gd / 2, Y + h, gw * a, .16, gd * a, k); for (let i = 0; i < 18; i++) { const q = F.at(gs - gw * .52 + (i + .5) * gw * 1.04 / 18, 1.02); B.add(SPH, ['#e06aa6', '#3da35d', '#f4b52a', '#2f8fc9'][i % 4], q[0], Y + 4.62, q[1], 0, 0, 0, .2, .16, .12); }
  { const T = gopuram(gw * 1.02, gd * 1.02, 17.6, 6, 12), m = new THREE.Mesh(T.done(), W.mPlain), q = F.at(gs, 1.4 + gd / 2); m.position.set(q[0], Y + 5.15 - 17.6 * .2 * 1.08 + .02, q[1]); m.rotation.y = face; m.castShadow = m.receiveShadow = true; G.add(m); }
  // the striped hall: yellow and maroon, dark windows with grilles, a blue and pink roof edge
  const a0 = -13.8, a1 = 2.9, L = a1 - a0, H = 4.1, mid = (a0 + a1) / 2; const c = .9, hw = 1.7; for (const [s0, s1, t0, t1] of [[a0, c - hw, 1.1, 11.7], [c + hw, a1, 1.1, 11.7], [c - hw, c + hw, 6, 11.7]]) { K.box((s0 + s1) / 2, (t0 + t1) / 2, Y, s1 - s0, H, t1 - t0, ye); K.wall((s0 + s1) / 2, (t0 + t1) / 2, s1 - s0, t1 - t0, y - 1, y + H); } K.box(c, 1.25, Y + 3.05, hw * 2, H - 3.05, .3, ye); K.box(c, 3.6, Y + H - .4, hw * 2, .4, 4.8, '#e2b877'); K.box(c, 5.96, Y, hw * 2, H, .05, '#7a1f1a'); for (const e of [1, -1]) { K.box(c + e * (hw - .02), 3.7, Y, .05, H, 4.5, '#a8452f'); K.box(c + e * (hw - .1), 1.02, Y, .2, 3, .16, '#c9952a'); } shut(lit(F, B, c, 1.2, Y), hw * 2 - .2, 2.95, { wood: '#1f4a38', panel: '#2f7a5a', stud: '#d9c06a', gap: '#102a20' }); K.wall(c, 1.3, hw * 2, .5, y - 1, y + H); K.box(c, 1, Y + 2.95, hw * 2, .16, .2, '#c9952a');
  const n = Math.round(L / .46); for (let i = 0; i < n; i += 2) { const s = a0 + (i + .5) * L / n; if (Math.abs(s - c) > hw) K.box(s, 1.06, Y, L / n, H - .75, .05, mr); } for (let i = 0; i < 22; i += 2) K.box(a0 - .02, 1.3 + (i + .5) * 10.4 / 22, Y, .06, H - .75, 10.4 / 22, mr);
  for (const s of [-10.6, -6.6, -2.4]) { K.box(s, 1.0, Y + 1.75, 2.3, 1.5, .1, '#2a2420'); for (let i = 0; i < 9; i++) K.box(s - 1.05 + i * .26, .93, Y + 1.75, .035, 1.5, .03, '#c9c2b0'); for (const h of [1.7, 3.25]) K.box(s, .95, Y + h, 2.5, .1, .2, ye); K.box(s, .7, Y + 3.42, 2.8, .1, .9, '#7d8187'); }
  // the small green door with its own arch
  for (let i = 0; i <= 16; i++) { const q = F.at(c + Math.cos(i / 16 * Math.PI) * 1.75, .9); B.add(SPH, i % 2 ? '#2f8fc9' : '#e06aa6', q[0], Y + 3.0 + Math.sin(i / 16 * Math.PI) * 1.15, q[1], 0, 0, 0, .19, .19, .15); }
  for (const [h, d, k] of [[H, 11.3, '#2f6fc0'], [H + .2, 11.1, '#e06aa6'], [H + .36, 11.3, '#f3e9d2']]) K.box(mid, 6.4, Y + h, L + .5, h > H + .3 ? .12 : .2, d, k); for (let i = 0; i < 26; i++) K.box(a0 + (i + .5) * L / 26, .72, Y + H + .04, .3, .3, .06, ['#ffc21a', '#e0402a', '#3da35d'][i % 3]);
  // brass pots along the roof, and the two small towers behind
  for (const s of [-12.6, -9.2, -5.6, -1.4, 2]) { const q = lit(F, B, s, 1.5, Y + H + .48); q(0, 0, 0, 1.1, .2, .6, '#e9d9b0'); q(0, 0, .2, .7, .3, .44, pick(r, ['#2f8fc9', '#3da35d', '#e0402a', '#e06aa6'])); q.g(SPH, '#f4c53a', 0, 0, .74, .26, .28, .26); q.g(CONE, '#f4c53a', 0, 0, 1.18, .1, .42, .1); }
  for (const [s, k, sd] of [[-4.2, 5.4, 6], [-9.8, 4.7, 17]]) { const T = gopuram(3.6, 3.6, k, 3, sd), m = new THREE.Mesh(T.done(), W.mPlain), q = F.at(s, 8); m.position.set(q[0], Y + H + .3, q[1]); m.rotation.y = face; m.castShadow = true; G.add(m); }
  // flag mast with brass rings, seen over the wall
  { const q = F.at(3.6, 9.6); B.tube([q[0], Y, q[1]], [q[0], Y + 9.4, q[1]], .13, '#d9a83a', 8); for (let i = 0; i < 8; i++) B.add(CYL8, '#f0cf6a', q[0], Y + 1 + i * 1.05, q[1], 0, 0, 0, .19, .1, .19); for (let i = 0; i < 3; i++) K.box(3.1, 9.6, Y + 8.5 + i * .34, 1, .08, .3, '#d9a83a'); }
  // left end: striped wall and notices
  K.box(12.2, 2.2, y - 1, 1.2, 3.3, .3, ye); for (let i = 0; i < 2; i++) K.box(11.95 + i * .5, 2.03, Y, .22, 2.2, .04, mr); K.wall(12.2, 2.2, 1.2, .3, y - 1, y + 3);
  K.sign(gs, 1.05, Y + 4.32, 1, ['அருள்மிகு மீனாட்சி சுந்தரேஸ்வரர் திருக்கோவில்'], { w: 7.4, h: .66, bg: '#ffc21a', fg: '#7a0f1c', edge: '#7a0f1c' }); K.sign(-6.6, .62, Y + 3.86, 1, ['மீனாட்சி சுந்தரேஸ்வரர் கோவில்', 'MEENAKSHI SUNDARESWARAR TEMPLE'], { w: 7.6, h: 1.25, bg: '#ffc21a', fg: '#7a0f1c', edge: '#7a0f1c' });
  // steps and a garland stall
  for (let i = 0; i < 3; i++) K.box(gs, .75 - i * .42, y - .5, 4.4 + i * .5, .5 - i * .14, .44, '#c9c2b2');
  K.box(3.7, -.2, y, 1.5, .75, .8, '#8a5a34'); for (let i = 0; i < 28; i++) { const q = F.at(3.05 + r() * 1.3, -.5 + r() * .6); B.add(SPH, pick(r, ['#ffc21a', '#fff', '#e0402a', '#e06aa6']), q[0], y + .82, q[1], 0, 0, 0, .09, .08, .09); } K.box(3.7, .1, y + 2.3, 1.9, .06, 1.6, '#2f7fb8'); for (const e of [1, -1]) K.box(3.7 + e * .85, -.5, y, .06, 2.3, .06, '#7d8186');
  K.put(B); W.live.push((dt, q) => { G.visible = Math.hypot(q.x - p.x, q.z - p.z) < (W.lite ? 480 : 760); });
}

// Sri Ganesa Kandha Perumal: a peach gate with painted steps and a painted flower above it, striped walls, and three towers side by side
export function raisePerumal(W, G0, p) {
  const G = new THREE.Group, F = frame(p.x, p.z, -p.fz, p.fx), B = new Geo, K = kitOf(W, G, F, B), y = p.y - .05, Y = y + .3, r = rng(57), pe = '#f2c581', pd = '#dba95f', mr = '#7a1f2a', cr = '#f7ecd2', rd = '#c2242a'; G0.add(G);
  K.box(0, 1.2, y - 1.8, 21, 1.8, 19.2, '#bdb3a2'); K.deck(0, 1.2, 21, 19.2, y); { const q = F.at(0, -10.4); B.flat(q[0], q[1], F.ux, F.uz, 6.4, 5, y + .012, '#b3a998'); }
  // the gate: two peach pillars, a deep beam with the name, cream doors, shut
  for (const e of [1, -1]) { K.box(e * 3, -8, y - .6, 1.35, 4.7, 1.3, pe); K.box(e * 3, -8, y, 1.5, .5, 1.45, pd); K.box(e * 3, -8, y + 3.75, 1.7, .3, 1.6, pd); K.wall(e * 3, -8, 1.4, 1.3, y - 1, y + 6); }
  shut(lit(F, B, 0, -8, y + .02), 4.64, 3.7, { wood: '#e9dcb8', panel: '#f7ecd2', stud: '#c9952a', gap: '#b9a06a' }); K.wall(0, -8, 4.8, .8, y - 1, y + 4.6);
  K.box(0, -8, y + 4.05, 9.2, .95, 1.9, pe); K.box(0, -8, y + 4.98, 9.4, .1, 2.05, pd); K.box(0, -8.98, y + 4.02, 6.2, .1, .06, pd); K.sign(0, -9.0, y + 4.55, 1, ['ஸ்ரீ கணேச கந்த பெருமாள் திருக்கோவில்', 'SRI GANESA KANDHA PERUMAL TEMPLE'], { w: 7.4, h: .9, bg: '#fbf5e4', fg: '#7a1f2a', edge: '#fbf5e4', one: true });
  for (const e of [1, -1]) [[2.75, mr, '#c9b9ae'], [2.05, '#2a62b0', '#9fc4e8'], [1.4, '#0f8f6a', '#9fe0c4'], [.8, mr, '#c9b9ae']].forEach(([w, k, l], i) => { K.box(e * (1.6 + w / 2), -8, y + 5.08 + i * .6, w, .56, 1.1, k); K.box(e * (1.6 + w / 2), -8, y + 5.6 + i * .6, w + .08, .09, 1.2, i % 2 ? '#e08a94' : '#e9c9a0'); const n = Math.max(2, Math.round(w / .34)); for (let j = 0; j < n; j++) for (const f of [1, -1]) { const q = F.at(e * (1.6 + (j + .5) * w / n), -8 - f * .56); B.add(TOR, l, q[0], y + 5.34 + i * .6, q[1], 0, Math.atan2(p.fx, p.fz), j % 2 ? 1 : -1, .13, .13, .1); } });
  for (const e of [1, -1]) { K.box(e * 1.42, -8, y + 5.08, .34, 2.7, 1.2, '#e08a94'); K.box(e * 1.42, -8.05, y + 5.08, .16, 2.7, 1.2, '#f0b9b4'); } K.box(0, -7.8, y + 5.08, 2.6, 2.7, .3, '#4a1a26'); K.box(0, -8, y + 7.78, 3.5, .22, 1.35, '#2a62b0'); K.box(0, -8, y + 8, 2.8, .4, 1, '#0f8f6a'); K.box(0, -8, y + 8.4, 2, .34, .8, '#e08a94'); for (const s of [-.7, 0, .7]) { const q = F.at(s, -8); B.add(SPH, '#f0c04a', q[0], y + 8.92, q[1], 0, 0, 0, .15, .2, .15); B.add(CONE, '#f0c04a', q[0], y + 9.22, q[1], 0, 0, 0, .06, .24, .06); }
  { const q = lit(F, B, 0, -8.05, y + 5.1); q.g(SPH, '#f7ecd2', 0, 0, 1.32, 1.02, 1.02, .06); for (const [n, d, z, k] of [[14, .78, .2, '#e0402a'], [10, .5, .17, '#f4b52a'], [6, .26, .14, '#e06aa6']]) for (let i = 0; i < n; i++) { const a = i / n * 6.283; q.g(SPH, k, Math.cos(a) * d, -.06, 1.32 + Math.sin(a) * d, z, z, .05); } q.g(SPH, '#f4c53a', 0, -.08, 1.32, .15, .15, .07); }
  // the compound wall, striped red and white, with a peach cap
  const run = (s0, t0, s1, t1) => { const l = Math.hypot(s1 - s0, t1 - t0), al = s0 !== s1, m = [(s0 + s1) / 2, (t0 + t1) / 2], n = Math.round(l / .5); K.box(m[0], m[1], y - .8, al ? l : .26, 3, al ? .26 : l, '#f4efe2'); for (let i = 0; i < n; i += 2) { const k = (i + .5) / n; K.box(s0 + (s1 - s0) * k, t0 + (t1 - t0) * k, y, al ? l / n : .3, 2.2, al ? .3 : l / n, rd); } K.box(m[0], m[1], y + 2.2, al ? l + .1 : .42, .16, al ? .42 : l + .1, pd); K.wall(...m, al ? l : .3, al ? .3 : l, y - 2, y + 2.6); };
  run(-10.3, -8, -3.7, -8); run(3.7, -8, 10.3, -8); run(-10.3, -8, -10.3, 10.6); run(10.3, -8, 10.3, 10.6); run(-10.3, 10.6, 10.3, 10.6);
  // the small canopy inside with the name again
  for (const e of [1, -1]) for (const t of [-3.4, -1.8]) { K.box(e * 2.3, t, y, .3, 3, .3, pe); K.wall(e * 2.3, t, .3, .3, y - 1, y + 3); } K.box(0, -2.6, y + 3, 5.4, .25, 2.5, cr); K.box(0, -3.75, y + 3.2, 5, .75, .12, '#fbf5e4'); K.sign(0, -3.84, y + 3.58, 1, ['ஸ்ரீ கணேச கந்த பெருமாள்'], { w: 4.7, h: .62, bg: '#fbf5e4', fg: '#7a1f2a', edge: '#c2242a', one: true }); K.box(0, -3.6, y + 4, 1.7, 1.2, .2, '#2a62b0');
  // the hall and its three rooms, shut
  K.box(0, 4.6, y, 17.4, .3, 9.6, '#c9bfae'); K.deck(0, 4.6, 17.4, 9.6, Y); K.box(0, -.35, y, 5, .15, .5, '#c9bfae');
  for (const s of [-8.2, -5.5, -2.7, 2.7, 5.5, 8.2]) for (const t of [.4, 4.7]) { K.box(s, t, Y, .56, .6, .56, mr); K.box(s, t, Y + .6, .38, 2.7, .38, '#fbf3dd'); for (const h of [1.1, 2.7]) K.box(s, t, Y + h, .46, .14, .46, '#d9a22e'); K.box(s, t, Y + 3.25, .7, .35, .7, '#2f8f8a'); K.wall(s, t, .5, .5, Y - 1, Y + 4); } K.box(0, 4.7, Y + 3.6, 17.8, .3, 10.2, cr); K.box(0, -.35, Y + 3.5, 18, .5, .16, rd); K.box(0, -.3, Y + 3.95, 17.8, .7, .3, pe); for (let i = 0; i < 18; i++) { const q = F.at(-8.5 + i, -.45); B.add(SPH, i % 2 ? '#2f8fc9' : '#ffc21a', q[0], Y + 4.3, q[1], 0, 0, 0, .24, .2, .1); }
  for (const [s0, w, g] of [[5.5, 4.8, 1], [0, 5.4, 1.25], [-5.5, 4.8, 1]]) { const t0 = 5.4, d = 3.8; for (const e of [1, -1]) { K.box(s0 + e * (w / 2 - .15), t0 + d / 2, Y, .3, 3.6, d, pe); K.wall(s0 + e * (w / 2 - .15), t0 + d / 2, .3, d, Y - 1, Y + 3.6); K.box(s0 + e * (w / 2 + g) / 2, t0, Y, w / 2 - g, 3.6, .3, pe); K.wall(s0 + e * (w / 2 + g) / 2, t0, w / 2 - g, .3, Y - 1, Y + 3.6); K.box(s0 + e * (g + .12), t0 - .2, Y, .22, 2.7, .16, '#c9952a'); } K.box(s0, t0, Y + 2.8, g * 2 + .1, .8, .3, pe); K.box(s0, t0 - .2, Y + 2.66, g * 2 + .5, .2, .16, '#c9952a'); shut(lit(F, B, s0, t0, Y), g * 2, 2.8); K.wall(s0, t0, g * 2, .3, Y - 1, Y + 3.6); K.box(s0, t0 + d, Y, w, 3.6, .3, pe); K.box(s0, t0 + d - .2, Y, w - .3, 3.6, .06, '#7a1f1a'); K.wall(s0, t0 + d, w, .3, Y - 1, Y + 3.6); K.wall(s0, t0 + 2.7, w - .6, .5, Y - 1, Y + 2); }
  for (const [s, k, h, sd] of [[5.5, 3.2, 5.2, 6], [0, 3.8, 7, 12], [-5.5, 3.2, 5.2, 17]]) { const T = gopuram(k, k, h, 3, sd), m = new THREE.Mesh(T.done(), W.mPlain), q = F.at(s, 7.4); m.position.set(q[0], Y + 3.85, q[1]); m.rotation.y = Math.atan2(p.fx, p.fz); m.castShadow = true; G.add(m); }
  for (const [s, t, h] of [[7.4, -4.6, .95], [-7.6, -4.4, 1.05]]) { const q = F.at(s, t); tree(W, B, r, q[0], y, q[1], h); }
  K.put(B); W.live.push((dt, q) => { G.visible = Math.hypot(q.x - p.x, q.z - p.z) < (W.lite ? 480 : 760); });
}
const TOR = new THREE.TorusGeometry(1, .28, 5, 10, 4.4);
