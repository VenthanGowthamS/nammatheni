// One riding area: terrain, roads, water, buildings and trees, streamed around the rider.
import { goodsOf, goodsUV, goodsTexture } from './goods.js';
import * as THREE from 'three';
import { Geo, clamp, lerp, smooth, rng, pick, col, SPH, ICO, CYL8, board, slim, BLANK } from './kit.js';
import { vmat, parkedGeo, PARKED } from './vehicles.js';
import { grand } from './town.js';
import { faceMat } from './people.js';
import { growAll, sortOf, TREES } from './trees.js';
import { packHomes } from './homes.js';
import { HILLY, tea, shola, lay, teaPatch, teaNear, cardamom } from './hills.js';
import { nameShops, uvOf, signSheet } from './shops.js';
const ICO0 = new THREE.IcosahedronGeometry(1, 0);

export const WIDTH = { trunk: 10, primary: 9, secondary: 8, tertiary: 7, unclassified: 5.5, residential: 5, living_street: 4.5, pedestrian: 7, dam: 7, boat: 24 };
const id_bridges = ['theni', 'dam', 'ghat', 'veerapandi', 'munnar', 'suruli'];
const RANK = { trunk: 6, dam: 6, primary: 5, secondary: 4, tertiary: 3, unclassified: 2, residential: 1, living_street: 1, pedestrian: 1, boat: 3 };
export const CH = 320; const CELL = 10, HC = 40, FLAT = 7.5;
const PASTEL = ['#f6e3b4', '#f7c9ac', '#bfe0cc', '#f8dc80', '#bcd6f0', '#f4b9c4', '#fbf7ee', '#dbe8a4', '#f2ad78', '#a4d6d0', '#e0c4e6', '#ffffff'];

export class World {
  constructor(D, T, U) {
    this.D = D; this.T = T; this.U = U; this.group = new THREE.Group(); this.id = D.id;
    const n = D.nodes.length / 3; this.nx = new Float32Array(n); this.nz = new Float32Array(n); this.ny = new Float32Array(n);
    for (let i = 0; i < n; i++) { this.nx[i] = D.nodes[i * 3] / 10; this.nz[i] = D.nodes[i * 3 + 1] / 10; this.ny[i] = D.nodes[i * 3 + 2] / 10; }
    this.ways = D.ways.map(([c, name, one, p], id) => ({ id, c, name, one, p, hw: WIDTH[c] / 2, rank: RANK[c], yard: /Bus Stand$/.test(name), fence: c === 'dam' && name.endsWith('top') || D.id === 'ghat' && c === 'trunk' && name.startsWith('Bodimettu') }));
    // the roads at the south end of the Vaigai dam come down to meet the top of the wall
    if (D.id === 'dam' && D.crest) { const C = D.crest.slice(134), top = D.wl + 4, on = new Set(this.ways.filter(w => w.c === 'dam').flatMap(w => w.p)); for (let i = 0; i < n; i++) if (!on.has(i)) { let d = 1e9; for (const c of C) d = Math.min(d, Math.hypot(this.nx[i] - c[0], this.nz[i] - c[1])); if (d < 140) this.ny[i] = lerp(top, this.ny[i], smooth((d - 28) / 112)); if (d < 14) (this.dup ||= new Set).add(i); } }
    this.adj = Array.from({ length: n }, () => []); this.segs = []; this.hash = new Map(); this.solid = new Map(); this.rhash = new Map(); this.lhash = new Map(); this.boat = !!D.wall; // a lake area: boats only, lanes instead of roads
    for (const w of this.ways) for (let i = 0; i + 1 < w.p.length; i++) {
      const a = w.p[i], b = w.p[i + 1], s = { a, b, w, ax: this.nx[a], az: this.nz[a], ay: this.ny[a], dx: this.nx[b] - this.nx[a], dz: this.nz[b] - this.nz[a], dy: this.ny[b] - this.ny[a] };
      s.l2 = s.dx * s.dx + s.dz * s.dz || 1e-6; s.len = Math.sqrt(s.l2); this.segs.push(s);
      this.adj[a].push({ n: b, s, f: 1 }); this.adj[b].push({ n: a, s, f: w.one ? 0 : 1 });
      const m = (w.c === 'dam' ? 44 : w.c === 'boat' ? 60 : 26) + w.hw, hash = w.c === 'boat' ? this.lhash : this.hash;
      this.each(Math.min(s.ax, s.ax + s.dx) - m, Math.min(s.az, s.az + s.dz) - m, Math.max(s.ax, s.ax + s.dx) + m, Math.max(s.az, s.az + s.dz) + m, k => { let L = hash.get(k); if (!L) hash.set(k, L = []); L.push(s); });
    }
    this.clear = []; // circles where no ordinary house may stand
    this.pads = []; this.cuts = []; this.dh = new Map(); this.shops = []; // levelled plots, floors you can stand on, named shops
    this.crestInit(); this.riverInit();
    if (id_bridges.includes(D.id)) for (const s of this.segs) { const v = this.river(s.ax + s.dx / 2, s.az + s.dz / 2); s.br = !!v && v.o < 1 && s.w.c !== 'dam'; s.nb = s.br || [[s.ax, s.az], [s.ax + s.dx, s.az + s.dz]].some(q => { const u = this.river(...q); return u && u.o < 3; }); }
  }
  each(x0, z0, x1, z1, f) { for (let i = Math.floor(x0 / HC); i <= Math.floor(x1 / HC); i++) for (let j = Math.floor(z0 / HC); j <= Math.floor(z1 / HC); j++) f(i * 4096 + j); }
  key(x, z) { return Math.floor(x / HC) * 4096 + Math.floor(z / HC); }
  xy(la, lo) { return [(lo - this.D.lo0) * this.D.kx, -(la - this.D.la0) * this.D.kz]; }

