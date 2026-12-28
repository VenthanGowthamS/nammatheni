// The Nadar Saraswathi school grounds as the map shows them. Nadar Road runs inside: the boys school stands on
// its north side, the courts and the big ground on the south, and the hostel further in, near the end of the road.
import * as THREE from 'three';
import { Geo, rng, pick } from './kit.js';
import { frame, flushHeads } from './places.js';
import { kitOf, tree } from './grounds.js';
import { Body } from './body.js';

// where everything stands, measured along Nadar Road from Forest Road
export function planNadar(W) {
  const w = W.ways.find(w => w.name === 'Nadar Road'); if (!w) return null; let p = w.p.map(i => [W.nx[i], W.nz[i]]); if (p[0][0] < p.at(-1)[0]) p.reverse(); p = p.filter(q => q[0] < 819); // measured from the edge of the grounds, not the first few metres off Forest Road
  const [A, Z] = [p[0], p.at(-1)], l = Math.hypot(Z[0] - A[0], Z[1] - A[1]), u = [(Z[0] - A[0]) / l, (Z[1] - A[1]) / l], n = [-u[1], u[0]], at = (d, o) => [A[0] + u[0] * d + n[0] * o, A[1] + u[1] * d + n[1] * o];
  const north = n[1] < 0 ? 1 : -1, y = d => W.road(...at(d, 0))?.y ?? W.base(...at(d, 0)), plot = (d, a, b, side) => { const [x, z] = at(d, side * (w.hw + 5 + b)), k = side * north > 0 ? 1 : -1, e = side; return { x, z, ux: u[0] * e, uz: u[1] * e, a, b, y: y(d), road: at(d, 0), k }; };
  const N = { at, u, hw: w.hw, l, y, north, school: plot(54, 50, 30, north), yard: plot(50, 50, 38, -north), hostel: plot(158, 21, 17, -north) }; W.nadar = N;
  for (const [d, o, r] of [[-7, 0, 10], [2, 0, 9], [126, 22, 19], [158, 22, 17], [120, -20, 14], [122, -36, 12]]) W.clear.push([...at(d, o * north), r]);
  return N;
}

