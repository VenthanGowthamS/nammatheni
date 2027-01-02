// The two temples of Veerapandi, where the map puts them: Gowmariamman about 200 m in from the river,
// and the old Kanneeswaramudaiyar temple on the bank.
import * as THREE from 'three';
import { Geo, board, rng, pick, lerp, SPH, CONE, CYL8 } from './kit.js';
import { gopuram } from './landmarks.js';
import { frame } from './places.js';
import { lit, shut, bars } from './doors.js';

export function planTemples(W, P, river) {
  const M = { x: -316, z: 182 }, y = M.y = W.base(M.x, 168) + .2; W.pads.push({ x: M.x, z: M.z, ux: 1, uz: 0, a: 25, b: 18, y }, { x: M.x, z: 148, ux: 1, uz: 0, a: 7.5, b: 17, y }); W.gowmari = M;
  const near = (x, z) => { let b = null, d = 1e9; for (const s of W.segs) if (s.w.name === 'Cumbum Road') { const q = Math.hypot(s.ax - x, s.az - z); if (q < d) { d = q; b = s; } } return [b.ax, b.az]; };
  P('veera', 'Veerapandi Gowmariamman Temple', 'வீரபாண்டி கௌமாரியம்மன் கோவில்', 'The big temple a short way in from the river. Its painted arch is the landmark of Veerapandi.', { x: M.x, z: 136, y, road: near(-331, 112) }, 40);
  const K = W.kanni = { x: -154, z: -24, y: river.y }; W.pads.push({ x: K.x, z: K.z, ux: 1, uz: 0, a: 16, b: 13, y: K.y });
  P('kanni', 'Kanneeswaramudaiyar Temple', 'கண்ணீஸ்வரமுடையார் கோவில்', 'The old stone temple on the river bank, beside the river steps.', { x: K.x, z: K.z, y: K.y, road: river.road }, 24);
}

// a painted arch on the roof edge, with a row of brass pots on coloured stands beside it
function crest(B, x, y, z, dir, r, n = 5) {
  const pot = (px, s, k) => { B.box(x + px, y, z, s * .6, s * .55, s * .5, k); B.box(x + px, y + s * .55, z, s * .72, s * .12, s * .58, '#f3e9d2'); B.add(SPH, '#f4c53a', x + px, y + s * .88, z, 0, 0, 0, s * .24, s * .24, s * .24); B.add(CONE, '#f4c53a', x + px, y + s * 1.26, z, 0, 0, 0, s * .09, s * .36, s * .09); };
  B.box(x, y, z - dir * .25, 2.6, 2.3, .5, '#2f8f8a'); B.add(new THREE.TorusGeometry(1.15, .2, 8, 22, Math.PI), '#f4b52a', x, y + 2.2, z + dir * .05); B.add(new THREE.TorusGeometry(.86, .13, 8, 22, Math.PI), '#c8102e', x, y + 2.2, z + dir * .1);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; B.add(SPH, i % 2 ? '#e06aa6' : '#f4b52a', x + Math.cos(a) * .55, y + 1.35 + Math.sin(a) * .55, z + dir * .04, 0, 0, 0, .2, .2, .06); } B.add(SPH, '#fff6e0', x, y + 1.35, z + dir * .06, 0, 0, 0, .28, .28, .07);
  for (let i = 1; i <= n; i++) for (const e of [1, -1]) pot(e * (1.3 + i * 1.05), 1.15 - i * .05, pick(r, ['#2f8fc9', '#f4b52a', '#3da35d', '#e06aa6', '#7a4fb0']));
}