  /* ---------- heights ---------- */
  base(x, z) {
    const g = this.D.grid, u = clamp((x - g.x) / g.s, 0, g.nx - 1.001), v = clamp((z - g.z) / g.s, 0, g.nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, h = g.h, k = j * g.nx + i;
    return ((h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + g.nx] * (1 - a) + h[k + g.nx + 1] * a) * b) / 10;
  }
  lane(x, z) { return this.road(x, z, 0, this.lhash); }
  afloat(x, z) { if (!this.boat && !this.D.crest) return false; if (!this.boat) return this.downstream(x, z) < -5 && this.inLake(x, z) && this.ground(x, z) < this.wl - .3; return this.wl - this.base(x, z) > .55 && this.downstream(x, z) < 0; }
  road(x, z, minRank = 0, hash = this.hash) {
    const L = hash.get(this.key(x, z)); if (!L) return null; let best = null, bd = 1e9, bt = 0, bo = 0;
    for (const s of L) { if (s.w.rank < minRank) continue; const px = x - s.ax, pz = z - s.az, t = clamp((px * s.dx + pz * s.dz) / s.l2, 0, 1), ex = px - s.dx * t, ez = pz - s.dz * t, d = Math.sqrt(ex * ex + ez * ez), o = d - s.w.hw; if (o < bd) { bd = o; best = s; bt = t; bo = d; } }
    return best && { s: best, w: best.w, d: bo, o: bd, t: bt, y: best.ay + best.dy * bt };
  }
  crestInit() {
    if (this.boat) this.wl = this.D.wl;
    const C = this.D.crest; if (!C) return; this.wl = this.D.wl; let bi = 0, bd = 1e9;
    const riv = this.D.rivers.filter(r => r.n === 'Vaigai').flatMap(r => r.p);
    C.forEach(([x, z], i) => { for (let k = 0; k + 1 < riv.length; k++) for (let t = 0; t <= 1; t += .1) { const d = Math.hypot(x - lerp(riv[k][0], riv[k + 1][0], t), z - lerp(riv[k][1], riv[k + 1][1], t)); if (d < bd) { bd = d; bi = i; } } });
    const a = C[Math.max(0, bi - 4)], b = C[Math.min(C.length - 1, bi + 4)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux; if (nx + nz < 0) { nx = -nx; nz = -nz; }
    this.spill = { x: C[bi][0], z: C[bi][1], ux, uz, nx, nz, y: this.wl + 4, low: this.wl - 17, half: 80, i: bi };
  }
  downstream(x, z) { if (this.boat) { const w = this.D.wall, n = w.length - 1; if (Math.abs(z - (w[0][1] + w[n][1]) / 2) > 520) return -1; let i = 0; while (i < n - 1 && w[i + 1][1] > z) i++; const t = clamp((z - w[i][1]) / (w[i + 1][1] - w[i][1]), 0, 1); return lerp(w[i][0], w[i + 1][0], t) - x > 0 ? 20 : -1; } const C = this.D.crest; let b = 0, bd = 1e9; for (let i = 0; i < C.length; i += 4) { const d = Math.hypot(x - C[i][0], z - C[i][1]); if (d < bd) { bd = d; b = i; } } const p = C[Math.max(0, b - 3)], q = C[Math.min(C.length - 1, b + 3)]; let nx = -(q[1] - p[1]), nz = q[0] - p[0]; if (nx + nz < 0) { nx = -nx; nz = -nz; } return ((x - C[b][0]) * nx + (z - C[b][1]) * nz) / Math.hypot(nx, nz); }
  riverInit() {
    this.rivers = [];
    for (const r of this.D.rivers) {
      if (this.D.crest && r.n !== 'Vaigai') continue;
      const P = []; for (let i = 0; i + 1 < r.p.length; i++) { const [ax, az] = r.p[i], [bx, bz] = r.p[i + 1], k = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 18)); for (let t = 0; t < k; t++) P.push([lerp(ax, bx, t / k), lerp(az, bz, t / k)]); } P.push(r.p.at(-1));
      let Q = P; if (this.D.crest) { Q = P.filter(p => this.downstream(p[0], p[1]) > 18); if (Q.length) Q.unshift([this.spill.x + this.spill.nx * 14, this.spill.z + this.spill.nz * 14]); }
      if (Q.length < 3) continue;
      const hw = r.n === 'Vaigai' ? 26 : r.n ? 13 : 5;
      let Y = Q.map(p => this.base(p[0], p[1]) - 1.6); if (this.D.crest) Y = Q.map((p, i) => Math.min(Y[i], lerp(this.spill.low + .8, Y[i], smooth(i / 25))));
      for (let k = 0; k < 14; k++) Y = Y.map((y, i) => i && i < Y.length - 1 ? (Y[i - 1] + y * 2 + Y[i + 1]) / 4 : y);
      if (this.id === 'ghat' && r.n) { const [wx, wz] = this.xy(10.0305, 77.3397); let b = 0, bd = 1e9; Q.forEach((p, i) => { const d = Math.hypot(p[0] - wx, p[1] - wz); if (d < bd) { bd = d; b = i; } }); Y = Y.map((y, i) => i <= b ? Math.max(y, Y[b] + 1) + (b - i < 12 ? 0 : 0) : y - 4.5 * (1 - smooth((i - b) / 30))); this.weir = { i: b, x: Q[b][0], z: Q[b][1], up: Y[b], low: Y[b + 1], dx: Q[b + 1][0] - Q[Math.max(0, b - 1)][0], dz: Q[b + 1][1] - Q[Math.max(0, b - 1)][1] }; const L = Math.hypot(this.weir.dx, this.weir.dz); this.weir.dx /= L; this.weir.dz /= L; const wr = this.weir; Q.splice(b + 1, 0, [wr.x + wr.dx * 1.5, wr.z + wr.dz * 1.5]); Y.splice(b + 1, 0, wr.low); this.pool = { x: wr.x + wr.dx * 13 - wr.dz * 5, z: wr.z + wr.dz * 13 + wr.dx * 5, r: 15, d: 7, y: wr.low }; }
      const R = { hw, P: Q, Y }; this.rivers.push(R);
      for (let i = 0; i + 1 < Q.length; i++) { const s = { ax: Q[i][0], az: Q[i][1], dx: Q[i + 1][0] - Q[i][0], dz: Q[i + 1][1] - Q[i][1], y: Y[i], dy: Y[i + 1] - Y[i], hw }; s.l2 = s.dx * s.dx + s.dz * s.dz || 1e-6; const m = hw + 22; this.each(Math.min(Q[i][0], Q[i + 1][0]) - m, Math.min(Q[i][1], Q[i + 1][1]) - m, Math.max(Q[i][0], Q[i + 1][0]) + m, Math.max(Q[i][1], Q[i + 1][1]) + m, k => { let L = this.rhash.get(k); if (!L) this.rhash.set(k, L = []); L.push(s); }); }
    }
  }
  river(x, z) { const L = this.rhash.get(this.key(x, z)); if (!L) return null; let bd = 1e9, y = 0; for (const s of L) { const px = x - s.ax, pz = z - s.az, t = clamp((px * s.dx + pz * s.dz) / s.l2, 0, 1), d = Math.hypot(px - s.dx * t, pz - s.dz * t) - s.hw; if (d < bd) { bd = d; y = s.y + s.dy * t; } } return { o: bd, y }; }
  ground(x, z, full) {
    let h = this.base(x, z); const rv = this.river(x, z);
    if (rv) { const k = smooth((rv.o + 3) / 22); h = lerp(rv.y - 1.6, Math.max(h, rv.y + .7), k); if (rv.o > 1) h = Math.max(h, rv.y + .3); }
    const O = this.pool; if (O) { const d = Math.hypot(x - O.x, z - O.z); if (d < O.r) h = Math.min(h, O.y - O.d * smooth((O.r - d) / 7)); }
    for (const q of this.pads) { const o = this.padOut(q, x, z); if (o < 22) h = lerp(q.y, h, smooth((o - 8) / 14)); }
    for (const q of this.cuts) { const o = this.padOut(q, x, z); if (o < 6) { const a = clamp(((x - q.x) * q.ux + (z - q.z) * q.uz + q.a) / (2 * q.a), 0, 1), y = lerp(q.y0, q.y1, a) - .5; h = Math.min(h, lerp(y, h, smooth(o / 6))); } }
    const S = this.spill; if (S) { const a = (x - S.x) * S.ux + (z - S.z) * S.uz, n = (x - S.x) * S.nx + (z - S.z) * S.nz; if (Math.abs(a) < S.half + 60 && n < -4 && n > -150) { const k = smooth((S.half + 60 - Math.abs(a)) / 45) * smooth((150 + n) / 60); h = lerp(h, this.wl - 5, k); if (n < -5 && n > -40 && Math.abs(a) < S.half + 12) return full ? { h, r: null, rv: null } : h; } if (Math.abs(a) < S.half + 40 && n > 4 && n < 130) { const k = smooth((S.half + 25 - Math.abs(a)) / 25) * smooth((130 - n) / 70); const low = lerp(h, S.low - 1, k); if (k > .05 && n < 34) return full ? { h: low, r: null, rv } : low; h = low; } }
    const r = this.road(x, z); if (r && !(r.w.yard && this.pads.some(q => this.padOut(q, x, z) < 6))) { const dam = r.w.c === 'dam', k = rv && rv.o < 0 ? Math.max(smooth(-rv.o / 4), smooth((r.o - FLAT) / 14)) : smooth((r.o - FLAT) / (dam ? 30 : 14)); h = lerp(r.y - .22, h, k); }
    if (this.bore) h = this.bore(x, z, h);
    return full ? { h, r, rv } : h;
  }
  padOut(q, x, z) { const dx = x - q.x, dz = z - q.z; return Math.max(Math.abs(dx * q.ux + dz * q.uz) - q.a, Math.abs(-dx * q.uz + dz * q.ux) - q.b); }
  // a floor, or a slope from y0 to y1 along (ux,uz)
  addDeck(x, z, w, d, ux, uz, y0, y1 = y0) { const o = { x, z, a: w / 2, b: d / 2, ux, uz, y0, y1 }, r = Math.hypot(w, d) / 2 + 1; this.each(x - r, z - r, x + r, z + r, k => { let L = this.dh.get(k); if (!L) this.dh.set(k, L = []); L.push(o); }); return o; }
  // the highest thing to stand on that is not above y
  // the ground as it is drawn: flat pieces between points, a little above or below the true height
  turf(x, z) {
    const s = CELL, i = Math.floor(x / s), j = Math.floor(z / s), k = i + ',' + j; let q = this.turfs?.get(k); if (!q) { if (!this.turfs || this.turfs.size > 400) this.turfs = new Map; const g = (a, b) => this.ground((i + a) * s, (j + b) * s); this.turfs.set(k, q = [g(0, 0), g(1, 0), g(0, 1), g(1, 1)]); }
    const u = x / s - i, v = z / s - j; return u + v < 1 ? q[0] + (q[1] - q[0]) * u + (q[2] - q[0]) * v : q[3] + (q[2] - q[3]) * (1 - u) + (q[1] - q[3]) * (1 - v);
  }
  // every low floor, step and slab that is drawn near here can be walked on
  treads(x, z, R = 45) {
    const done = this.trod ||= new Set, p = new THREE.Vector3, v = new THREE.Vector3; this.group.traverse(o => {
      const L = o.geometry?.userData.tops; if (!L || o.isInstancedMesh) return; const F = o.userData.trod ||= new Uint8Array(L.length / 7); let m = null;
      for (let i = 0, n = 0; i < L.length; i += 7, n++) { if (F[n]) continue; if (!m) { o.updateWorldMatrix(true, false); m = o.matrixWorld; } p.set(L[i], L[i + 1], L[i + 2]).applyMatrix4(m); if (Math.abs(p.x - x) > R + L[i + 3] / 2 || Math.abs(p.z - z) > R + L[i + 3] / 2) continue; F[n] = 1;
        v.set(L[i + 5], 0, L[i + 6]).transformDirection(m); const s = m.getMaxScaleOnAxis(), w = L[i + 3] * s, d = L[i + 4] * s, key = [p.x, p.y, p.z, w].map(e => e.toFixed(1)).join(); if (Math.abs(v.y) > .01 || done.has(key)) continue; let lo = 9, hi = -9; const cap = w * d > 12 ? 1 : .5; for (const [a, b] of [[0, 0], [.48, .48], [.48, -.48], [-.48, .48], [-.48, -.48]]) { const X = p.x + v.x * w * a - v.z * d * b, Z = p.z + v.z * w * a + v.x * d * b, q = p.y - Math.max(this.drive(X, Z).y, this.turf(X, Z)); lo = Math.min(lo, q); hi = Math.max(hi, q); if (lo > cap) break; }
        if (lo > cap || hi < .02) continue; done.add(key); this.addDeck(p.x, p.z, w, d, v.x, v.z, p.y); } });
  }
  floor(x, z, y) { let h = !this.boat ? Math.max(this.drive(x, z).y, this.turf(x, z)) : this.ground(x, z); for (const s of this.hash.get(this.key(x, z)) || []) { if (s.w.c === 'boat') continue; const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l2, 0, 1), q = s.ay + s.dy * t + .06; if (q > h && q <= y && Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t) < s.w.hw) h = q; } for (const o of this.dh.get(this.key(x, z)) || []) { const dx = x - o.x, dz = z - o.z, a = dx * o.ux + dz * o.uz; if (Math.abs(a) > o.a || Math.abs(-dx * o.uz + dz * o.ux) > o.b) continue; const q = lerp(o.y0, o.y1, (a + o.a) / (2 * o.a)); if (q <= y && q > h) h = q; } return h; }
  inLake(x, z) { const P = this.D.water?.[0]; if (!P) return false; let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }
  // height of the water surface here, or null on dry land
  wet(x, z) { const g = this.ground(x, z); if (this.wl != null && g < this.wl && this.downstream(x, z) < (this.boat ? 0 : -3) && (this.boat || this.inLake(x, z))) return this.wl; const v = this.river(x, z); if (v && v.o < 2 && v.y > g) return v.y; return null; }
  // height the wheels feel
  drive(x, z) { if (this.boat) return { y: this.wl, r: null }; const r = this.road(x, z); if (r && r.o < 1.6) return { y: r.y + .06, r }; const h = this.ground(x, z); return { y: r && r.o < 4 ? lerp(r.y, h, (r.o - 1.6) / 2.4) : h, r }; }

  /* ---------- static whole-area meshes ---------- */
  build() {
    const t = this.T, U = this.U;
    this.mGround = new THREE.MeshLambertMaterial({ vertexColors: true, map: t.ground });
    this.mFar = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.hole = { value: new THREE.Vector4(1, 1, -1, -1) };
    this.mCoarse = new THREE.MeshLambertMaterial({ vertexColors: true, map: t.ground });
    const cut = (m, box) => { m.onBeforeCompile = s => { s.uniforms.hole = box; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform vec4 hole;').replace('#include <clipping_planes_fragment>', 'if(vW.x>hole.x&&vW.z>hole.y&&vW.x<hole.z&&vW.z<hole.w)discard;'); }; };
    cut(this.mCoarse, this.hole); if (this.id === 'munnar' || this.estateAt) { const rows = (m, old) => { m.onBeforeCompile = s => { old?.(s); if (!old) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;'); } s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    {float k=smoothstep(.05,.13,vColor.g-vColor.r*1.15)*smoothstep(.16,.28,vColor.g);for(int i=0;i<2;i++){float q=vW.y/(i<1?.6:4.2),w=fwidth(q);diffuseColor.rgb*=1.-k*(i<1?.5:.34)*clamp(1.25-w*1.6,0.,1.)*(1.-smoothstep(.1,.24,abs(fract(q)-.5)));}}`); }; m.customProgramCacheKey = () => old ? 'teaC' : 'teaG'; }; rows(this.mGround); rows(this.mCoarse, this.mCoarse.onBeforeCompile); } const g = this.D.grid; cut(this.mFar, { value: new THREE.Vector4(g.x + 40, g.z + 40, g.x + g.s * (g.nx - 1) - 40, g.z + g.s * (g.nz - 1) - 40) });
    const cutFar = this.mFar.onBeforeCompile; this.mFar.onBeforeCompile = s => { cutFar(s); s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', 'float ff=min(.8,1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.3));gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,vec3(.42,.52,.66)*dot(fogColor,vec3(.33)),.55),ff);'); };
    this.mRoadA = new THREE.MeshLambertMaterial({ map: t.roadA, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.mRoadB = new THREE.MeshLambertMaterial({ map: t.roadB, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    this.mBuild = new THREE.MeshLambertMaterial({ vertexColors: true, map: t.facade, emissiveMap: t.glow, emissive: 0xffffff, emissiveIntensity: 0 });
    this.mBuild.onBeforeCompile = s => { // years of rain and dust on upright faces, gone far away
      s.uniforms.grime = { value: t.grime }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGr;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 q=(modelMatrix*vec4(position,1.)).xyz,n=normalize(mat3(modelMatrix)*normal);vGr=vec3(dot(q.xz,vec2(-n.z,n.x))/6.,q.y/7.,1.-abs(n.y));}');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGr;uniform sampler2D grime;').replace('#include <color_fragment>', '#include <color_fragment>\n{float k=vGr.z;\n#ifdef USE_FOG\nk*=smoothstep(160.,40.,vFogDepth);\n#endif\nif(k>.02)diffuseColor.rgb*=mix(vec3(1.),texture2D(grime,vGr.xy).rgb,k*.9);}');
    };
    this.mSign = new THREE.MeshLambertMaterial({ map: t.signs, emissive: 0xffffff, emissiveMap: t.signs, emissiveIntensity: .1 });
    this.mPlain = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.roads(); this.coarse(); this.farHills(); this.water(); this.flora();
  }
  add(geo, mat, sh = [0, 1]) { const m = new THREE.Mesh(geo.done ? geo.done() : geo, mat); m.castShadow = !!sh[0]; m.receiveShadow = !!sh[1]; this.group.add(m); return m; }
  ribbon(G, P, hw, lift, vs, k = '#fff') {
    const n = P.length, N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z) || 1; return [z / l, -x / l]; }); const s = G.p.length / 3, c = col(k); let v = 0;
    P.forEach((p, i) => { if (i) v += Math.hypot(p[0] - P[i - 1][0], p[2] - P[i - 1][2]); for (const e of [1, -1]) { G.p.push(p[0] + N[i][0] * hw * e, p[1] + lift, p[2] + N[i][1] * hw * e); G.n.push(0, 1, 0); G.c.push(c.r, c.g, c.b); G.u.push(e < 0 ? 1 : 0, v / vs); } if (i) { const q = s + i * 2; G.i.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); } });
  }
  roads() {
    const A = new Geo, B = new Geo;
    for (const w of this.ways) { if (w.c === 'boat') continue; const P = w.p.filter(i => w.c === 'dam' || !this.dup?.has(i)).map(i => [this.nx[i], this.ny[i], this.nz[i]]); if (P.length < 2) continue; w.rank >= 4 && !w.name.endsWith('approach') ? this.ribbon(A, P, w.hw, .03 + w.rank * .006, 16) : this.ribbon(B, P, w.hw, .015 + w.rank * .006, 12); }
    { const J = new Geo, big = new Map; for (const w of this.ways) if (w.rank >= 4 && w.c !== 'boat' && !w.name.endsWith('approach')) w.p.forEach((n, i) => { const q = big.get(n) || { n: 0, r: 0 }; q.n += i && i < w.p.length - 1 ? 2 : 1; q.r = Math.max(q.r, w.hw); big.set(n, q); }); const k = col('#fff'); for (const [n, q] of big) { if (this.adj[n].length < 3 || q.r < 2) continue; const x = this.nx[n], z = this.nz[n], y = this.ny[n] + .075, R = q.r * 1.02; for (let i = 0; i < 16; i += 2) { const a = [0, 1, 2].map(j => (i + j) * Math.PI / 8), p = a.map(t => { const px = x + Math.sin(t) * R, pz = z + Math.cos(t) * R, o = this.road(px, pz); return [px, (o && o.o < .2 ? Math.max(o.y, y - .2) : y - .045) + (o && o.o < .2 ? .075 : 0), pz]; }); J.quad([x, y, z], p[0], p[1], p[2], [0, 1, 0], k); } }
      const inside = (x, z, w, y, ux, uz, mid) => { for (const s of this.hash.get(this.key(x, z)) || []) { if (s.w === w || s.w.rank < 4 || s.w.c === 'boat') continue; const c = Math.abs(s.dx * uz - s.dz * ux) / s.len; if (c < (mid ? .35 : .12)) continue; const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l2, 0, 1), d = Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t), h = s.ay + s.dy * t; if (d < s.w.hw + (!mid && c > .5 ? .8 : -.1) && Math.abs(h - y) < 1.2) return h; } return null; };
      for (const w of this.ways) { if (w.rank < 4 || w.c === 'boat' || w.name.endsWith('approach')) continue; for (let i = 0; i + 1 < w.p.length; i++) { const a = w.p[i], b = w.p[i + 1], dx = this.nx[b] - this.nx[a], dz = this.nz[b] - this.nz[a], L = Math.hypot(dx, dz); if (L < .5) continue; const ux = dx / L, uz = dz / L, n = Math.ceil(L / 1.2), st = L / n; for (const [l0, l1, lm] of [[-w.hw - .1, -w.hw + .85, -w.hw + .4], [-.22, .22, 0], [w.hw - .85, w.hw + .1, w.hw - .4]]) for (let j = 0; j < n; j++) { const t = (j + .5) / n, y = lerp(this.ny[a], this.ny[b], t), x = this.nx[a] + dx * t + uz * lm, z = this.nz[a] + dz * t - ux * lm, h = inside(x, z, w, y, ux, uz, !lm); if (h == null) continue; const Q = (s, l) => { const px = this.nx[a] + ux * s + uz * l, pz = this.nz[a] + uz * s - ux * l; return [px, lerp(this.ny[a], this.ny[b], s / L) + .078, pz]; }, s0 = j * st - .05, s1 = (j + 1) * st + .05; J.quad(Q(s0, l0), Q(s1, l0), Q(s1, l1), Q(s0, l1), [0, 1, 0], k); } } }
      for (let i = 0; i < J.p.length / 3; i++) { J.u[i * 2] = J.p[i * 3] / 8; J.u[i * 2 + 1] = J.p[i * 3 + 2] / 8; } if (!J.empty) this.add(J, new THREE.MeshLambertMaterial({ map: this.T.tar, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); } if (!A.empty) this.add(A, this.mRoadA); if (!B.empty) this.add(B, this.mRoadB);
    // bridges: deck, side walls and piers wherever a road crosses the river
    const K = new Geo; let c = 0; for (const s of this.segs) if (s.br) { const x = s.ax + s.dx / 2, z = s.az + s.dz / 2, y = s.ay + s.dy / 2, ux = s.dx / s.len, uz = s.dz / s.len, w = s.w.hw * 2 + .9, v = this.river(x, z); K.box(x, y - .75, z, s.len + .3, .72, w, '#a8a296', ux, uz); for (const e of [1, -1]) { const o = s.w.hw + .3, px = x - uz * o * e, pz = z + ux * o * e, q = this.road(px, pz); if (q && q.s !== s && q.o < .1 && q.w !== s.w) continue; K.box(px, y - .05, pz, s.len + .25, .95, .3, '#e8e3d6', ux, uz); K.box(px, y + .9, pz, s.len + .3, .12, .42, s.w.rank > 3 ? '#c8102e' : '#b9b3a6', ux, uz); } if (c++ % 2 === 0 && v.y < y - 1) K.box(x, v.y - 3, z, 1.1, y - v.y + 2.4, w * .8, '#979185', ux, uz); }
    if (!K.empty) this.add(K, this.mPlain, [1, 1]);
    for (const r of this.D.rails || []) {
      const P = []; for (let i = 0; i + 1 < r.length; i++) { const k = Math.max(1, Math.ceil(Math.hypot(r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]) / 10)); for (let t = 0; t < k; t++) P.push([lerp(r[i][0], r[i + 1][0], t / k), 0, lerp(r[i][1], r[i + 1][1], t / k)]); } P.push([r.at(-1)[0], 0, r.at(-1)[1]]);
      (this.rail ||= []).push(P);
    }
    if (this.rail) {
      // join the pieces west to east into one line, laid on a smoothed bed
      let P = this.rail.map(p => p[0][0] < p.at(-1)[0] ? p : p.reverse()).sort((a, b) => a[0][0] - b[0][0]).flat(); P = P.filter((p, i) => !i || p[0] > P[i - 1][0] + .5);
      P.forEach(p => { const r = this.road(p[0], p[2]); p[1] = r && r.o < 6 ? r.y - .02 : this.ground(p[0], p[2]) + .35; }); for (let k = 0; k < 3; k++) P.forEach((p, i) => { if (i && i < P.length - 1 && !(this.road(p[0], p[2])?.o < 8)) p[1] = (P[i - 1][1] + p[1] * 2 + P[i + 1][1]) / 4; });
      const G = new Geo; this.ribbon(G, P, 2.6, .05, 5); this.add(G, new THREE.MeshLambertMaterial({ map: this.T.rail, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -1 })); this.rail = P;
    }
  }
  tint(x, z, h, slope, r, rv, out) {
    const n = Math.sin(x * .011 + 3) * Math.cos(z * .013) + .5 * Math.sin(x * .037 + z * .029); let c;
    if (this.id === 'munnar') { const t = shola(x, z) ? 0 : 1; c = out.copy(col('#2f5a2a')).lerp(col(n > .3 ? '#74a53c' : '#689a38'), t); if (slope > .85) c.lerp(col('#4a6a34'), clamp((slope - .85) * 2, 0, .9)); }
    else if (this.id === 'suruli') { let e = clamp((h - 28) / 110, 0, 1); if (this.suruli) e = Math.max(e, .8 * (1 - smooth((Math.hypot(x - this.suruli.f[0], z - this.suruli.f[1]) - 60) / 190))); c = out.copy(col('#8f9a4a')).lerp(col('#3a6a2c'), smooth(e * 1.7 + n * .25)); if (slope > .8) c.lerp(col('#75685a'), clamp((slope - .8) * 1.5, 0, .8)); }
    else if (this.estateAt?.(x, z) === 'tea') { c = out.copy(col(n > .3 ? '#74a53c' : '#689a38')); if (slope > .85) c.lerp(col('#4a6a34'), clamp((slope - .85) * 2, 0, .9)); if (r) c.lerp(col('#8a7a50'), smooth((5 - r.o) / 4) * .75); return c; }
    else if (this.id === 'ghat') { const e = clamp((h - 60) / 500, 0, 1); c = out.copy(col('#8d8350')).lerp(col('#3f6b2c'), smooth(e * 1.6 + n * .25)); if (slope > .75) c.lerp(col('#7c6a58'), clamp((slope - .75) * 1.6, 0, .85) * (.62 + .38 * Math.sin(x * .09 + z * .05) * Math.sin(z * .08 - x * .04))); }
    else if (this.boat) { c = out.copy(col('#86a045')).lerp(col('#3d6a2c'), smooth((h - this.wl - 5) / 45 + n * .3)); if (slope > .8) c.lerp(col('#6f6250'), clamp((slope - .8) * 1.3, 0, .7)); { const w = smooth((h - this.wl - 8) / 22), k = Math.sin(x * .083 + Math.sin(z * .05) * 2) * Math.sin(z * .091 + Math.cos(x * .043) * 2) + .6 * Math.sin(x * .29 + z * .17) * Math.cos(z * .31 - x * .13); c.lerp(col('#23491f'), w * clamp(.42 + k * .45, 0, .85)); } if (h < this.wl + 2.6 && this.downstream(x, z) < 0) c.lerp(col('#a3683f'), .85 * smooth((this.wl + 2.9 - h) / 1.6)); return c; }
    else { c = out.copy(col('#b9925c')).lerp(col(n > .55 ? '#6da038' : '#9d9c4a'), clamp(.5 + n * .55, 0, 1)); }
    if (rv && rv.o < 8) c.lerp(col(this.id === 'veerapandi' ? '#a89a5c' : '#d8c394'), smooth((10 - rv.o) / 10) * (this.id === 'veerapandi' ? .7 : .9));
    if (HILLY(this.id) || this.id === 'dam') { const k = Math.sin(x * .21 + z * .13) * Math.cos(z * .19 - x * .07); c.multiplyScalar(1 + .09 * k); }
    if (r?.w.c === 'dam' && r.o < 34) { c.lerp(col(this.downstream(x, z) > 0 ? '#7c9a42' : '#9a6b4e'), smooth((34 - r.o) / 8) * .92); return c; }
    if (this.wl != null && h < this.wl + 3 && !(r && r.o < 12) && this.downstream(x, z) < 0) c.lerp(col('#a88b5c'), .8);
    if (r) c.lerp(col(this.id === 'ghat' && r.w.fence ? '#8f7c5e' : this.id === 'munnar' ? '#8f7d50' : '#c49f74'), smooth(((this.id === 'munnar' ? 5 : 16) - r.o) / (this.id === 'munnar' ? 4 : 14)) * (this.id === 'munnar' ? .75 : .85));
    return c;
  }
  sheet(x0, z0, nx, nz, s, dy = 0) {
    const H = new Float32Array((nx + 3) * (nz + 3)), W = nx + 3, info = []; for (let j = -1; j <= nz + 1; j++) for (let i = -1; i <= nx + 1; i++) { const q = this.ground(x0 + i * s, z0 + j * s, 1); H[(j + 1) * W + i + 1] = q.h; info.push(q); }
    const P = new Float32Array((nx + 1) * (nz + 1) * 3), N = new Float32Array(P.length), C = new Float32Array(P.length), U = new Float32Array((nx + 1) * (nz + 1) * 2), I = new Uint32Array(nx * nz * 6), c = new THREE.Color; let p = 0, q = 0;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const k = (j + 1) * W + i + 1, hx = (H[k - 1] - H[k + 1]) / (2 * s), hz = (H[k - W] - H[k + W]) / (2 * s), l = Math.hypot(hx, 1, hz), x = x0 + i * s, z = z0 + j * s, o = p * 3;
      P[o] = x; P[o + 1] = H[k] + dy; P[o + 2] = z; N[o] = hx / l; N[o + 1] = 1 / l; N[o + 2] = hz / l; this.tint(x, z, H[k], Math.hypot(hx, hz), info[k].r, info[k].rv, c); C[o] = c.r; C[o + 1] = c.g; C[o + 2] = c.b; U[p * 2] = x / 14; U[p * 2 + 1] = z / 14;
      if (i < nx && j < nz) { const a = p, b = p + 1, d = p + nx + 1; I[q++] = a; I[q++] = d; I[q++] = b; I[q++] = b; I[q++] = d; I[q++] = d + 1; } p++;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
  }
  coarse() { const g = this.D.grid; this.add(this.sheet(g.x, g.z, g.nx - 1, g.nz - 1, g.s, -.5), this.mCoarse, [0, 0]); }
  farHills() {
    const F = this.D.far, n = F.n, P = [], C = [], I = [], half = (n - 1) / 2, c = new THREE.Color; let last = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const h = F.h[j * n + i] ?? last; last = h; P.push((i - half) * F.s, h - 14, (j - half) * F.s); c.copy(col(this.id === 'munnar' ? '#5f8a40' : '#93905a')).lerp(col(this.id === 'munnar' ? '#416338' : '#4c6e3c'), smooth(h / 700)); C.push(c.r, c.g, c.b); if (i < n - 1 && j < n - 1) { const a = j * n + i; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); this.add(g, this.mFar, [0, 0]);
  }
  water() {
    const m = this.mWater = new THREE.ShaderMaterial({ uniforms: this.U, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: `varying vec3 w;uniform float t,fogD;uniform vec3 sun,sunC,sky,hor,deep;
      float h(vec2 p){uvec2 q=uvec2(ivec2(floor(p+.5)))*uvec2(1597334677u,3812015801u);uint a=(q.x^q.y)*1597334677u;return float(a>>8u)/16777216.;}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      const mat2 Q=mat2(.8,.6,-.6,.8);float H(vec2 p){float s=0.,a=.62;p=p*.23+vec2(t*.11,t*.07);for(int i=0;i<5;i++){s+=a*n(p+vec2(t*.16*float(i),-t*.1));p=Q*p*1.93+7.3;a*=.56;}return s;}
      void main(){float d=distance(w,cameraPosition),fw=clamp(1.-d/420.,0.,1.),e=.3+d*.006;vec2 p=w.xz;float a=H(p),k=mix(.10,.62,fw*fw);vec3 N=normalize(vec3((a-H(p+vec2(e,0)))/e*k,1.,(a-H(p+vec2(0,e)))/e*k)),V=normalize(cameraPosition-w);
      float patchy=n(p*.017+t*.01)*.5+n(p*.006-2.)*.5,f=.03+.97*pow(1.-max(dot(N,V),0.),4.5);vec3 R=reflect(-V,N),S=mix(hor*.72,sky*.9,clamp(R.y*1.9,0.,1.)),B=deep*mix(.62,1.12,patchy);vec3 c=mix(B,S,clamp(f*.82+.05,0.,.9));c+=sunC*pow(max(dot(R,sun),0.),420.)*.8*fw;c+=vec3(.05,.07,.07)*smoothstep(.62,.8,a)*fw;c=mix(c,hor,1.-exp(-fogD*fogD*d*d));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const G = new Geo; for (const r of this.rivers) this.ribbon(G, r.P.map((p, i) => [p[0], r.Y[i], p[1]]), r.hw + 2, 0, 10); if (!G.empty) this.add(G, m, [0, 0]);
    if (this.D.water) { const pts = this.D.water[0].map(p => new THREE.Vector2(p[0], p[1])); if (pts[0].distanceTo(pts.at(-1)) < 2) pts.pop(); const sh = new THREE.ShapeGeometry(new THREE.Shape(pts)); sh.rotateX(Math.PI / 2); sh.translate(0, this.wl, 0); this.add(sh, m, [0, 0]); if (!this.spill) return; const S = this.spill, Q = new Geo; Q.flat(S.x - S.nx * 78, S.z - S.nz * 78, S.ux, S.uz, 270, 146, this.wl - .02, '#fff'); this.add(Q, m, [0, 0]); }
  }

  /* ---------- buildings ---------- */
  inClear(x, z, m = 0) { for (const c of this.clear) if (Math.hypot(x - c[0], z - c[1]) < c[2] + m) return true; for (const q of this.pads) if (this.padOut(q, x, z) < 1 + m) return true; return false; }
  addSolid(x, z, w, d, ux = 1, uz = 0, top = 99) { const b = { x, z, a: w / 2, b: d / 2, ux, uz, top }, r = Math.hypot(w, d) / 2 + 3; this.each(x - r, z - r, x + r, z + r, k => { let L = this.solid.get(k); if (!L) this.solid.set(k, L = []); L.push(b); }); return b; }
  addWall(x, z, w, d, ux, uz, lo, hi) { const b = this.addSolid(x, z, w, d, ux, uz, hi); b.lo = lo; return b; }
  houses() {
    const R = rng(91), list = this.D.buildings || [], id = this.id, town = id === 'theni' ? [250, 0, 2600] : id === 'dam' ? [900, -500, 1500] : id === 'veerapandi' ? [-420, 330, 1300] : id === 'munnar' ? [-640, -250, 850] : id === 'suruli' ? [640, 150, 900] : [6100, 2100, 1500]; this.bchunks = new Map(); if (this.boat) return;
    const hits = (x, z, a, b, ux, uz) => { const L = new Set; this.each(x - 16, z - 16, x + 16, z + 16, k => this.solid.get(k)?.forEach(o => L.add(o))); for (const o of L) { let sep = false; const dx = o.x - x, dz = o.z - z; for (const [px, pz] of [[ux, uz], [-uz, ux], [o.ux, o.uz], [-o.uz, o.ux]]) { const p = Math.abs(dx * px + dz * pz), q = a * Math.abs(ux * px + uz * pz) + b * Math.abs(-uz * px + ux * pz), s = o.a * Math.abs(o.ux * px + o.uz * pz) + o.b * Math.abs(-o.uz * px + o.ux * pz); if (p > q + s - .2) { sep = true; break; } } if (!sep) return true; } return false; };
    const C = this.D.crest, free = (x, z, a, b, ux, uz, gap) => { if (C && C.some(c => Math.hypot(c[0] - x, c[1] - z) < 55)) return false; if (this.wl != null && this.base(x, z) < this.wl + 2 && this.downstream(x, z) < 0) return false; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, 1], [0, -1]]) { const px = x + ux * s * a - uz * t * b, pz = z + uz * s * a + ux * t * b, r = this.road(px, pz); if (r && r.o < gap) return false; const v = this.river(px, pz); if (v && v.o < 6) return false; } return true; };
    const nearRail = (x, z) => this.rail && this.rail.some(p => Math.abs(p[0] - x) < 14 && Math.abs(p[2] - z) < 14);
    const put = (x, z, w, d, ux, uz, floors, front, shop, gap = true) => { const b = { x, z, w, d, ux, uz, floors, front, shop, seed: R() * 1e9 | 0 }; const top = Math.max(1, floors) * 3.3 + .9; b.sol = this.addSolid(x, z, w, d, ux, uz, this.base(x, z) + top); const k = Math.floor(x / CH) + ',' + Math.floor(z / CH); let L = this.bchunks.get(k); if (!L) this.bchunks.set(k, L = []); L.push(b); return b; };
    // shops people know by name get their spot first
    const seat = s => { let best = null; for (const w of this.ways) if (s.road.test(w.name)) for (let i = 0; i + 1 < w.p.length; i++) { const a = w.p[i], b = w.p[i + 1], dx = this.nx[b] - this.nx[a], dz = this.nz[b] - this.nz[a], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; for (let t = 0; t < l; t += 3) for (const side of [1, -1]) { const o = w.hw + 3.2 + s.d / 2, x = this.nx[a] + ux * t - uz * o * side, z = this.nz[a] + uz * t + ux * o * side, q = Math.hypot(x - s.x, z - s.z); if (q < 130 && (!best || q < best.q) && !this.inClear(x, z, s.w / 2) && free(x, z, s.w / 2, s.d / 2, ux, uz, 1) && !hits(x, z, s.w / 2, s.d / 2, ux, uz)) best = { q, x, z, ux, uz, side }; } } if (best) { put(best.x, best.z, s.w, s.d, best.ux, best.uz, s.floors, -best.side, true); const L = [...this.bchunks.values()].flat().find(b => b.x === best.x && b.z === best.z); L.name = s; s.at = best; } };
    for (const s of this.shops) if (!s.late) seat(s);
    for (const [x, z, w, d, r, lv, name] of list) { if (this.inClear(x, z, 2) || w > 90) continue; const ux = Math.cos(r), uz = Math.sin(r); if (!free(x, z, w / 2, d / 2, ux, uz, .3) || hits(x, z, w / 2 - .5, d / 2 - .5, ux, uz)) continue; const q = this.road(x - uz * d / 2, z + ux * d / 2), p = this.road(x + uz * d / 2, z - ux * d / 2); put(x, z, w, d, ux, uz, lv || 1 + (R() * 3 | 0), (q?.o ?? 99) <= (p?.o ?? 99) ? 1 : -1, (q?.w.rank ?? 0) >= 3 || R() < .25); }
    for (const w of this.ways) {
      if (w.c === 'dam' || w.fence || /Bypass|By Pass/.test(w.name) || id === 'ghat' && this.nx[w.p[0]] < 4700) continue;
      const big = w.rank >= 4;
      for (const side of [1, -1]) {
        let next = R() * 8, at = 0;
        for (let i = 0; i + 1 < w.p.length; i++) {
          const a = w.p[i], b = w.p[i + 1], dx = this.nx[b] - this.nx[a], dz = this.nz[b] - this.nz[a], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
          while (next < at + L) {
            const bw = 7 + R() * (big ? 8 : 5), bd = 8 + R() * 6, t = next - at + bw / 2, set = w.hw + (big ? 3.4 : 1.6) + R() * (big ? 1.5 : 2.5) + bd / 2, x = this.nx[a] + ux * t - uz * set * side, z = this.nz[a] + uz * t + ux * set * side, dt = Math.hypot(x - town[0], z - town[1]);
            const dens = clamp(1.25 - dt / town[2], id === 'munnar' ? .015 : id === 'suruli' ? .05 : .1, 1) * (w.rank === 2 ? .45 : id === 'dam' ? (w.rank === 1 ? .7 : .12) : .93);
            next += bw + (R() < .25 ? 3 + R() * 6 : .4);
            if (R() > dens || HILLY(id) && id !== 'ghat' && Math.abs(this.base(x + uz * bd / 2, z - ux * bd / 2) - this.base(x - uz * bd / 2, z + ux * bd / 2)) > 4 || this.inClear(x, z, 5) || !free(x, z, bw / 2, bd / 2, ux, uz, 1) || hits(x, z, bw / 2, bd / 2, ux, uz) || nearRail(x, z)) continue;
            const core = dt < 1100, h = put(x, z, bw, bd, ux, uz, 1 + (R() * (big ? (core ? 4 : 2.6) : core ? 2.8 : 2) | 0), -side, big ? R() < .85 : R() < (core ? .22 : .06)); h.way = w;
          }
          at += L;
        }
      }
    }
    packHomes(this, { put, free, hits, seat });
    // hospitals, clinics and hotels that the map knows by name
    const all = [...this.bchunks.values()].flat(); for (const [name, kind, x, z] of this.D.pois || []) { let b = null, bd = 48; for (const q of all) { if (q.name) continue; const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = q; } } if (b) { b.name = { en: name, kind }; b.shop = true; } } nameShops(this, all);
  }
  houseMesh(L) {
    const ST = L.filter(b => b.shop && b.sg && !b.name), signs = [], G = new Geo, S = new Geo, D3 = new Geo, HD = new Geo, GD = new Geo, lite = this.lite, shade = (a, b) => { const c = G.c, o = c.length - 12; for (let i = 0; i < 12; i++) c[o + i] *= i < 6 ? a : b; }, row = r => [1 - (r + 1) / 8 + .002, 1 - r / 8 - .002];
    for (const b of L) {
      const R = rng(b.seed), hue = pick(R, PASTEL), k = col(b.hue || hue), { x, z, w, d, ux, uz } = b, vx = -uz, vz = ux, f = b.front; let y = 1e9; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) y = Math.min(y, this.ground(x + ux * s * w / 2 + vx * t * d / 2, z + uz * s * w / 2 + vz * t * d / 2)); y -= .3; if (b.shop || b.name) { const q = this.road(x + vx * f * d / 2, z + vz * f * d / 2); if (q && q.o < 5 && q.y > y + .02 && q.y - y < 1.4) y = q.y + .02; }
      const n = Math.max(1, b.floors), H = 3.3, glass = b.shop && n > 2 && R() < .35, off = (R() * 4 | 0) / 4, base = .55, white = col('#fff');
      const face = (cx, cz, nx, nz, half, r, y0, y1, c) => { const [v0, v1] = row(r), bays = Math.max(1, Math.round(half * 2 / 3.4)) / 4; G.wall(cx, cz, nx, nz, half, y0, y1, c, [off, v0, off + bays, v1]); if (y0 === y) shade(.72, 1); else shade(.97, .86); };
      const fronts = []; for (let i = 0; i < n; i++) {
        const y0 = y + (i ? base + i * H : 0), y1 = y + base + (i + 1) * H, fr = i ? (glass ? 6 : R() < .5 ? 1 : 0) : b.shop ? (R() < .8 || b.name ? 2 : 3) : 5;
        face(x + vx * d / 2 * f, z + vz * d / 2 * f, vx * f, vz * f, w / 2, fr, y0, y1, fr === 2 || fr === 6 ? white : k); fronts.push(b.grand ? -1 : fr); face(x - vx * d / 2 * f, z - vz * d / 2 * f, -vx * f, -vz * f, w / 2, 0, y0, y1, k);
        for (const s of [1, -1]) face(x + ux * w / 2 * s, z + uz * w / 2 * s, ux * s, uz * s, d / 2, i % 2 ? 0 : 4, y0, y1, k);
      }
      if (b.shop && fronts[0] === 2) { const k = goodsOf(b), nb = Math.max(1, Math.round(w / 3.4)), bw = w / nb; for (let i = 0; i < nb; i++) { const s = (i + .5) * bw - w / 2, D = d / 2 * f + .05 * f; GD.wall(x + ux * s + vx * D, z + uz * s + vz * D, vx * f, vz * f, bw * .455, y + .14, y + 3.18, '#fff', goodsUV(k, i === nb >> 1)); } }
      { // a real front door with frame, panels, handle, step and a little shade; shops get a side door with a shutter box
        const [q0] = row(4), U = [.05, q0 + .05, .06, q0 + .06], bays = Math.max(1, Math.round(w / 3.4)), bi = bays >> 1, a0 = b.shop ? -w / 2 + .75 : ((bi + .5) / bays - .5) * w, D = d / 2 * f, dk = pick(R, ['#7a4526', '#2f6f8f', '#3f7a4e', '#8a2f2a', '#5a3a24', '#b07a34']), at = (s, o, yy, ww, hh, dd, c) => G.box(x + ux * (a0 + s) + vx * (D + o * f), yy, z + uz * (a0 + s) + vz * (D + o * f), ww, hh, dd, c, ux, uz, U), fy = y + base, dw = b.shop ? .9 : 1.15, dh = 2.15;
        if (!b.shop || w > 8) { if (!b.shop) at(0, .02, fy, 2.05, 2.95, .06, k); at(0, .06, fy, dw + .26, dh + .13, .1, '#e9dcc0'); at(0, .1, fy, dw, dh, .08, dk); for (const e of [1, -1]) for (const [h0, h1] of [[.18, .75], [1.05, .85]]) at(e * dw * .25, .15, fy + h0, dw * .36, h1, .03, b.seed % 3 ? '#8f5a34' : '#e0b87a'); at(0, .155, fy + .02, .03, dh - .06, .03, '#2a1810'); at(.09, .18, fy + 1, .035, .16, .05, '#e8c34a'); at(0, .14, fy + dh + .02, dw + .2, .05, .05, '#5c8a2e'); for (let i = -3; i <= 3; i++) at(i * dw * .15, .16, fy + dh - .1, .07, .14, .02, i % 2 ? '#f5a02a' : '#5c8a2e'); if (!b.shop) { at(0, .45, fy + dh + .32, dw + .8, .1, .95, '#f4ead2'); at(0, .5, y - .2, dw + .7, base + .2, 1, '#a89f90'); at(0, 1.15, y - .2, dw + .7, base * .55 + .2, .4, '#b9b0a0'); } } }
      const top = y + base + n * H, [p0] = row(4), pu = [.05, p0 + .05, .06, p0 + .06], trim = col(pick(R, ['#c0563a', '#ffffff', '#3f7ea6', '#e0b23a', '#8c5a7c'])); G.flat(x, z, ux, uz, w + .5, d + .5, top, col('#b9aa95'), pu);
      if (R() < .16 && n === 1 && !b.shop) { // tiled roof
        const h = 2.2, e = .7, q = (s, t, yy) => [x + ux * s * (w / 2 + e) + vx * t * (d / 2 + e), yy, z + uz * s * (w / 2 + e) + vz * t * (d / 2 + e)], T = col('#a8482f'); for (const t of [1, -1]) { const A = q(-t, t, top - .3), B = q(t, t, top - .3), C = q(t, 0, top + h), D = q(-t, 0, top + h); G.quad(A, B, C, D, [vx * t * .7, .7, vz * t * .7], T, pu); }
        for (const s of [1, -1]) G.quad(q(s, s * -1, top), q(s, 0, top + h), q(s, 0, top + h), q(s, s, top), [ux * s, 0, uz * s], k, pu);
      } else {
        for (const [cx, cz, nx, nz, hw] of [[vx, vz, vx, vz, w / 2 + .25], [-vx, -vz, -vx, -vz, w / 2 + .25]]) { const D = d / 2 + .25; G.wall(x + cx * D, z + cz * D, nx, nz, hw, top - .25, top + .8, trim, pu); G.wall(x + cx * (D - .15), z + cz * (D - .15), -nx, -nz, hw, top, top + .8, k, pu); }
        for (const s of [1, -1]) { const D = w / 2 + .25; G.wall(x + ux * D * s, z + uz * D * s, ux * s, uz * s, d / 2 + .25, top - .25, top + .8, trim, pu); G.wall(x + ux * (D - .15) * s, z + uz * (D - .15) * s, -ux * s, -uz * s, d / 2 + .25, top, top + .8, k, pu); }
        if (R() < .4) G.box(x - ux * w * .28, top, z - uz * w * .28, 2.6, 2.3, 3, k, ux, uz, pu);
      }
      if (b.name?.grand) signs.push(grand(b, G, D3, HD, { y, base, H, n, top, foot: (x, z, y0) => { const r = this.road(x, z); return Math.max(y0, r && r.o < .3 ? r.y + .08 : -1e9); } }), ...(b.pics || [])); else {
        // what gives a street its depth: shades over windows, balconies, pipes, coolers, tanks, washing
        const Q = rng(b.seed + 5), P3 = (s, o, yy) => [x + ux * s + vx * (d / 2 + o) * f, yy, z + uz * s + vz * (d / 2 + o) * f], X = (s, o, yy, ww, hh, dd, c) => { const p = P3(s, o, yy); G.box(p[0], p[1], p[2], ww, hh, dd, c, ux, uz, pu); }, t2 = pick(Q, ['#f4efe2', '#d9d2c2', '#c0563a', '#3f7ea6', '#e0b23a', '#7a9a6a']);
        for (let i = 0; i < n; i++) { const fr = fronts[i], y0 = y + base + i * H; if (fr === 1 && !(b.shop && i === 1)) { const D = 1.15, w1 = w - .3; X(0, D / 2, y0 - .14, w1, .16, D, '#d9d2c2'); if (Q() < .45 || lite) { X(0, D - .05, y0, w1, .85, .09, k); X(0, D - .05, y0 + .85, w1 + .06, .08, .16, t2); } else { X(0, D - .06, y0 + .88, w1, .07, .07, t2); X(0, D - .06, y0 + .12, w1, .05, .05, t2); for (let j = 0, m = Math.round(w1 / .42); j <= m; j++) X((j / m - .5) * w1, D - .06, y0, .035, .9, .035, t2); } for (const s of [1, -1]) X(s * (w1 / 2 - .04), D / 2, y0, .08, .9, D, k); if (!lite) for (let j = 0; j < 3; j++) if (Q() < .6) { const p = P3((Q() - .5) * (w1 - 1), D - .35, y0); D3.add(CYL8, '#a8502f', p[0], p[1] + .15, p[2], 0, 0, 0, .15, .3, .15); D3.add(ICO0, pick(Q, ['#4d7a2c', '#5f8a34', '#c74f7f']), p[0], p[1] + .45, p[2], 0, Q(), 0, .24); } } else if ((fr === 0 || fr === 5) && !(b.shop && i <= 1)) X(0, .3, y0 + H - 1.02, fr === 5 ? w * .96 : w - .2, .08, .62, t2); }
        const back = P3((Q() < .5 ? 1 : -1) * (w / 2 - .14), .07, y); G.box(back[0], y, back[2], .1, top - y, .1, '#8a8f8c', ux, uz, pu);
        if (n > 1 && Q() < .4) { const s = (Q() - .5) * (w - 2.4), o = fronts[n - 1] === 1 ? .2 : .24; if (n > 2 || !b.shop && !b.name) { X(s, o, y + base + (n - 1) * H + .25, .85, .56, .36, '#e6e4dc'); const p = P3(s, o + .19, 0); D3.wall(p[0], p[2], vx * f, vz * f, .22, y + base + (n - 1) * H + .31, y + base + (n - 1) * H + .75, '#6d7274'); } }
        if (Q() < .6) { const s = (Q() < .5 ? .28 : -.28) * w, p = [x + ux * s - vx * d * .2 * f, z + uz * s - vz * d * .2 * f]; D3.add(CYL8, '#17181b', p[0], top + 1.0, p[1], 0, 0, 0, .62, 1.1, .62); D3.add(CYL8, '#17181b', p[0], top + 1.62, p[1], 0, 0, 0, .42, .2, .42); D3.add(CYL8, '#26282c', p[0], top + 1.75, p[1], 0, 0, 0, .2, .08, .2); G.box(p[0], top, p[1], 1.5, .45, 1.5, k, ux, uz, pu); }
        if (!lite && Q() < .3) { const c = i => [x + ux * (i - .5) * w * .7 + vx * d * .3 * f, z + uz * (i - .5) * w * .7 + vz * d * .3 * f]; for (const i of [0, 1]) { const p = c(i); D3.tube([p[0], top, p[1]], [p[0], top + 1.8, p[1]], .025, '#8a8f8c', 4); } for (let i = 0; i < 5; i++) { const p = c(.12 + i * .19); D3.wall(p[0], p[1], vx * f, vz * f, w * .055, top + 1.75 - (i % 2 ? 1.1 : .75), top + 1.75, pick(Q, ['#c2185b', '#f4f1e8', '#e0701e', '#1f6fa8', '#d9a21b', '#3f9a62'])); } }
        if (!lite && Q() < .22) { const p = [x - ux * w * .3 + vx * d * .32 * f, z - uz * w * .3 + vz * d * .32 * f]; D3.tube([p[0], top, p[1]], [p[0], top + 1.3, p[1]], .03, '#8a8f8c', 4); D3.add(SPH, '#d9dde0', p[0], top + 1.4, p[1], .9, 2.2, 0, .42, .09, .42); }
      }
      if (b.name) { const n = b.name, K = n.style || (n.kind === 'food' ? { bg: '#c8102e', fg: '#ffe27a', edge: '#ffe27a' } : { bg: '#fff', fg: '#0a6b3d', edge: '#0a6b3d' }), bw = n.grand ? w * .8 : Math.min(w - .3, n.ta ? 11 : 9), o = d / 2 + (/hotel|lodge/.test(n.grand) ? 1.4 : .75), m = b.sign ||= n.sign ? n.sign() : board(n.ta ? [n.ta, n.en] : [n.en], { w: bw, h: n.grand ? 2.4 : n.ta ? 2.1 : 1.15, ...K }); m.position.set(x + vx * o * f, y + base + H + (n.lift || (n.ta ? 1.4 : .75)), z + vz * o * f); m.rotation.y = Math.atan2(vx * f, vz * f); signs.push(m); }
      if (b.shop && !b.name?.grand) { const D = d / 2 * f, o = 1.3 * f, sy = y + base + H - .15, sg = (R(), uvOf(ST.indexOf(b), ST.length)); if (!b.name) S.wall(x + vx * (D + .3 * f), z + vz * (D + .3 * f), vx * f, vz * f, Math.min(w / 2 - .2, 5), sy, sy + 1.25, '#fff', sg); const a = (s, t, yy) => [x + ux * s * w / 2 * f + vx * t, yy, z + uz * s * w / 2 * f + vz * t], aw = col(pick(R, ['#c8102e', '#2a7fb8', '#e8a91c', '#3a8a56'])); G.quad(a(1, D + o, sy - .75), a(-1, D + o, sy - .75), a(-1, D, sy - .05), a(1, D, sy - .05), [0, 1, 0], aw, pu); G.quad(a(-1, D + o, sy - .8), a(1, D + o, sy - .8), a(1, D, sy - .1), a(-1, D, sy - .1), [0, -1, 0], aw, pu); }
    }
    const g = new THREE.Group, m = new THREE.Mesh(G.done(), this.mBuild); m.castShadow = m.receiveShadow = true; g.add(m); if (!S.empty) { const mt = this.mSign.clone(), q = new THREE.Mesh(S.done(), mt), sg = g.userData.sg = { near: null, paint: near => { const px = near ? lite ? 224 : 320 : 104, job = sg.job = {}, put = t => { if (sg.job !== job) { t.dispose(); return; } if (mt.map !== BLANK) mt.map.dispose(); mt.map = mt.emissiveMap = t; }; if (sg.near == null) put(signSheet(ST, px)); else signSheet(ST, px, put); sg.near = near; } }; mt.map = mt.emissiveMap = BLANK; q.onBeforeRender = () => { if (sg.near == null) sg.paint(!!sg.want); mt.emissiveIntensity = this.mSign.emissiveIntensity; }; q.userData.sheet = 1; g.add(q); } if (!GD.empty) { const mg = this.mGoods ||= (() => { const map = goodsTexture(lite); return new THREE.MeshLambertMaterial({ vertexColors: true, map, emissiveMap: map, emissive: 0xffffff }); })(), q = new THREE.Mesh(GD.done(), mg); q.onBeforeRender = () => { mg.emissiveIntensity = .1 + this.mBuild.emissiveIntensity * .75; }; g.add(q); } if (!D3.empty) { const q = new THREE.Mesh(D3.done(), this.mPlain); q.castShadow = true; g.add(q); } if (!HD.empty) g.add(new THREE.Mesh(HD.done(), faceMat())); if (signs.length) g.add(...signs); return g;
  }

  /* ---------- trees and street furniture ---------- */
  // rows of tea bushes, worked out only for the squares close to the rider
  teaRows(cx, cz) {
    const R = rng(cx * 131 + cz * 977 + 5), L = [], DX = 7, DZ = 5.16, b = this.D.b; for (let i = 0; i < CH / DX; i++) for (let j = 0; j < CH / DZ; j++) { const x = cx * CH + (i + .5) * DX, z = cz * CH + (j + .5) * DZ; if (Math.abs(x) > b[2] + 200 || Math.abs(z) > b[3] + 200) continue; const t = tea(this, x, z); if (!t) continue; const g = this.ground(x, z, 1); if (g.r && g.r.o < 5.6 || g.rv && g.rv.o < 9 || this.inClear(x, z, 3) || this.solid.get(this.key(x, z))?.some(o => Math.hypot(o.x - x, o.z - z) < Math.hypot(o.a, o.b) + 4)) continue; L.push([x, g.h, z, .97 + R() * .12, lay(t, R)]); } return L;
  }
  flora() {
    const kinds = this.kinds = {}; const mk = (name, G, max, sh = 1, mat = this.mPlain) => { const m = new THREE.InstancedMesh(G.done ? G.done() : G, mat, max); m.count = 0; m.castShadow = !!sh; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); kinds[name] = m; };
    const T = growAll(this.lite || matchMedia('(pointer:coarse)').matches), most = { palm: [170, 2600], forest: [200, 6000], shola: [200, 6000], silver: [130, 3500] }; for (const k of TREES) { const [a, b] = most[k] || [120, 1500]; mk(k, T.near[k].clone(), a, 1, T.leaf); mk(k + 'Far', T.far[k].clone(), b, 0, T.card); } mk('bush', T.near.bush.clone(), 5000, 0, T.leaf); if (this.id === 'munnar' || this.estateAt) mk('card', cardamom(), this.lite ? 260 : 900, 0); if (this.id === 'munnar' || this.estateAt) { const leafy = new THREE.MeshLambertMaterial({ vertexColors: true, map: this.T.leaf }); mk('tea', teaNear(), this.lite ? 150 : 560, 0, leafy); mk('teaFar', teaPatch(), this.lite ? 3400 : 8200, 0, leafy); } let G;
    G = new Geo; G.tube([0, -.5, 0], [0, 8, 0], .11, '#a8a59c', 6); G.box(0, 7, 0, 1.7, .1, .1, '#8d8a82'); G.tube([0, 7.7, 0], [1.9, 8.1, 0], .05, '#a8a59c', 5); G.box(2, 8.02, 0, .7, .12, .28, '#fff7d8'); mk('pole', G, 500);
    G = new Geo; G.box(0, .75, 0, 1.9, .12, 1, '#2f7fb8'); for (const [x, z] of [[-.85, .4], [.85, .4], [-.85, -.4], [.85, -.4]]) { G.tube([x, .1, z], [x, .8, z], .035, '#6b4a30', 4); G.tube([x, .8, z], [x, 2.05, z], .025, '#8a8a8a', 4); } for (const s of [1, -1]) G.add(new THREE.TorusGeometry(.3, .035, 4, 12), '#222', s * .98, .32, 0, 0, Math.PI / 2); G.quad([-1.2, 2, .8], [1.2, 2, .8], [1.2, 2.45, 0], [-1.2, 2.45, 0], [0, .9, .4], '#f58a3a'); G.quad([1.2, 2, -.8], [-1.2, 2, -.8], [-1.2, 2.45, 0], [1.2, 2.45, 0], [0, .9, -.4], '#c8102e'); { const r = rng(2); for (let i = 0; i < 40; i++) G.add(ICO0, ['#f4b52a', '#e23d3d', '#f07a26', '#5c9a34'][i / 10 | 0], -.8 + (i / 10 | 0) * .45 + r() * .3, .93 + r() * .14, r() * .8 - .4, r(), r(), 0, .09); } mk('cart', G, 160);
    for (let i = 0; i < PARKED; i++) mk('moto' + i, parkedGeo(i), 160, 1, vmat);
    G = new Geo; for (let i = 0; i < 2; i++) G.box(0, i * .42, 0, 1.5, .42, .34, i ? '#fff' : '#26262a'); mk('stone', G, 2600, 0);
    G = new Geo; G.box(0, 0, 0, 2.1, .95, .3, '#d9d4c8'); G.box(0, .95, 0, 2.1, .14, .44, '#f4f1e8'); mk('rail', G, 2600, 0);
    // the forest that drowned when the lake rose: tall grey trunks with broken arms, some with a cormorant drying its wings
    G = new Geo; for (const [a, b, r0, r1, k] of [[[0, -6, 0], [.14, 1.9, .06], .34, .23, '#544a41'], [[.14, 1.9, .06], [-.06, 4.3, .22], .23, .15, '#63584d'], [[-.06, 4.3, .22], [.16, 6.3, .1], .15, .05, '#75695c'], [[.06, 2.7, .1], [1.25, 4.1, .55], .11, .06, '#5e5348'], [[1.25, 4.1, .55], [1.5, 5.2, .5], .06, .025, '#75695c'], [[-.02, 3.6, .16], [-1.05, 4.6, -.45], .09, .05, '#5e5348'], [[-1.05, 4.6, -.45], [-1.7, 4.8, -.4], .05, .02, '#75695c'], [[0, 4.9, .2], [.35, 5.7, -.5], .06, .02, '#6b6054'], [[.1, 1.4, .05], [-.7, 2.1, .35], .1, .06, '#4d443c']]) G.limb(a, b, r0, r1, k, 6); mk('stump', G, 1500);
    { const bird = (x, y, z, open, k = '#17191c') => { G.add(SPH, k, x, y + .2, z, .5, 0, 0, .13, .25, .13); G.tube([x, y + .36, z + .08], [x, y + .64, z + .17], .042, k, 5); G.add(SPH, k, x, y + .68, z + .21, 0, 0, 0, .062, .055, .09); G.tube([x, y + .67, z + .27], [x, y + .64, z + .42], .016, '#d8a93a', 4); if (open) for (const e of [1, -1]) for (const n of [1, -1]) { const q = [[x + e * .08, y + .36, z + .06], [x + e * .55, y + .46, z], [x + e * .62, y + .12, z - .04], [x + e * .1, y + .06, z - .02]]; G.quad(...(n * e > 0 ? q : q.reverse()), [0, 0, n], k); } }; G = new Geo; for (const [a, b, r0, r1, k] of [[[0, -6, 0], [-.1, 1.6, .05], .3, .22, '#4d443c'], [[-.1, 1.6, .05], [.05, 3, .1], .22, .16, '#5e5348'], [[-.08, 1.5, 0], [.95, 2.5, -.35], .11, .06, '#5e5348'], [[-.02, 2.2, .08], [-.85, 2.9, .3], .09, .05, '#63584d']]) G.limb(a, b, r0, r1, k, 6); bird(.05, 2.98, .1, true); bird(.95, 2.48, -.35, false); mk('perch', G, 600); }
  }
  // lamp posts stand in a line on one side of a road, with the electric wires hanging between them
  poleInit(hard) {
    const M = this.poles = new Map, V = [], U = new Set; this.ways.forEach((w, wi) => {
      if (!(w.rank >= 3) || w.c === 'dam' || w.fence || this.boat) return; const e = wi % 2 ? 1 : -1; let last = null, left = 14;
      for (let i = 0; i + 1 < w.p.length; i++) { const a = w.p[i], b = w.p[i + 1], ax = this.nx[a], az = this.nz[a], dx = this.nx[b] - ax, dz = this.nz[b] - az, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; let t = left;
        for (; t < L; t += 36) { const x = ax + ux * t - uz * (w.hw + 1.3) * e, z = az + uz * t + ux * (w.hw + 1.3) * e, r = this.road(x, z), id = Math.round(x / 14) + ',' + Math.round(z / 14); if (!r || r.o < .6 || r.s.br || hard(x, z) || this.inClear(x, z) || U.has(id) || this.places?.some(q => Math.hypot(q.x - x, q.z - z) < 11 || q.road && Math.hypot(q.road[0] - x, q.road[1] - z) < 9)) { last = null; continue; } U.add(id); const y = r.y - .2, k = Math.floor(x / CH) + ',' + Math.floor(z / CH), ry = Math.atan2(ux * e, uz * e); if (!M.has(k)) M.set(k, []); const q = Object.assign([x, y, z, ry], { x, y, z, sx: -uz, sz: ux, spans: [] }); M.get(k).push(q);
          if (last && Math.hypot(last.x - x, last.z - z) < 48) for (const s of [-.75, 0, .75]) { const wire = { a: last, b: q, s, i: V.length }; last.spans.push(wire); q.spans.push(wire); let P = null; for (let n = 0; n <= 6; n++) { const u = n / 6, Q = [lerp(last.x + last.sx * s, x + q.sx * s, u), lerp(last.y, y, u) + 7.12 - Math.sin(u * Math.PI) * .75, lerp(last.z + last.sz * s, z + q.sz * s, u)]; if (P) V.push(...P, ...Q); P = Q; } } last = q; }
        left = t - L; } });
    if (V.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#23262a', transparent: true, opacity: .7 })); m.frustumCulled = false; this.group.add(m); this.wire = g.attributes.position; }
  }
  scatter(cx, cz) {
    const R = rng(cx * 7919 + cz * 104729 + 17), out = {}, x0 = cx * CH, z0 = cz * CH, id = this.id, put = (k, x, y, z, s, ry) => (out[k] ||= []).push([x, y, z, s, ry]), grow = (k, x, y, z, s, ry) => put(sortOf(k, x, z, id), x, y, z, s, ry); for (const q of this.yard || []) if (Math.floor(q[1] / CH) === cx && Math.floor(q[3] / CH) === cz) put(...q, q[1] * 3 + q[3]); const b = this.D.b;
    if (x0 > b[2] + 300 || x0 + CH < b[0] - 300 || z0 > b[3] + 300 || z0 + CH < b[1] - 300) return out;
    const hard = (x, z) => this.solid.get(this.key(x, z))?.some(o => { const dx = x - o.x, dz = z - o.z; return Math.abs(dx * o.ux + dz * o.uz) < o.a + 1.6 && Math.abs(-dx * o.uz + dz * o.ux) < o.b + 1.6; });
    if (!this.poles) this.poleInit(hard); for (const q of this.poles.get(cx + ',' + cz) || []) { put('pole', q[0], q[1], q[2], 1, q[3]); const e = out.pole.at(-1); e.post = q; e.gone = !!q.gone; }
    const N = this.boat ? this.lite ? 360 : 500 : id === 'ghat' ? this.lite ? 360 : 460 : HILLY(id) ? 330 : 120, grove = Math.sin(cx * 2.1) * Math.cos(cz * 1.7) > .25;
    for (let i = 0; i < N; i++) {
      const x = x0 + R() * CH, z = z0 + R() * CH, q = this.ground(x, z, 1), s = .75 + R() * .6, t = R(); if (q.r && q.r.o < (HILLY(id) ? 3.4 : 5.5) || q.rv && q.rv.o < 5 || this.inClear(x, z) || hard(x, z)) continue; if (this.wl != null && q.h < this.wl + 1.2 && this.downstream(x, z) < 8) continue; if (this.spill && Math.hypot(x - this.spill.x, z - this.spill.z) < 130) continue; if (q.r?.w.c === 'dam' && q.r.o < 40) continue;
      if (this.boat) { const up = q.h - this.wl; if (up < 3.2 || up < 9 && t < .62) continue; grow(up < 9 ? 'bush' : t < .84 ? 'forest' : 'bush', x, q.h - .3, z, s * (up < 9 ? 1 : 1.25), R() * 6.28); }
      else if (this.estateAt?.(x, z) === 'tea') { if (t < .1) put('silver', x, q.h - .2, z, s, R() * 6.28); }
      else if (id === 'munnar') { if (shola(x, z) || q.rv && q.rv.o < 14) t > .7 && t < .9 ? put('card', x, q.h - .05, z, s, R() * 6.28) : grow(t < .72 ? 'forest' : 'bush', x, q.h - .2, z, s, R() * 6.28); else if (t < .13) put('silver', x, q.h - .2, z, s, R() * 6.28); else if (t < .17) grow('neem', x, q.h - .1, z, s * .7, R() * 6.28); }
      else if (HILLY(id)) { const hi = q.h > (id === 'ghat' ? 70 : 52); grow(hi ? (t < .7 ? 'forest' : 'bush') : (t < .25 ? 'palm' : t < .6 ? 'neem' : 'bush'), x, q.h - .2, z, s, R() * 6.28); }
      else grow(grove ? (t < .85 ? 'palm' : 'bush') : t < .22 ? 'palm' : t < .55 ? 'neem' : 'bush', x, q.h - .1, z, s, R() * 6.28);
    }
    // cardamom in the shade beside the road
    if (this.estateAt && x0 < -4100) for (let i = 0; i < CH / 3.6; i++) for (let j = 0; j < CH / 3.6; j++) { const x = x0 + (i + .2 + R() * .6) * 3.6, z = z0 + (j + .2 + R() * .6) * 3.6, r = this.road(x, z); if (!r || r.o < 3 || r.o > 25 || this.estateAt(x, z) !== 'card' || this.inClear(x, z) || hard(x, z)) continue; put('card', x, this.ground(x, z) - .06, z, .8 + R() * .5, R() * 6.28); }
    // the forest that drowned when the lake was made
    if (this.boat) for (let i = 0; i < (this.lite ? 110 : 150); i++) { const x = x0 + R() * CH, z = z0 + R() * CH, t = R(), a = R() * 6.28, s = .55 + R() ** 1.6 * 1.15, dep = this.wl - this.base(x, z); if (dep < .5 || dep > 15 || Math.sin(x * .013) + Math.cos(z * .017) < (dep > 6.5 ? .75 : -.15) || this.downstream(x, z) > 0) continue; const l = this.lane(x, z); if (l && l.d < 15 || this.inClear(x, z)) continue; put(t < .75 ? 'stump' : 'perch', x, this.wl, z, s, a); }
    if (grove && id === 'theni') for (let i = 1; i < 9; i++) for (let j = 1; j < 9; j++) { const x = x0 + i * 34 + R() * 4, z = z0 + j * 34 + R() * 4, r = this.road(x, z), v = this.river(x, z); if (r && r.o < 14 || v && v.o < 8 || hard(x, z) || this.inClear(x, z)) continue; put('palm', x, this.ground(x, z) - .1, z, .8 + R() * .4, R() * 6.28); }
    this.chunkSegs(cx, cz).forEach(s => {
      const i = s.a, w = s.w, ux = s.dx / s.len, uz = s.dz / s.len;
      if (w.fence && !(this.tunnelAt?.(s.ax, s.az, 40))) {
        const dam = w.c === 'dam'; if (this.spill && dam && Math.hypot(s.ax - this.spill.x, s.az - this.spill.z) < this.spill.half) return; const k = Math.max(1, Math.round(s.len / (dam ? 2.4 : 3.6)));
        for (let j = 0; j < k; j++) { const t = (j + .5) / k, x = s.ax + s.dx * t, z = s.az + s.dz * t, y = s.ay + s.dy * t; for (const e of [1, -1]) { const o = w.hw + (dam ? .5 : 1.1), px = x - uz * o * e, pz = z + ux * o * e, r2 = this.road(px, pz); if (r2 && r2.s !== s && r2.o < .2 || dam && this.inClear(px, pz)) continue; if (!dam && this.base(x - uz * 15 * e, z + ux * 15 * e) > y - 1) continue; put(dam ? 'rail' : 'stone', px, y - .1, pz, 1, Math.atan2(-uz, ux)); } }
      }
    });
    if (id === 'theni') for (const b of this.bchunks.get(cx + ',' + cz) || []) if (b.shop) { const n = R() < .5 ? 1 + (R() * 3 | 0) : 0, f = b.front, vx = -b.uz * f, vz = b.ux * f, m0 = R() * PARKED | 0; for (let i = 0; i < n; i++) { const a = (R() - .5) * (b.w - 1.5), o = b.d / 2 + 1.35, x = b.x + b.ux * a + vx * o, z = b.z + b.uz * a + vz * o, r = this.road(x, z); if (r && r.o > .5) put('moto' + (m0 + i * 2) % PARKED, x, r.y - .1, z, 1, Math.atan2(vx, vz) + (R() - .5) * .5); } if (!n && R() < .2) { const o = b.d / 2 + 2, x = b.x + vx * o, z = b.z + vz * o, r = this.road(x, z); if (r && r.o > .9) put('cart', x, r.y - .1, z, 1, Math.atan2(vx, vz)); } }
    return out;
  }
  chunkSegs(cx, cz) { if (!this.cs) { this.cs = new Map(); for (const s of this.segs) { const k = Math.floor(s.ax / CH) + ',' + Math.floor(s.az / CH); let L = this.cs.get(k); if (!L) this.cs.set(k, L = []); L.push(s); } } return this.cs.get(cx + ',' + cz) || []; }

  /* ---------- streaming ---------- */
  // builds one of the places that were left for later; with a test, only one that passes it
  raiseLate(test) { const i = (this.later || []).findIndex(test || (() => true)); if (i < 0) return false; const n = this.group.children.length, [q] = this.later.splice(i, 1); q.f(); const L = this.group.children.slice(n); L.forEach(o => slim(o)); this.sortSmall(L); return true; }
  // near: build only the blocks round the rider, so a ride can start; the ones further out follow while people choose or ride
  stream(x, z, budget = 1, near = false) {
    this.chunks ||= new Map(); const cx = Math.floor(x / CH), cz = Math.floor(z / CH), want = []; const TR = 2, BR = this.lite ? 2 : 3;
    for (let i = -BR; i <= BR; i++) for (let j = -BR; j <= BR; j++) want.push([cx + i, cz + j, Math.max(Math.abs(i), Math.abs(j)), Math.hypot(i + cx + .5 - x / CH, j + cz + .5 - z / CH)]); want.sort((a, b) => a[3] - b[3]);
    let left = budget, sharp = budget > 1 ? 9 : 1, dirty = false, full = true; const keep = new Set;
    for (const [i, j, ring] of want) {
      if (near && ring > 1) continue; const k = i + ',' + j; keep.add(k); let c = this.chunks.get(k);
      if (!c) { if (left <= 0) { if (ring <= TR) full = false; continue; } while (this.raiseLate(q => Math.abs(q.x - (i + .5) * CH) < CH / 2 + q.r && Math.abs(q.z - (j + .5) * CH) < CH / 2 + q.r)); left--; c = { g: new THREE.Group, t: null, s: this.scatter(i, j) }; const L = this.bchunks.get(k); if (L) c.g.add(this.houseMesh(L)); c.sg = c.g.children[0]?.userData.sg; slim(c.g); this.group.add(c.g); this.chunks.set(k, c); dirty = true; }
      if (c.sg) { c.sg.want = ring <= 1; if (c.sg.near != null && sharp && c.sg.near !== c.sg.want) { sharp--; c.sg.paint(c.sg.want); } } // the first painting waits until the boards are seen, or for a quiet moment
      if (ring <= TR && !c.t) { if (left <= 0) { full = false; continue; } left--; c.t = new THREE.Mesh(this.sheet(i * CH, j * CH, CH / CELL, CH / CELL, CELL), this.mGround); c.t.receiveShadow = true; c.g.add(c.t); slim(c.g); }
    }
    // fine ground shows only where the coarse ground is cut away, so the two never cross
    const cut = n => { this.box = [cx - n, cz - n, cx + n, cz + n]; this.hole.value.set((cx - n) * CH + 1, (cz - n) * CH + 1, (cx + n + 1) * CH - 1, (cz + n + 1) * CH - 1); }; if (full) cut(near ? 1 : TR);
    for (const [k, c] of this.chunks) if (c.t) { const [i, j] = k.split(',').map(Number), b = this.box; c.t.visible = !!b && i >= b[0] && j >= b[1] && i <= b[2] && j <= b[3]; }
    if (near) { if (dirty) this.plant(want, x, z); return full && left === budget; }
    if (full && !this.hold) { for (const [k, c] of this.chunks) if (!keep.has(k)) { if (c.sg) c.sg.job = null; this.group.remove(c.g); c.g.traverse(o => { o.geometry?.dispose(); if (o.material?.map && o.userData.sheet) { o.material.map.dispose(); o.material.dispose(); } }); this.chunks.delete(k); dirty = true; } }
    if (dirty || Math.hypot(x - (this.lx ?? 1e9), z - this.lz) > 30) { this.lx = x; this.lz = z; this.plant(want, x, z); }
    if (full && left === budget && !near) for (const [i, j] of want) { const s = this.chunks.get(i + ',' + j)?.sg; if (s && s.near == null) { s.paint(!!s.want); return false; } }
    return full && left === budget;
  }
  // trees near the rider are detailed and cast shadows, the rest are simple
  plant(want, x, z) {
    if (this.kinds.tea) { const far = this.lite ? 190 : 300; let k = this.teaDone ? 2 : 9; for (const [i, j] of want) { const c = this.chunks.get(i + ',' + j); if (!c || c.s.tea || k <= 0) continue; const dx = Math.max(0, i * CH - x, x - (i + 1) * CH), dz = Math.max(0, j * CH - z, z - (j + 1) * CH); if (Math.hypot(dx, dz) < far) { c.s.tea = this.teaRows(i, j); k--; } } this.teaDone = 1; }
    const n = {}, up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4, q = new THREE.Quaternion, p = new THREE.Vector3, sc = new THREE.Vector3; for (const k in this.kinds) n[k] = 0;
    for (const [i, j] of want) { const c = this.chunks.get(i + ',' + j); if (!c) continue; for (const k in c.s) { const F = this.kinds[k + 'Far'], small = !F && k !== 'pole' && k !== 'rail' && k !== 'stone'; for (const e of c.s[k]) { if (e.gone) continue; const [a, b, d, s, r] = e, D = (a - x) ** 2 + (d - z) ** 2; if (k === 'tea' && D > (this.lite ? 3.6e4 : 9e4) || k === 'card' && D > (this.lite ? 7e3 : 2.2e4)) continue; if (small && D > (k.startsWith('moto') ? this.lite ? 9e3 : 2e4 : this.lite ? 6e4 : 2e5)) continue; const t = F && (D > (k === 'tea' ? this.lite ? 1400 : 5200 : this.lite ? 3600 : 8100) || n[k] >= this.kinds[k].instanceMatrix.count) ? k + 'Far' : k; if (n[t] >= this.kinds[t].instanceMatrix.count) continue; this.kinds[t].setMatrixAt(n[t]++, m.compose(p.set(a, b, d), r.isQuaternion ? r : q.setFromAxisAngle(up, r), sc.set(s, s, s))); } } }
    for (const k in n) { this.kinds[k].count = n[k]; this.kinds[k].instanceMatrix.needsUpdate = true; }
  }
  // small things far away are not worth drawing: note where each one is, then show only the near ones
  sortSmall(only) { const L = only ? this.small : this.small = [], S = new THREE.Sphere, V = new THREE.Vector3; this.group.updateMatrixWorld(true); const ball = o => { let c = null, r = 0; o.traverse(q => { if (!q.isMesh || !q.geometry) return; if (q.isInstancedMesh) { q.computeBoundingSphere(); S.copy(q.boundingSphere); } else { q.geometry.boundingSphere || q.geometry.computeBoundingSphere(); S.copy(q.geometry.boundingSphere); } S.applyMatrix4(q.matrixWorld); if (!c) { c = S.center.clone(); r = S.radius; } else r = Math.max(r, V.copy(S.center).distanceTo(c) + S.radius); }); return c && { x: c.x, z: c.z, r }; };
    const skip = new Set([...(this.moor || []).map(m => m.g), ...Object.values(this.kinds || {})]), visit = g => { for (const o of g.children) { if (skip.has(o) || !o.visible || o.userData.own || o.isLight || o.frustumCulled === false) continue; const f = o.userData.folk, b = ball(o); if (!b) continue; if (!f && o.isGroup && o.children.length > 25 && b.r > 25) { visit(o); continue; } if (f || b.r < 12) L.push({ o, x: b.x, z: b.z, R: (f ? 150 : Math.min(420, Math.max(120, 70 + b.r * 42))) * (this.lite ? .7 : 1) }); } }; visit(only ? { children: only } : this.group); }
  thin(x, z) { for (const q of this.small || []) q.o.visible = !q.o.userData.gone && Math.hypot(q.x - x, q.z - z) < q.R; }
  // pushes a circle out of walls; returns true when something was hit
  collide(p, r) { let hit = false; for (const o of this.solid.get(this.key(p.x, p.z)) || []) { if (p.y > o.top || o.lo != null && p.y + 1.55 < o.lo) continue; const dx = p.x - o.x, dz = p.z - o.z, a = dx * o.ux + dz * o.uz, b = -dx * o.uz + dz * o.ux, ex = o.a + r - Math.abs(a), ez = o.b + r - Math.abs(b); if (ex > 0 && ez > 0) { hit = true; if (ex < ez) { const s = a < 0 ? -ex : ex; p.x += o.ux * s; p.z += o.uz * s; } else { const s = b < 0 ? -ez : ez; p.x -= o.uz * s; p.z += o.ux * s; } } } return hit; }
  blocked(x, y, z) { for (const o of this.solid.get(this.key(x, z)) || []) { if (y > o.top + .3 || o.lo != null && y < o.lo - .2) continue; const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.ux + dz * o.uz) < o.a + .3 && Math.abs(-dx * o.uz + dz * o.ux) < o.b + .3) return true; } return false; }
  nearestNode(x, z, rank = 0) { let b = -1, bd = 1e18; for (let i = 0; i < this.nx.length; i++) { const d = (this.nx[i] - x) ** 2 + (this.nz[i] - z) ** 2; if (d < bd && (!rank || this.adj[i].some(e => e.s.w.rank >= rank))) { bd = d; b = i; } } return b; }
  route(a, b, big = false) {
    const n = this.nx.length, D = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), H = [[0, a]]; D[a] = 0;
    const push = e => { H.push(e); let i = H.length - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= H[i][0]) break;[H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break;[H[c], H[i]] = [H[i], H[c]]; i = c; } } return t; };
    while (H.length) { const [d, u] = pop(); if (u === b) break; if (d > D[u]) continue; for (const e of this.adj[u]) { const c = d + e.s.len * (e.s.w.rank >= 3 ? 1 : big ? 6 : 1.35) * (e.f ? 1 : big ? 5 : 1.4); if (c < D[e.n]) { D[e.n] = c; prev[e.n] = u; push([c, e.n]); } } }
    if (a !== b && prev[b] < 0) return []; const P = [b]; while (P.at(-1) !== a) P.push(prev[P.at(-1)]); return P.reverse();
  }
  dispose() { this.group.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material?.map && !Object.values(this.T).includes(o.material.map)) o.material.map.dispose(); }); }
}