export function raiseNadar(W, G0) {
  const N = W.nadar, c = W.yard0, y = c.y + .02, B = new Geo, r = rng(57), G = new THREE.Group, F = frame(...c.f.at(0, -c.b), c.ux, c.uz), K = kitOf(W, G, F, B), out = Math.atan2(F.uz, -F.ux); G0.add(G);
  // red soil, the way through to the slope, dusty patches
  { const n = 34, m = 26, q = (i, j) => { const p = F.at((i / n - .5) * (c.a * 2 + 2), j / m * (c.b * 2 + 1) - .5); return [p[0], Math.max(y + .02, W.ground(...p) + .05), p[1]]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) B.quad(q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j), [0, 1, 0], '#9a5a3c'); for (let i = 0; i < 30; i++) { const q = F.at((r() - .5) * 92, 4 + r() * 68); B.flat(q[0], q[1], F.ux, F.uz, 3 + r() * 9, 2 + r() * 5, y + .026 + i * .0003, pick(r, ['#a3633f', '#8f5236', '#a0603f', '#94583a'])); } const w = F.at(12, 37); B.flat(w[0], w[1], F.ux, F.uz, 9, 74, y + .045, '#b08a62'); }
  // two basketball courts, blue and pink
  for (const [s0, t0, a, b] of [[-24, 25, 14, 7.5], [-24, 47, 14, 7.5]]) { const y = c.y + .13;
    K.box(s0, t0, y - .3, a * 2 + 2, .37, b * 2 + 2, '#a9a49a'); K.box(s0, t0, y + .04, a * 2, .05, b * 2, '#2f6fb0'); for (const e of [1, -1]) { K.box(s0 + e * (a - 2.9), t0, y + .06, 5.8, .045, 4.9, '#e07a9a'); K.box(s0 + e * a, t0, y + .07, .1, .045, b * 2, '#fff'); K.box(s0, t0 + e * b, y + .07, a * 2, .045, .1, '#fff'); K.box(s0 + e * (a - 5.8), t0, y + .07, .1, .045, 4.9, '#fff'); for (const q of [1, -1]) K.box(s0 + e * (a - 2.9), t0 + q * 2.45, y + .07, 5.8, .045, .1, '#fff');
      const post = F.at(s0 + e * (a + 1), t0); B.tube([post[0], y, post[1]], [post[0], y + 3.4, post[1]], .1, '#2b2f36', 8); K.box(s0 + e * (a + .35), t0, y + 3.05, 1.5, .1, .1, '#2b2f36'); K.box(s0 + e * (a - .45), t0, y + 2.75, .06, 1.1, 1.8, '#fff'); K.box(s0 + e * (a - .49), t0, y + 2.95, .03, .45, .6, '#c8102e'); const h = F.at(s0 + e * (a - .78), t0); B.add(new THREE.TorusGeometry(.24, .02, 5, 16), '#e0501e', h[0], y + 3.02, h[1], Math.PI / 2); K.wall(s0 + e * (a + 1), t0, .3, .3, y, y + 3); }
    K.box(s0, t0, y + .07, .1, .045, b * 2, '#fff'); const m = F.at(s0, t0); B.add(new THREE.TorusGeometry(1.8, .05, 4, 40), '#fff', m[0], y + .095, m[1], Math.PI / 2);
  }
  // the long step under the trees where everybody sits
  for (const [s, t, w] of [[-24, 14.2, 34], [-24, 36, 34], [30, 40, 14]]) { K.box(s, t, y - .2, w, .62, .7, '#b9b2a3'); K.box(s, t, y + .42, w + .1, .06, .8, '#cfc8ba'); K.wall(s, t, w, .7, y - .2, y + .4); }
  for (const [s, t] of [[-40, 12], [-31, 11.5], [-16, 11.5], [-7, 12], [-46, 36], [-4, 36], [-46, 60], [-34, 60], [-20, 62], [-6, 60], [26, 14], [38, 18], [44, 32], [27, 34], [38, 50], [28, 60], [44, 64]]) { const p = F.at(s, t); tree(W, B, r, p[0], y, p[1], .95 + r() * .4); }
  // low wall to Nadar Road with an open way in, and the long wall to Forest Road
  const wall = (s, t, w, d) => { const L = Math.max(w, d), n = Math.ceil(L / 4), x = w > d; for (let i = 0; i < n; i++) { const o = ((i + .5) / n - .5) * L, a = x ? s + o : s, b = x ? t : t + o, k = L / n + .02, yy = Math.max(y - .4, W.ground(...F.at(a, b))); K.box(a, b, yy - 1.2, x ? k : w, 2.5, x ? d : k, '#f4e8cc'); K.box(a, b, yy + 1.3, x ? k + .06 : w + .14, .12, x ? d + .14 : k + .06, '#17685f'); K.wall(a, b, x ? k : w, x ? d : k, yy - 1.2, yy + 1.4); } }; wall(-21, .4, 57, .25); wall(33.5, .4, 32, .25); for (const s of [7.6, 17.4]) { K.box(s, .4, y - 1.2, .7, 4, .7, '#17685f'); K.box(s, .4, y + 2.8, .9, .16, .9, '#f4e8cc'); K.wall(s, .4, .7, .7, y - 1, y + 3); }
  // the Forest Road side has the lower end (d = 0): which end of the frame is that?
  { const e = Math.hypot(F.at(49, 0)[0] - N.at(0, 0)[0], F.at(49, 0)[1] - N.at(0, 0)[1]) < Math.hypot(F.at(-49, 0)[0] - N.at(0, 0)[0], F.at(-49, 0)[1] - N.at(0, 0)[1]) ? 1 : -1; wall(e * 49.4, 38, .25, 75); }
  // boards that show the way
  K.sign(3.6, .1, y + 2.25, 1, ['விளையாட்டுத் திடல்', 'COURTS AND PLAY GROUND'], { w: 5.4, h: 1.15, bg: '#17685f' }); for (const e of [-2.2, 2.2]) K.box(3.6 + e, .16, y, .1, 2.8, .08, '#c9cdd0');
  { const p = N.at(108, -N.north * (N.hw + 1.6)), u = N.u, s = 1 / Math.hypot(...u); const H = frame(...p, c.ux * s, c.uz * s), Q = kitOf(W, G, H, B), yy = N.y(108); Q.sign(0, 0, yy + 2.3, 1, ['மாணவர் இல்லம் ' + (H.at(1, 0)[0] < p[0] ? '←' : '→'), 'BOYS HOSTEL'], { w: 3.6, h: 1.1, bg: '#1f6b45', fg: '#ffe14a', edge: '#ffe14a' }); for (const e of [-1.5, 1.5]) Q.box(e, .06, yy, .09, 2.8, .07, '#c9cdd0'); }
  // the arch over Nadar Road at Forest Road: the way into the whole campus
  { const p = N.at(1, 0), H = frame(...p, -N.u[1], N.u[0]), Q = kitOf(W, G, H, B), yy = N.y(1), w = N.hw + 2.6; for (const e of [1, -1]) { Q.box(e * w, 0, yy - 1, 1.15, 7.6, 1.15, '#f4e8cc'); Q.box(e * w, 0, yy - 1, 1.4, 1.9, 1.4, '#17685f'); for (const h of [2.6, 4.6]) Q.box(e * w, 0, yy + h, 1.3, .16, 1.3, '#17685f'); for (const f of [1, -1]) Q.box(e * w, f * .59, yy + 1.2, .5, 1.2, .04, '#d9b04a'); Q.wall(e * w, 0, 1.4, 1.4, yy - 1, yy + 6); } Q.box(0, 0, yy + 5.3, w * 2 + 2.4, 1.7, 1.24, '#f4e8cc'); Q.box(0, 0, yy + 7, w * 2 + 2.9, .2, 1.1, '#17685f'); Q.box(0, 0, yy + 7.2, w * 1.2, .7, .7, '#f4e8cc'); Q.box(0, 0, yy + 7.9, w * 1.25, .14, .9, '#17685f');
    for (const f of [0, 1]) Q.sign(0, f ? .68 : -.68, yy + 6.15, !f, ['நாடார் சரசுவதி கல்வி வளாகம்', 'NADAR SARASWATHI SCHOOL CAMPUS'], { w: w * 2 + 1.6, h: 1.4, bg: '#fbf3dc', fg: '#6a3418', edge: '#17685f' }); }
  // shade along the inside road, beyond the school
  for (const [d, o] of [[112, 9], [121, 14], [131, 9], [138, 22], [148, 9], [158, 16], [168, 9], [114, -10], [122, -20], [130, -10], [118, -33]]) { const p = N.at(d, o * N.north); tree(W, B, r, p[0], W.ground(...p), p[1], 1 + r() * .35); }
  K.put(B); flushHeads(G);
  // a game going on
  const kids = []; for (let i = 0; i < 8; i++) { const b = new Body({ shirt: i % 2 ? '#ffffff' : '#ffd23a', legs: '#27406b', s: .86 }); G.add(b.g); kids.push({ b, s: -24 + (r() - .5) * 18, t: 25 + (r() - .5) * 10, h: r() * 6, v: 0, w: 0, S: -24, T: 25 }); }
  W.live.push((dt, p) => { const far = Math.hypot(p.x - c.x, p.z - c.z); G.visible = far < (W.lite ? 380 : 560); const on = far < 150; for (const k of kids) k.b.g.visible = on; if (!on) return; for (const k of kids) { if ((k.w -= dt) < 0) { k.w = 1.5 + Math.random() * 3; k.S = -24 + (Math.random() - .5) * 24; k.T = 25 + (Math.random() - .5) * 12; } const a = F.at(k.s, k.t), b = F.at(k.S, k.T), dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz); k.v += (Math.min(3.6, d * 1.4) - k.v) * Math.min(1, dt * 3); if (d > .3) { const g = Math.atan2(dx, dz); k.h += Math.atan2(Math.sin(g - k.h), Math.cos(g - k.h)) * Math.min(1, dt * 6); const m = k.v * dt / d; k.s += (k.S - k.s) * Math.min(1, m); k.t += (k.T - k.t) * Math.min(1, m); } k.b.pose(k.v > .3 ? 'walk' : 'ready', k.v, dt); k.b.place(a[0], y + .1, a[1], k.h); } });
}
