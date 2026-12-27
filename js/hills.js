// Munnar and Suruli falls: tea country above the ghat, and the waterfall at the foot of the Cumbum hills.
import * as THREE from 'three';
import { Geo, board, rng, pick, SPH, CONE, CYL8 } from './kit.js';

export const HILLY = id => id === 'ghat' || id === 'munnar' || id === 'suruli';
// where the tea stops and the old shola forest is left standing
export const shola = (x, z) => Math.sin(x * .0047 + 1.3) * Math.cos(z * .0061 - .4) + .45 * Math.sin(x * .013 + z * .009) > .62;

// three clipped hedges with picking paths between them; one of these covers about 7 by 5 metres
export function teaPatch() {
  const G = new Geo, r = rng(12), top = ['#86b83c', '#79ad38', '#92c248'], side = ['#3f7a2a', '#386f27', '#47852e'];
  for (let j = -1; j <= 1; j++) for (let i = 0; i < 4; i++) { const x0 = -3.5 + i * 1.75, x1 = x0 + 1.72, z = j * 1.72, h = .74 + r() * .16, a = .62, b = .45, T = top[(i + j + 4) % 3], S = side[(i + j + 5) % 3]; G.quad([x0, h, z + b], [x1, h, z + b], [x1, h, z - b], [x0, h, z - b], [0, 1, 0], T); G.quad([x0, -.35, z + a], [x1, -.35, z + a], [x1, h, z + b], [x0, h, z + b], [0, .35, 1], S); G.quad([x1, -.35, z - a], [x0, -.35, z - a], [x0, h, z - b], [x1, h, z - b], [0, .35, -1], S); }
  return G;
}

// the same hedges seen close: rounded, uneven, with fresh leaf on top
export function teaNear() {
  const G = new Geo, r = rng(29), prof = [[-.7, -.7], [-.7, .3], [-.5, .66], [-.17, .82], [.17, .82], [.5, .66], [.7, .3], [.7, -.7]], N = 14, cols = [['#2f6424', '#3a742a'], ['#4a8630', '#578f34'], ['#76ab3a', '#8cc044'], ['#9acb4c', '#86bb40']].map(a => a.map(k => new THREE.Color(k)));
  for (let j = -1; j <= 1; j++) { const R = []; for (let i = 0; i <= N; i++) { const gap = i % 5 === 4 ? .8 : 1, w = (.94 + r() * .16) * gap; R.push(prof.map(([z, y]) => [-3.5 + i / N * 7 + (r() - .5) * .16, y < 0 ? y : y * w + (r() - .5) * .1, j * 1.72 + z * w + (r() - .5) * .08])); }
    for (let i = 0; i < N; i++) for (let k = 0; k + 1 < prof.length; k++) { const a = R[i][k], b = R[i + 1][k], c = R[i + 1][k + 1], d = R[i][k + 1], side = Math.abs(k - 3), z = (prof[k][0] + prof[k + 1][0]) / 2; G.quad(a, b, c, d, [(r() - .5) * .5, side > 2 ? .25 : 1.1, z * 1.6 + (r() - .5) * .4], cols[3 - side][r() < .5 ? 0 : 1]); } }
  const lf = ['#a9d65a', '#8cc044', '#b7de6a', '#6a9f36']; for (let i = 0; i < 90; i++) { const x = (r() - .5) * 6.9, j = (r() * 3 | 0) - 1, z = j * 1.72 + (r() - .5) * 1.0, y = .84 - Math.abs(z - j * 1.72) ** 2 * .75, a = r() * 6.28, s = .09 + r() * .07, c = Math.cos(a) * s, n = Math.sin(a) * s; G.quad([x - c, y - .02, z - n], [x + n * .6, y + .05, z - c * .6], [x + c, y + .13, z + n], [x - n * .6, y + .05, z + c * .6], [0, 1, .2], lf[i % 4]); }
  return G;
}