export function raiseTemples(W, G) {
  const r = rng(77), solid = (x, z, w, d, y0, y1) => W.addWall(x, z, w, d, 1, 0, y0, y1), put = (B, x, y, z, a = 0) => { const m = new THREE.Mesh(B.done(), W.mPlain); m.position.set(x, y, z); m.rotation.y = a; m.castShadow = m.receiveShadow = true; G.add(m); return m; }, sign = (l, o, x, y, z, a) => { const b = board(l, o); b.position.set(x, y, z); b.rotation.y = a; G.add(b); };
  { // Gowmariamman: a long pillared entrance hall, then the temple hall. Gates and doors are shut
    const { x, z, y } = W.gowmari, B = new Geo, f = z - 14, a0 = 134, a1 = f; B.flat(x, z, 1, 0, 50, 36, y + .03, '#b8ab95'); B.flat(x, 148, 1, 0, 15, 34, y + .035, '#c4b8a2');
    for (let i = 0; i < 9; i++) for (const e of [1, -1]) { const pz = lerp(a0 + 1.2, a1 - 2.6, i / 8), px = x + e * 4.1; B.box(px, y, pz, .85, .8, .85, '#b98f5a'); B.box(px, y + .8, pz, .52, 3, .52, '#f1dfa8'); B.box(px, y + 1.9, pz, .62, .2, .62, '#c8102e'); B.box(px, y + 3.6, pz, .95, .5, .95, '#d9b36a'); solid(px, pz, .85, .85, y - 1, y + 4); }
    for (const e of [1, -1]) B.box(x + e * 4.1, y + 4.1, (a0 + a1) / 2 - .6, .6, .5, a1 - a0 - 1, '#e9d8a8'); B.box(x, y + 4.6, (a0 + a1) / 2 - .6, 10.6, .35, a1 - a0 + .6, '#ddd3bd'); B.box(x, y + 4.95, (a0 + a1) / 2 - .6, 10.9, .16, a1 - a0 + .9, '#2f8f8a');
    for (const e of [1, -1]) { const px = x + e * 4.9; B.box(px, y, a0, 1.7, 1, 1.5, '#8f8475'); for (let i = 0; i < 5; i++) B.box(px, y + 1 + i * .74, a0, 1.35 - (i % 2) * .22, .74, 1.2 - (i % 2) * .2, ['#e06aa6', '#f4b52a', '#2f8f8a', '#f3e9d2', '#3da35d'][i]); solid(px, a0, 1.7, 1.5, y - 1, y + 5); crest(B, px, y + 5.75, a0 - .1, -1, r, 0); }
    B.box(x, y + 4.7, a0, 12.4, 1.05, 1.5, '#2f8f8a'); B.box(x, y + 5.7, a0, 12.8, .18, 1.8, '#f4b52a'); for (let i = -7; i <= 7; i++) B.add(SPH, i % 2 ? '#e06aa6' : '#f4b52a', x + i * .82, y + 5.2, a0 - .78, 0, 0, 0, .2, .2, .08); crest(B, x, y + 5.88, a0 - .1, -1, r, 2);
    sign(['கௌமாரியம்மன் கோவில்', 'GOWMARIAMMAN TEMPLE · VEERAPANDI'], { w: 8.6, h: 1.5, bg: '#7a0f1c', fg: '#ffe27a', edge: '#ffe27a' }, x, y + 3.75, a0 - .85, Math.PI);
    // the hall
    const w = 34, d = 26, c = z + 1, wall = (px, pz, sx, sz, h = 4.9) => { B.box(x + px, y, c + pz, sx, h, sz, '#f3e4bf'); B.box(x + px, y, c + pz, sx + .12, .9, sz + .12, '#a8452f'); solid(x + px, c + pz, sx, sz, y - 1, y + h); };
    for (const e of [1, -1]) { wall(e * w / 2, 0, .5, d); wall(e * 10.2, -d / 2, 13.6, .5); for (let i = 0; i < 6; i++) { const px = e * (4.6 + i * 2.2); B.box(x + px, y + .9, c - d / 2 - .32, .4, 4, .3, '#d9b36a'); if (i < 5) { B.box(x + px + e * 1.1, y + 1.5, c - d / 2 - .28, 1.5, 2.2, .08, '#3a3f45'); for (let j = -2; j <= 2; j++) B.box(x + px + e * 1.1 + j * .3, y + 1.5, c - d / 2 - .34, .06, 2.2, .06, '#c9cdd0'); } } } wall(0, d / 2, w, .5);
    B.box(x, y + 4.9, c, w + 1.6, .45, d + 1.6, '#e6d9b8'); B.box(x, y + 5.35, c, w + 1.8, .3, d + 1.8, '#c8102e'); B.box(x, y + 5.3, c - d / 2 + 2, 11, 1.7, 4, '#f3e4bf'); B.box(x, y + 7, c - d / 2 + 2, 11.6, .3, 4.6, '#2f8f8a'); crest(B, x, y + 7.3, c - d / 2 + .6, -1, r, 3); for (const e of [1, -1]) crest(B, x + e * 12, y + 5.65, c - d / 2 - .1, -1, r, 1);
    { const H = frame(x, c, 1, 0); shut(lit(H, B, 0, -d / 2, y), 6.8, 4.9); solid(x, c - d / 2, 6.8, .6, y - 1, y + 5); }
    // iron gates at the front, and a low wall between the pillars on both sides
    { const H = frame(x, a0, 1, 0), l = a1 - a0 - 1, m = (a0 + a1) / 2; bars(lit(H, B, 0, 0, y + .05), 8.1, 2.5, '#2f6b4a'); solid(x, a0, 8.2, .5, y - 1, y + 5); for (const e of [1, -1]) { B.box(x + e * 4.1, y, m, .3, 1, l, '#e9d8a8'); B.box(x + e * 4.1, y + 1, m, .42, .12, l, '#c8102e'); solid(x + e * 4.1, m, .4, l, y - 1, y + 5); } }
    put(gopuram(6, 5, 7.5, 3, 41), x, y + 5.5, c + 8.4, Math.PI);
    put(B, 0, 0, 0);
  }
  { // Kanneeswaramudaiyar: brown stone walls with flat pillars, a small old tower on the east
    const { x, z, y } = W.kanni, B = new Geo, w = 24, d = 18, st = ['#b4865c', '#a97b52'], side = (px, pz, sx, sz) => { B.box(x + px, y, z + pz, sx + .5, .5, sz + .5, '#7d5c40'); B.box(x + px, y + .5, z + pz, sx + .25, .3, sz + .25, '#c79a6c'); B.box(x + px, y + .8, z + pz, sx, 2.6, sz, st[0]); B.box(x + px, y + 3.4, z + pz, sx + .4, .3, sz + .4, '#c79a6c'); B.box(x + px, y + 3.7, z + pz, sx + .1, .35, sz + .1, st[1]); const L = Math.max(sx, sz), n = Math.round(L / 2); for (let i = 0; i <= n; i++) { const t = (i / n - .5) * (L - .4); B.box(x + px + (sx > sz ? t : 0), y + .8, z + pz + (sx > sz ? 0 : t), sx > sz ? .34 : sx + .22, 2.6, sx > sz ? sz + .22 : .34, '#cfa577'); } solid(x + px, z + pz, sx, sz, y - 1, y + 4); };
    B.flat(x, z, 1, 0, 32, 26, y + .03, '#b3a081'); side(0, -d / 2, w, .7); side(0, d / 2, w, .7); side(-w / 2, 0, .7, d); for (const e of [1, -1]) side(w / 2, e * 5.6, .7, 6.8);
    const T = gopuram(6.4, 4.4, 11, 3, 9, 3.6), k = new THREE.Color('#b98a62'); for (let i = 0; i < T.c.length; i += 3) { const v = .35 + .75 * (T.c[i] * .4 + T.c[i + 1] * .45 + T.c[i + 2] * .15) / .4; T.c[i] = lerp(T.c[i], k.r * v, .82); T.c[i + 1] = lerp(T.c[i + 1], k.g * v, .82); T.c[i + 2] = lerp(T.c[i + 2], k.b * v, .82); } put(T, x + w / 2, y, z, Math.PI / 2); solid(x + w / 2, z, 4.4, 6.8, y - 1, y + 9); shut(lit(frame(x, z, 0, 1), B, 0, -w / 2 - 1.95, y + .05), 2.3, 2.7);
    { const H = frame(x, z, 0, 1), g = y + .03, st2 = '#9c7550', bx = (s, t, y0, w, h, d, k) => { const p = H.at(s, t); B.box(p[0], y0, p[1], w, h, d, k, 0, 1); }, wl = (s, t, w, d) => W.addWall(...H.at(s, t), w, d, 0, 1, y - 1, y + 5); for (const e of [1, -1]) { bx(e * 2.75, 5, y, 1.5, 4.2, 8, st2); wl(e * 2.75, 5, 1.5, 8); bx(e * 1.62, 1.2, y, .8, 4.2, .4, st2); wl(e * 1.62, 1.2, .8, .4); bx(e * 1.3, .95, y, .22, 2.9, .2, '#cfa577'); } bx(0, 7, y, 4, 4.2, 4, st2); wl(0, 7, 4, 4); bx(0, 1.2, y + 2.9, 2.6, 1.3, .4, st2); bx(0, .95, y + 2.8, 3, .24, .24, '#cfa577'); bx(0, 3, y + 3.6, 4, .6, 4, st2); bx(0, 4.97, y, 4, 3.6, .05, '#5a3a26'); shut(lit(H, B, 0, 1.2, g), 2.44, 2.9); } B.box(x - 5, y + 4.2, z, 8.6, .35, 7.6, '#c79a6c'); { const V = new Geo; for (let i = 0; i < 3; i++) { V.box(0, i * 1.05, 0, 4.2 - i * 1.05, .75, 4.2 - i * 1.05, st[i % 2]); V.box(0, i * 1.05 + .75, 0, 4.5 - i * 1.05, .3, 4.5 - i * 1.05, '#d8b083'); } V.add(SPH, '#c79a6c', 0, 3.6, 0, 0, 0, 0, .95, .8, .95); V.add(CONE, '#f4c53a', 0, 4.7, 0, 0, 0, 0, .16, .7, .16); put(V, x - 6, y + 4.55, z); }
    sign(['கண்ணீஸ்வரமுடையார் கோவில்', 'KANNEESWARAMUDAIYAR TEMPLE'], { w: 8.4, h: 1.5, bg: '#5a3a26', fg: '#ffe9b0', edge: '#ffe9b0' }, x - w / 2 - .7, y + 5.1, z, -Math.PI / 2); for (const e of [1, -1]) B.tube([x - w / 2 - .75, y, z + e * 3.6], [x - w / 2 - .75, y + 5.7, z + e * 3.6], .08, '#8d9296', 6);
    put(B, 0, 0, 0);
  }
}