export function prepHills(W, { P, gate, beside }) {
  const on = (x, z) => { const i = W.nearestNode(x, z, 2); return { x: W.nx[i], z: W.nz[i], y: W.ny[i], road: [W.nx[i], W.nz[i]], fx: 1, fz: 0 }; };
  if (W.id === 'munnar') {
    P('mstand', 'Munnar Bazaar', 'மூணாறு கடைவீதி', 'The bazaar and bus stand, where the three rivers of Munnar meet. The name means three rivers.', beside(-647, -254, 10), 11);
    P('basilica', 'Mount Carmel Basilica', 'மவுண்ட் கார்மல் பேராலயம்', 'The twin towered church above the bazaar.', beside(-690, -431, 13), 16);
    P('teamuseum', 'Tea Museum', 'தேயிலை அருங்காட்சியகம்', 'The KDHP tea museum, in an old tea factory, shows how the leaf becomes your cup.', beside(-1699, -1139, 14), 21);
    P('csi', 'CSI Christ Church', 'சி.எஸ்.ஐ. கிறிஸ்து ஆலயம்', 'A small stone church among the tea, built by the planters.', beside(-482, 343, 12), 12);
    P('hydel', 'Hydel Park', 'ஹைடல் பூங்கா', 'A garden beside the road south of the town.', on(-55, 1592), 0);
    P('photo', 'Photo Point', 'புகைப்பட முனை', 'Stop here: tea gardens roll away on every side.', on(2532, -929), 0);
    gate('ghat', 'Bodimettu · Theni  போடிமெட்டு', 43, 'Kochi - Dhanushkodi Road', x => x); gate(null, 'Kochi  கொச்சி', 128, 'Kochi - Dhanushkodi Road', (x, z) => z - x); gate(null, 'Top Station  டாப் ஸ்டேஷன்', 32, 'Munnar - Top Station Highway', x => x);
  } else {
    const f = [915, 992], i = W.nearestNode(843, 989, 1), t = [W.nx[i], W.nz[i]], l = Math.hypot(t[0] - f[0], t[1] - f[1]), u = [(t[0] - f[0]) / l, (t[1] - f[1]) / l], y = W.ny[i], c = [f[0] + u[0] * 22, f[1] + u[1] * 22];
    { const g = W.D.grid; if (!g.mound) { g.mound = 1; for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) { const x = g.x + i * g.s - f[0], z = g.z + j * g.s - f[1], back = -(x * u[0] + z * u[1]), side = x * u[1] - z * u[0], s = (t, a, b) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }; g.h[j * g.nx + i] += 250 * s(back, 4, 30) * (1 - s(back, 90, 260)) * Math.exp(-((side / 95) ** 2)); } } } W.addSolid(f[0] - u[0] * 6, f[1] - u[1] * 6, 40, 11, u[1], -u[0], y + 30); // the hillside the water falls from
    W.pads.push({ x: c[0], z: c[1], ux: u[0], uz: u[1], a: 27, b: 21, y }); W.suruli = { f, u, y }; W.clear.push([...c, 34], [f[0] - u[0] * 14, f[1] - u[1] * 14, 22]);
    P('sfalls', 'Suruli Falls', 'சுருளி அருவி', 'The Suruli tumbles down from the Meghamalai hills in two leaps. Press E, walk in and stand under the water.', { x: c[0], z: c[1], y, fx: u[0], fz: u[1], road: t }, 0);
    P('velappar', 'Suruli Velappar Temple', 'சுருளி வேலப்பர் கோவில்', 'The Murugan temple on the way to the falls.', beside(800, 610, 11), 13);
    P('surulipatti', 'Surulipatti', 'சுருளிப்பட்டி', 'The village before the hills, in grape and coconut country.', on(646, 270), 0);
    gate('theni', 'Theni  தேனி', 56, 'Uthamapalayam - Surulipatti Road', (x, z) => -z);
  }
}

const church = (w, d, h, wall, trim, twin) => { const G = new Geo; G.box(0, 0, -d / 2, w, h, d, wall); for (const s of [1, -1]) { G.quad([s * (w / 2 + .5), h - .2, .3], [s * (w / 2 + .5), h - .2, -d - .3], [0, h + w * .42, -d - .3], [0, h + w * .42, .3], [s, 1.2, 0], '#a8452f'); for (let i = 0; i < 5; i++) { const z = -d * (.14 + i * .18); G.box(s * w / 2, 1.4, z, .12, h * .5, 1.1, '#35506a'); G.box(s * w / 2, 1.2, z, .3, .2, 1.4, trim); } } G.box(0, 0, .2, w * .96, h, .5, wall); for (let i = 0; i < 7; i++) G.box(0, h + i * w * .06, .2, w * (.94 - i * .134), w * .062, .5, wall); G.box(0, 0, .5, 2.2, 3.6, .15, '#5a2f1c'); G.add(CYL8, '#35506a', 0, h * .84, .5, Math.PI / 2, 0, 0, 1.05, .16, 1.05); G.box(0, h + w * .42, .2, .16, 1.9, .16, '#f4c53a'); G.box(0, h + w * .42 + 1.15, .2, .95, .16, .16, '#f4c53a');
  for (const s of twin ? [1, -1] : [1]) { const x = s * (w / 2 + (twin ? .9 : 1.2)), H = h * 1.7; G.box(x, 0, .3, 3, H, 3, wall); for (let i = 1; i < 4; i++) G.box(x, H * i / 4, .3, 3.24, .22, 3.24, trim); for (const q of [.32, .58, .82]) G.box(x, H * q, 1.82, 1, H * .1, .1, '#35506a'); G.add(new THREE.ConeGeometry(2.2, h * .8, 4), '#a8452f', x, H + h * .4, .3, 0, Math.PI / 4); G.box(x, H + h * .78, .3, .12, 1.3, .12, '#f4c53a'); G.box(x, H + h * .78 + .75, .3, .65, .12, .12, '#f4c53a'); } return G; };

// broken rock, in ledges
export const ROCKS = [3, 8, 21, 34].map(s => { const r = rng(s), g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, seen = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(), m = seen[k] ??= .72 + r() * .5; p.setXYZ(i, p.getX(i) * m, Math.max(-.62, Math.min(.62, p.getY(i) * m)), p.getZ(i) * m); } g.computeVertexNormals(); return g; });
export function cliff(roc) {
  const S = ['#5d574c', '#6d665a', '#4b483f', '#79715f', '#655c4e'], W = ['#3b3a36', '#45433d'];
  for (let i = 0; i < 230; i++) { const q = rng(i + 31), t = q(), low = i % 2, s = (q() - .5) * 2, wide = 23 - t * 5, x = s * wide, h = low ? t * 10.5 : 9.5 + t * 14; if (Math.abs(x) < (low ? 7.6 : 5.6)) continue; const wet = Math.abs(x) < (low ? 10 : 8), back = (low ? -2 - t * 2.4 : -9.5 - t * 5) + Math.abs(s) ** 2 * 3.4; roc.add(ROCKS[i % 4], wet ? W[i % 2] : S[i % 5], x, h - .9, back, (q() - .5) * .3, q() * 6.28, (q() - .5) * .3, 2.6 + q() * 2.6, 1.5 + q() * 1.5, 2 + q() * 1.8); if (!wet && q() < .42) roc.add(ROCKS[(i + 1) % 4], ['#456b2c', '#58803a', '#3a5c28'][i % 3], x, h + .9 + q() * .5, back + .3, 0, q() * 6.28, 0, 1.5 + q() * 1.6, .7 + q() * .6, 1.2 + q()); }
  for (let i = 0; i < 26; i++) { const q = rng(i + 700), low = i % 2; roc.add(ROCKS[i % 4], W[i % 2], (q() - .5) * (low ? 16 : 12), low ? q() * 9.4 : 11 + q() * 11.5, (low ? -2.4 : -11.9) - q() * .6, (q() - .5) * .3, q() * 6.28, 0, 1.6 + q() * 1.5, .9 + q(), 1.1); }
}

export function raiseHills(W, G, { put, sign, solid, face, at, F }) {
  const R = rng(5), folk = W.hillFolk = [];
  if (W.id === 'munnar') {
    let p = at('basilica'); put(church(10, 20, 8, '#f6f1e4', '#d9b36a', true), p.x, p.y - .1, p.z, face(p)); solid(p, 15, 22); sign(['மவுண்ட் கார்மல் பேராலயம்', 'MOUNT CARMEL BASILICA'], p, 3.1, { w: 8, h: 1.5, bg: '#7a1f2a', fg: '#fff', edge: '#f4c53a' }, 9);
    p = at('csi'); put(church(7.5, 14, 5.4, '#9a8f7e', '#cfc4ae', false), p.x, p.y - .1, p.z, face(p)); solid(p, 11, 15); sign(['சி.எஸ்.ஐ. ஆலயம்', 'CSI CHRIST CHURCH 1910'], p, 2.6, { w: 6, h: 1.2, bg: '#24452f', fg: '#fff', edge: '#fff' }, 8);
    p = at('teamuseum'); { const T = new Geo, L = 34, D = 14; T.box(0, 0, 0, L, 9.6, D, '#eef0e6'); for (let f = 0; f < 3; f++) for (let i = 0; i < 14; i++) for (const s of [1, -1]) { T.box(-L / 2 + 1.8 + i * 2.35, 1 + f * 3.1, s * D / 2, 1.5, 1.7, .12, '#4f7f94'); T.box(-L / 2 + 1.8 + i * 2.35, 1.8 + f * 3.1, s * (D / 2 + .05), 1.5, .08, .08, '#fff'); } for (const s of [1, -1]) T.quad([-L / 2 - .8, 9.4, s * (D / 2 + .9)], [L / 2 + .8, 9.4, s * (D / 2 + .9)], [L / 2 + .8, 12.6, 0], [-L / 2 - .8, 12.6, 0], [0, 1, s * .5], '#2f7d4f'); for (const e of [1, -1]) { T.quad([e * L / 2, 9.5, -D / 2], [e * L / 2, 9.5, D / 2], [e * L / 2, 12.5, 0], [e * L / 2, 12.5, 0], [e, 0, 0], '#e2e5d8'); } T.box(9, 9, -2, 1.2, 8.5, 1.2, '#a8553a'); T.box(0, 0, D / 2, 4, 3, .3, '#7a4a2a'); put(T, p.x, p.y - .1, p.z, face(p)); solid(p, L, D); sign(['தேயிலை அருங்காட்சியகம்', 'TEA MUSEUM · MUNNAR'], p, 5, { w: 11, h: 2.2, bg: '#0b4a2c', fg: '#ffe27a', edge: '#ffe27a' }, D / 2 + .6); }
    p = at('mstand'); sign(['மூணாறு', 'MUNNAR · 1,532 m'], p, 3.6, { w: 8, h: 2.2, bg: '#0a6b3d', fg: '#fff', edge: '#fff' }, 1);
    for (const [k, ta, en] of [['photo', 'புகைப்பட முனை', 'PHOTO POINT · TEA GARDENS'], ['hydel', 'ஹைடல் பூங்கா', 'HYDEL PARK']]) { const q = at(k), r = W.road(q.x, q.z), a = Math.atan2(r.s.dx, r.s.dz), n = [Math.cos(a), -Math.sin(a)], s = W.base(q.x + n[0] * 20, q.z + n[1] * 20) < W.base(q.x - n[0] * 20, q.z - n[1] * 20) ? 1 : -1, x = q.x + n[0] * s * 5.6, z = q.z + n[1] * s * 5.6, B = new Geo; for (let i = -5; i <= 5; i++) B.tube([0, -1, i * 2], [0, 1.1, i * 2], .06, '#f4f1e6', 5); for (const y of [.55, 1.08]) B.tube([0, y, -10], [0, y, 10], .045, '#c8102e', 5); put(B, x, q.y, z, a); const b = board([ta, en], { w: 6.4, h: 1.7, bg: '#0b4a2c', fg: '#ffe27a', edge: '#ffe27a' }); b.position.set(x + Math.sin(a) * 12, q.y + 2.7, z + Math.cos(a) * 12); b.rotation.y = a; G.add(b); for (let i = 0; i < 5; i++) folk.push({ x: x - n[0] * s * 1.2 + Math.sin(a) * (i * 2.4 - 5), z: z - n[1] * s * 1.2 + Math.cos(a) * (i * 2.4 - 5), a: a + s * Math.PI / 2 + (R() - .5) * 1.2, on: 1 }); }
    // women picking tea, a cane basket on the back
    let n = 0; for (let k = 0; k < 900 && n < 44; k++) { const s = W.segs[R() * W.segs.length | 0], o = (R() < .5 ? 1 : -1) * (6 + R() * 13), x = s.ax - s.dz / s.len * o, z = s.az + s.dx / s.len * o, r = W.road(x, z); if (!tea(W, x, z) || r && r.o < 3) continue; const g = R() * 6.28, m = 2 + (R() * 2 | 0); for (let i = 0; i < m; i++) folk.push({ x: x + Math.cos(g) * i * 2.2, z: z + Math.sin(g) * i * 2.2, a: g + Math.PI / 2 + (R() - .5) * .5, pick: 1 }); n += m; }
  } else {
    const { f, u, y } = W.suruli, a = Math.atan2(u[0], u[1]), roc = new Geo, S = ['#5d574c', '#6d665a', '#4b483f', '#79715f'];
    // the cliff in two steps, ledges piled either side of the water
    cliff(roc); roc.box(0, -2, -5.4, 34, 11.4, 5, '#45433d'); roc.box(0, 6, -14.5, 38, 17, 6, '#45433d'); for (let i = 0; i < 26; i++) { const q = rng(i + 400), g = q() * 6.28; roc.add(ROCKS[i % 4], S[i % 4], Math.cos(g) * (10.5 + q() * 2), -.05, 7 + Math.sin(g) * 6.4, 0, q() * 6.28, 0, .8 + q(), .6 + q() * .7, .8 + q() * .8); } put(roc, f[0], y, f[1], a);
    const fall = (w, h, x, yy, d, tilt) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), F); m.position.set(f[0] + u[0] * d + u[1] * x, y + yy, f[1] + u[1] * d - u[0] * x); m.rotation.order = 'YXZ'; m.rotation.set(tilt, a, 0); G.add(m); }; fall(11, 15, 1, 16.4, -10.2, -.1); fall(15, 10.6, 0, 4.7, .9, -.14); fall(5, 10, -8, 4.4, 1.1, -.14); fall(17, 8, 0, 10, -5, -1.35); fall(18, 11, 0, .34, 7, -Math.PI / 2);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#3f8f93', shininess: 120, specular: '#fff', transparent: true, opacity: .82 })); pool.scale.set(10.5, 1, 6.6); pool.position.set(f[0] + u[0] * 7, y + .16, f[1] + u[1] * 7); pool.rotation.y = a; G.add(pool);
    const Q = new Geo; Q.box(0, -.06, 25, 34, .14, 18, '#a59d8e'); for (const s of [1, -1]) for (let i = 0; i < 8; i++) { Q.tube([s * 15, 0, 14 + i * 3], [s * 15, 1.1, 14 + i * 3], .05, '#d9dde0', 5); if (i) Q.tube([s * 15, 1.05, 11 + i * 3], [s * 15, 1.05, 14 + i * 3], .04, '#d9dde0', 5); } for (const [x, k] of [[-12, '#2f8fc9'], [12, '#e06aa6']]) { Q.box(x, 0, 33, 5, 2.8, 3.4, '#f3e9d2'); Q.box(x, 2.8, 33, 5.6, .2, 4, k); Q.box(x, .1, 31.25, 1.2, 2.1, .1, '#5a3a26'); } put(Q, f[0], y, f[1], a);
    const b = board(['சுருளி அருவி', 'SURULI FALLS'], { w: 9, h: 2.6, bg: '#0a6b3d', fg: '#fff', edge: '#ffe27a' }); b.position.set(f[0] + u[0] * 36 + u[1] * 9, y + 4, f[1] + u[1] * 36 - u[0] * 9); b.rotation.y = a; G.add(b); const po = new Geo; for (const s of [1, -1]) po.tube([s * 4, 0, -.1], [s * 4, 5.2, -.1], .1, '#8d9296', 6); put(po, b.position.x, y, b.position.z, a);
    for (let i = 0; i < 17; i++) { const s = (R() - .5) * 15, d = i < 9 ? 2.2 + R() * 2 : 4 + R() * 7; folk.push({ x: f[0] + u[0] * d + u[1] * s, z: f[1] + u[1] * d - u[0] * s, a: a + (R() - .5) * 2.4, y: y - .12, wet: 1 }); } for (let i = 0; i < 14; i++) { const s = (R() - .5) * 24, d = 17 + R() * 15; folk.push({ x: f[0] + u[0] * d + u[1] * s, z: f[1] + u[1] * d - u[0] * s, a: a + Math.PI + (R() - .5) * 2, y, on: 1 }); }
    const p = at('velappar'), T = new Geo; T.box(0, 0, -1, 13, .6, 14, '#a59d8e'); T.box(0, .6, -3, 8, 4.4, 8, '#f0c98a'); T.box(0, .6, 1.05, 2.4, 3.2, .1, '#40291e'); for (const s of [1, -1]) for (const z of [2, 5]) T.box(s * 4, .6, z, .6, 3.8, .6, '#c8102e'); T.box(0, 4.4, 2.8, 9.6, .4, 6.6, '#f3e9d2'); T.box(0, 4.8, 2.8, 9.9, .22, 6.9, '#ffc21a'); T.tube([4.9, .6, 4.6], [4.9, 6.4, 4.6], .07, '#f4c53a', 6); T.add(CONE, '#f4c53a', 4.9, 7, 4.6, 0, 0, 0, .3, 1.3, .1); for (let i = 0; i < 6; i++) { T.add(new THREE.CylinderGeometry(1, 1, 1, 12), ['#2f9a94', '#e7cfa0', '#d98f6a'][i % 3], 0, 5.6 + i * .85, -3, 0, 0, 0, 3.4 - i * .5, .8, 3.4 - i * .5); } T.add(SPH, '#f4c53a', 0, 10.9, -3, 0, 0, 0, .5, .8, .5); put(T, p.x, p.y - .1, p.z, face(p)); solid(p, 10, 11); sign(['சுருளி வேலப்பர் கோவில்', 'SURULI VELAPPAR TEMPLE'], p, 5.7, { w: 8, h: 1.4, bg: '#c8102e', fg: '#ffe27a', edge: '#ffe27a' }, 6.3);
  }
}

// true where the hillside is under tea
export function tea(W, x, z) { if (shola(x, z) || Math.hypot(x + 640, z + 300) < 330) return false; const s = 6, gx = (W.base(x + s, z) - W.base(x - s, z)) / (2 * s), gz = (W.base(x, z + s) - W.base(x, z - s)) / (2 * s), g = Math.hypot(gx, gz); return g < .85 ? [gx, gz, g] : false; }
const X = new THREE.Vector3, Y = new THREE.Vector3, Z = new THREE.Vector3, M = new THREE.Matrix4;
// rows follow the contour, and lie on the slope
export function lay([gx, gz, g], R) { Y.set(-gx, 1, -gz).normalize(); const a = R() * 6.28; g > .03 ? X.set(-gz / g, 0, gx / g) : X.set(Math.cos(a), 0, Math.sin(a)); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); return new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
