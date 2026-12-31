// Small shared helpers: geometry builder, painted textures, random numbers.
import * as THREE from 'three';

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const pick = (r, a) => a[Math.floor(r() * a.length)];
const colours = new Map();
export const col = h => { let c = colours.get(h); if (!c) colours.set(h, c = new THREE.Color(h)); return c; };

const M1 = new THREE.Matrix4, M3 = new THREE.Matrix3, V1 = new THREE.Vector3, V2 = new THREE.Vector3, Q1 = new THREE.Quaternion, E1 = new THREE.Euler, lists = new WeakMap;
// the numbers of a shape as one plain list, unpacked once where they are stored small
const plainList = (a, w = a.itemSize) => { if (!a.normalized && !a.isInterleavedBufferAttribute && a.itemSize === w) return a.array; let q = lists.get(a); if (!q) { q = new Float64Array(a.count * w); for (let i = 0; i < a.count; i++) for (let j = 0; j < w; j++) q[i * w + j] = a.getComponent(i, j); lists.set(a, q); } return q; };
// the ball a shape fits in, the same answer as three.js gives but quicker
export function ballOf(g) {
  const a = g.attributes.position; if (!a?.count || a.isInterleavedBufferAttribute || a.normalized) return g.computeBoundingSphere(); const P = a.array, L = a.count * 3; let x0 = Infinity, y0 = x0, z0 = x0, x1 = -x0, y1 = x1, z1 = x1, r = 0;
  for (let i = 0; i < L; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const cx = (x0 + x1) * .5, cy = (y0 + y1) * .5, cz = (z0 + z1) * .5; for (let i = 0; i < L; i += 3) { const x = P[i] - cx, y = P[i + 1] - cy, z = P[i + 2] - cz, d = x * x + y * y + z * z; if (d > r) r = d; }
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), Math.sqrt(r));
}

// Collects coloured boxes, quads and three.js shapes into one mesh.
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  quad(a, b, c, d, n, k, uv = [0, 0, 1, 1]) {
    if (n[1] === 1 && Math.abs(a[1] - c[1]) < .25) { // level and big enough: a person can stand on it
      const x = b[0] - a[0], z = b[2] - a[2], w = Math.hypot(x, z), e = Math.hypot(c[0] - b[0], c[2] - b[2]); if (w >= .7 && e >= .7 && w * e >= 1.2) (this.tops ||= []).push((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, w, e, x / w, z / w); }
    const s = this.p.length / 3; k = k.isColor ? k : col(k);
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]); const x = n[0], y = n[1], z = n[2], r = k.r, g = k.g, l = k.b;
    this.n.push(x, y, z, x, y, z, x, y, z, x, y, z); this.c.push(r, g, l, r, g, l, r, g, l, r, g, l);
    this.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]);
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  // upright wall: centre, outward normal, half width, bottom, top
  wall(x, z, nx, nz, h, y0, y1, k, uv) {
    const tx = nz * h, tz = -nx * h;
    this.quad([x - tx, y0, z - tz], [x + tx, y0, z + tz], [x + tx, y1, z + tz], [x - tx, y1, z - tz], [nx, 0, nz], k, uv);
  }
  flat(x, z, ux, uz, w, d, y, k, uv) {
    const vx = -uz, vz = ux, a = w / 2, b = d / 2, f = (s, t) => [x + ux * s * a + vx * t * b, y, z + uz * s * a + vz * t * b];
    this.quad(f(-1, 1), f(1, 1), f(1, -1), f(-1, -1), [0, 1, 0], k, uv);
  }
  // box standing on y0; ux,uz is the direction of its width
  box(x, y0, z, w, h, d, k, ux = 1, uz = 0, uv) {
    const vx = -uz, vz = ux;
    this.wall(x + vx * d / 2, z + vz * d / 2, vx, vz, w / 2, y0, y0 + h, k, uv); this.wall(x - vx * d / 2, z - vz * d / 2, -vx, -vz, w / 2, y0, y0 + h, k, uv);
    this.wall(x + ux * w / 2, z + uz * w / 2, ux, uz, d / 2, y0, y0 + h, k, uv); this.wall(x - ux * w / 2, z - uz * w / 2, -ux, -uz, d / 2, y0, y0 + h, k, uv);
    this.flat(x, z, ux, uz, w, d, y0 + h, k, uv);
  }
  add(g, k, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    return this.addM(g, k, M1.compose(V1.set(x, y, z), Q1.setFromEuler(E1.set(rx, ry, rz, 'XYZ')), V2.set(sx, sy, sz)));
  }
  addM(g, k, m) {
    if (g === SPH || g === CYL8) { const e = m.elements, q = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[8], e[9], e[10])); if (g === SPH) g = this.lo || q < .075 ? SPH_XS : q < .22 ? SPH_S : SPH; else if (this.lo) g = CYL_S; }
    g.userData.slim = 1; const s = this.p.length / 3, A = g.attributes, count = A.position.count, P = plainList(A.position, 3), N = plainList(A.normal, 3), U = A.uv && plainList(A.uv, 2), K = A.color && plainList(A.color, 3), e = m.elements, f = M3.getNormalMatrix(m).elements; k = k.isColor ? k : col(k);
    // written out in full because it runs a million times while an area loads
    const { p, n, c, u } = this, r = k.r, gr = k.g, b = k.b, e0 = e[0], e1 = e[1], e2 = e[2], e4 = e[4], e5 = e[5], e6 = e[6], e8 = e[8], e9 = e[9], e10 = e[10], ex = e[12], ey = e[13], ez = e[14], f0 = f[0], f1 = f[1], f2 = f[2], f3 = f[3], f4 = f[4], f5 = f[5], f6 = f[6], f7 = f[7], f8 = f[8];
    for (let i = 0, j = 0; i < count; i++, j += 3) {
      let x = P[j], y = P[j + 1], z = P[j + 2]; p.push(e0 * x + e4 * y + e8 * z + ex, e1 * x + e5 * y + e9 * z + ey, e2 * x + e6 * y + e10 * z + ez);
      x = N[j]; y = N[j + 1]; z = N[j + 2]; const a = f0 * x + f3 * y + f6 * z, d = f1 * x + f4 * y + f7 * z, h = f2 * x + f5 * y + f8 * z, l = 1 / (Math.sqrt(a * a + d * d + h * h) || 1); n.push(a * l, d * l, h * l);
      if (K) c.push(r * K[j], gr * K[j + 1], b * K[j + 2]); else c.push(r, gr, b); if (U) u.push(U[i * 2], U[i * 2 + 1]); else u.push(0, 0);
    }
    const I = this.i; if (g.index) { const q = g.index.array; for (let i = 0, l = g.index.count; i < l; i++) I.push(s + q[i]); } else for (let i = 0; i < count; i++) I.push(s + i);
    return this;
  }
  tube(a, b, r, k, seg = 6) {
    if (r < .03) seg = Math.min(seg, 4); if (this.lo) seg = Math.min(seg, 5);
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(r, L, r));
    return this.addM(CYL[seg] || (CYL[seg] = new THREE.CylinderGeometry(1, 1, 1, seg)), k, m);
  }
  // a limb that narrows from r0 at a to r1 at b
  limb(a, b, r0, r1, k, seg = 8) {
    if (this.lo) seg = 5; const q = Math.max(.2, Math.round(r1 / r0 * 20) / 20), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    return this.addM(CYL[seg + '_' + q] ||= new THREE.CylinderGeometry(q, 1, 1, seg), k, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(r0, L, r0)));
  }
  // for things that walk: each corner remembers how far it is from the middle of its own body, and its step
  tag(from, ox = 0, step = 0, f = null) { for (let i = from; i < this.p.length / 3; i++) { this.u[i * 2] = f ? f(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]) : this.p[i * 3] - ox; this.u[i * 2 + 1] = step; } return this; }
  get count() { return this.p.length / 3; }
  get empty() { return !this.i.length && !this.made; }
  // the plain lists go once the shape is made: they are several times its size
  done() {
    if (this.made && !this.p.length) return this.made;
    const g = new THREE.BufferGeometry(), f = a => new THREE.BufferAttribute(new Float32Array(a), 3);
    g.setAttribute('position', f(this.p)); { const n = this.n, q = new Int8Array(n.length / 3 * 4); for (let i = 0, j = 0; i < n.length; i += 3, j += 4) { q[j] = Math.round(n[i] * 127); q[j + 1] = Math.round(n[i + 1] * 127); q[j + 2] = Math.round(n[i + 2] * 127); } g.setAttribute('normal', new THREE.BufferAttribute(q, 4, true)); } g.setAttribute('color', f(this.c));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    if (this.tops) { g.userData.tops = this.tops; this.tops = null; } ballOf(g); this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; return this.made = g;
  }
}
// a closed skin: at(v, t) is the point v of the way up at angle t (0 is the front), shade(v, t) darkens the folds
export function skin(J, n, at, shade) {
  const p = [], c = [], u = [], x = []; for (let j = 0; j <= J; j++) for (let i = 0; i <= n; i++) { const t = (i % n) / n * 6.28318, v = j / J, s = shade ? shade(v, t > 3.14159 ? t - 6.28318 : t) : 1; p.push(...at(v, t > 3.14159 ? t - 6.28318 : t)); c.push(s, s, s); u.push(0, 0); }
  for (let j = 0; j < J; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; x.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(x); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j <= J; j++) { const a = j * (n + 1), b = a + n; for (let k = 0; k < 3; k++) N.array[a * 3 + k] = N.array[b * 3 + k] = (N.array[a * 3 + k] + N.array[b * 3 + k]) / 2; } return g;
}
const CYL = {}, SPH_S = new THREE.SphereGeometry(1, 9, 6), SPH_XS = new THREE.SphereGeometry(1, 6, 4), CYL_S = new THREE.CylinderGeometry(1, 1, 1, 7);
export const SPH = new THREE.SphereGeometry(1, 12, 8), ICO = new THREE.IcosahedronGeometry(1, 1), CONE = new THREE.ConeGeometry(1, 1, 8), CYL8 = new THREE.CylinderGeometry(1, 1, 1, 10);

// Shapes that never change again: smaller numbers, and no second copy kept once the graphics card has them. Phones have little memory.
const gone = function () { this.array = null; };
export function slim(root) {
  root.traverse(o => { const g = o.geometry; if (!o.isMesh || !g || o.material?.isMeshPhongMaterial /* parked vehicles are shared by every area */ || g.userData.slim || !(g.attributes.position?.count > 400) || Object.keys(g.morphAttributes).length) return; g.userData.slim = 1; const A = g.attributes, n = A.position.count, M = o.material; if (A.uv && M?.isMeshLambertMaterial && !M.map && !M.emissiveMap && !Array.isArray(M) && !M.onBeforeCompile.toString().includes('uv')) g.deleteAttribute('uv');
    if (A.normal?.array instanceof Float32Array && !A.normal.isInterleavedBufferAttribute) { const s = A.normal.array, d = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) d[i * 4 + j] = Math.round(clamp(s[i * 3 + j], -1, 1) * 127); g.setAttribute('normal', new THREE.BufferAttribute(d, 4, true)); }
    if (A.color?.array instanceof Float32Array && A.color.itemSize === 3) { const s = A.color.array, d = new Uint16Array(n * 3); let hi = 0; for (let i = 0; i < s.length; i++) if (s[i] > hi) hi = s[i]; if (hi <= 1.001) { for (let i = 0; i < s.length; i++) d[i] = Math.round(clamp(s[i], 0, 1) * 65535); g.setAttribute('color', new THREE.BufferAttribute(d, 3, true)); } }
    if (g.index && n < 65536 && g.index.array instanceof Uint32Array) g.setIndex(new THREE.BufferAttribute(new Uint16Array(g.index.array), 1));
    g.boundingSphere || ballOf(g); for (const a of [...Object.values(g.attributes), g.index]) if (a && !a.isInterleavedBufferAttribute) a.onUpload(gone); });
}
export function paint(w, h, f, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? 8;
  t.wrapS = o.wrapS ?? THREE.RepeatWrapping; t.wrapT = o.wrapT ?? THREE.RepeatWrapping; return t;
}
function speck(g, w, h, n, a, r = rng(7)) { for (let i = 0; i < n; i++) { const v = r() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${r() * a})`; const s = 1 + r() * 2.5; g.fillRect(r() * w, r() * h, s, s); } }

const FONT = "'Baloo Thambi 2',sans-serif";
export function makeTextures() {
  const T = {};
  T.ground = paint(256, 256, (g, w, h) => { g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 260; i++) { const v = 190 + r() * 65 | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 16, 0, 7); g.fill(); } speck(g, w, h, 5000, .16); });
  const road = (marked, tone = marked ? '#5d5a55' : '#736e67') => paint(512, 1024, (g, w, h) => {
    g.fillStyle = tone; g.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 30000; i++) { const v = r() < .5 ? 16 : 212; g.fillStyle = `rgba(${v},${v},${v},${r() * .19})`; const s = .8 + r() * 1.5; g.fillRect(r() * w, r() * h, s, s); }
    // soft old patches and tyre wear, drawn so the ends of the tile meet
    for (let i = 0; i < 12; i++) { const x = r() * w, y = r() * h, q = 50 + r() * 90, a = .03 + r() * .05; for (const o of [-h, 0, h]) { const c = g.createRadialGradient(x, y + o, 4, x, y + o, q); c.addColorStop(0, `rgba(15,15,18,${a})`); c.addColorStop(1, 'rgba(15,15,18,0)'); g.fillStyle = c; g.fillRect(x - q, y + o - q, q * 2, q * 2); } }
    for (const x of [.16, .33, .67, .84]) { const c = g.createLinearGradient(w * (x - .06), 0, w * (x + .06), 0); c.addColorStop(0, 'rgba(0,0,0,0)'); c.addColorStop(.5, 'rgba(0,0,0,.13)'); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fillRect(w * (x - .06), 0, w * .12, h); }
    for (const e of [0, 1]) { const c = g.createLinearGradient(e ? w : 0, 0, e ? w - 26 : 26, 0); c.addColorStop(0, 'rgba(150,128,96,.7)'); c.addColorStop(1, 'rgba(150,128,96,0)'); g.fillStyle = c; g.fillRect(e ? w - 26 : 0, 0, 26, h); }
    if (marked) { g.fillStyle = 'rgba(232,230,218,.82)'; g.fillRect(24, 0, 8, h); g.fillRect(w - 32, 0, 8, h); g.fillRect(w / 2 - 4, 0, 8, h * .5); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(80,80,85,${r() * .5})`; const x = [28, w - 28, w / 2][i % 3]; g.fillRect(x - 4 + r() * 8, r() * h, 1 + r() * 2, 1 + r() * 4); } g.globalCompositeOperation = 'source-over'; }
  });
  T.roadA = road(true); T.roadB = road(false);
  T.tar = paint(512, 512, (g, w, h) => { g.fillStyle = '#595651'; g.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 13000; i++) { const v = r() < .5 ? 18 : 205; g.fillStyle = `rgba(${v},${v},${v},${r() * .13})`; const s = .8 + r() * 1.3; g.fillRect(r() * w, r() * h, s, s); } });
  // rain streaks, damp patches and dust for every wall, laid over the paint in world size (6 m wide, 7 m tall)
  T.grime = paint(256, 512, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); const r = rng(29), all = (x, y, q, f) => { for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) if (x + ox > -q && x + ox < w + q && y + oy > -q * 6 && y + oy < h + q) f(x + ox, y + oy); };
    for (let i = 0; i < 46; i++) { const q = 12 + r() * 40, a = .05 + r() * .1, x = r() * w, y = r() * h, dust = r() < .4; all(x, y, q, (X, Y) => { const c = g.createRadialGradient(X, Y, 1, X, Y, q); c.addColorStop(0, dust ? `rgba(168,132,88,${a})` : `rgba(58,60,46,${a})`); c.addColorStop(1, 'rgba(90,85,65,0)'); g.fillStyle = c; g.fillRect(X - q, Y - q, q * 2, q * 2); }); }
    for (let i = 0; i < 90; i++) { const L = 40 + r() * 170, b = 1 + r() * r() * 9, a = .06 + r() * .2, x = r() * w, y = r() * h; all(x, y, L, (X, Y) => { const c = g.createLinearGradient(0, Y, 0, Y + L); c.addColorStop(0, 'rgba(38,40,32,0)'); c.addColorStop(.06, `rgba(38,40,32,${a})`); c.addColorStop(.5, `rgba(48,50,38,${a * .5})`); c.addColorStop(1, 'rgba(60,58,45,0)'); g.fillStyle = c; g.fillRect(X, Y, b, L); }); }
    speck(g, w, h, 5200, .07);
  });
  T.leaf = paint(256, 256, (g, w, h) => { g.fillStyle = '#8f9a80'; g.fillRect(0, 0, w, h); const r = rng(17); for (let i = 0; i < 1500; i++) { const v = 120 + i / 1500 * 135 | 0, x = r() * w, y = r() * h, a = r() * 3.14, s = 5 + r() * 6; g.fillStyle = `rgb(${v},${v},${v * .9 | 0})`; for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { if (x + ox < -12 || x + ox > w + 12 || y + oy < -12 || y + oy > h + 12) continue; g.beginPath(); g.ellipse(x + ox, y + oy, s, s * .42, a, 0, 7); g.fill(); } } });
  // Facades: eight rows, each row one storey tall and four bays wide.
  const R = 128, rows = 8, glow = document.createElement('canvas'); glow.width = 512; glow.height = R * rows; const e = glow.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, 512, R * rows);
  T.facade = paint(1024, R * rows * 2, g => { g.scale(2, 2);
    g.fillStyle = '#fff'; g.fillRect(0, 0, 512, R * rows); const r = rng(11);
    const win = (x, y, w, h, frame = '#6b4a33') => {
      // stains below the sill, frame, glass with curtain, bars, one shutter open against the wall
      const s = g.createLinearGradient(0, y + h, 0, y + h + 34); s.addColorStop(0, 'rgba(60,50,35,.2)'); s.addColorStop(1, 'rgba(60,50,35,0)'); g.fillStyle = s; for (const u of [-3, w * .3, w - 5]) g.fillRect(x + u, y + h + 6, 6 + r() * 7, 34);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 5, y - 6, w + 13, h + 13); g.fillStyle = frame; g.fillRect(x - 5, y - 5, w + 10, h + 10); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x - 5, y - 5, w + 10, 1.5); g.fillRect(x - 5, y - 5, 1.5, h + 10); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#10171c'); q.addColorStop(1, '#33434c'); g.fillStyle = q; g.fillRect(x, y, w, h);
      if (r() < .6) { const c = ['#a8443c', '#4f7f8f', '#c9a25a', '#5d7a4a', '#8a5a80'][r() * 5 | 0]; g.globalAlpha = .75; for (let i = 0; i < 5; i++) { g.fillStyle = c; g.fillRect(x + i * w * .09, y, w * .08, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + i * w * .09 + w * .055, y, w * .025, h); } g.globalAlpha = 1; } g.fillStyle = 'rgba(200,225,235,.2)'; g.beginPath(); g.moveTo(x + w * .5, y); g.lineTo(x + w * .9, y); g.lineTo(x + w * .55, y + h); g.lineTo(x + w * .15, y + h); g.fill();
      g.fillStyle = frame; g.fillRect(x + w / 2 - 1.5, y, 3, h); for (let i = 1; i < 9; i++) { g.fillStyle = '#c9c4b5'; g.fillRect(x + w * i / 9 - .6, y, 1.2, h); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + w * i / 9 + .6, y, .7, h); } g.fillStyle = '#c9c4b5'; for (const v of [.33, .66]) g.fillRect(x, y + h * v, w, 1.4); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - 8, y + h + 9, w + 16, 3); g.fillStyle = '#efe9da'; g.fillRect(x - 8, y + h + 5, w + 16, 5);
      if (r() < .6) { e.fillStyle = r() < .7 ? '#ffcf7a' : '#cfe6ff'; e.fillRect(x, y, w, h); } };
    // plaster: blotches and hairline cracks, so a wall is never one flat colour
    for (let i = 0; i < 900; i++) { const x = r() * 512, y = r() * 7 * R, a = 6 + r() * 26; g.fillStyle = r() < .6 ? `rgba(70,60,40,${.012 + r() * .022})` : `rgba(255,255,255,${.05 + r() * .1})`; g.beginPath(); g.ellipse(x, y, a, a * (.3 + r() * .6), r() * 3, 0, 7); g.fill(); } g.strokeStyle = 'rgba(60,50,40,.13)'; g.lineWidth = .6; for (let i = 0; i < 34; i++) { let x = r() * 512, y = r() * 7 * R; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += (r() - .5) * 14, y += r() * 11); g.stroke(); }
    for (let row = 0; row < rows; row++) {
      const y = row * R; g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, y + R - 5, 512, 5); for (let i = 0; i < 22; i++) { const L = 25 + r() * 70, q = g.createLinearGradient(0, y, 0, y + L); q.addColorStop(0, `rgba(50,45,35,${.05 + r() * .1})`); q.addColorStop(1, 'rgba(50,45,35,0)'); g.fillStyle = q; g.fillRect(r() * 512, y, 2 + r() * 9, L); }
      for (let b = 0; b < 4; b++) {
        const x = b * 128;
        if (row === 0) win(x + 36, y + 40, 56, 52);
        if (row === 1) { if (b % 2) win(x + 40, y + 34, 48, 50, '#355e7a'); else { g.fillStyle = '#5a3b28'; g.fillRect(x + 44, y + 24, 40, 92); g.fillStyle = '#26333c'; g.fillRect(x + 50, y + 30, 28, 40); } g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y + 84, 128, 4); g.strokeStyle = '#7d7468'; g.lineWidth = 3; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(x + i * 13 + 5, y + 86); g.lineTo(x + i * 13 + 5, y + 122); g.stroke(); } }
        if (row === 2) {
          const q = g.createLinearGradient(0, y + 22, 0, y + 124); q.addColorStop(0, '#6b4a2c'); q.addColorStop(.5, '#33241b'); q.addColorStop(1, '#1d1512'); g.fillStyle = q; g.fillRect(x + 6, y + 22, 116, 102); e.fillStyle = '#d9a85c'; e.fillRect(x + 6, y + 22, 116, 70);
          if (b === 0) { for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) { g.fillStyle = ['#d8443a', '#e9b83a', '#3b86b5', '#58a05c', '#efe9da'][(i + (r() * 2 | 0)) % 5]; g.fillRect(x + 12 + i * 9, y + 26 + j * 9, 7, 7.5); } }
          if (b === 1) for (let i = 0; i < 8; i++) { g.fillStyle = ['#a8325a', '#d98a2b', '#2d6f8f', '#6b8f3a', '#7a4a8f', '#c94f3a', '#e0c26a', '#3f8f86'][i]; g.fillRect(x + 12 + i * 13.5, y + 28, 11, 52 + r() * 14); g.fillStyle = 'rgba(255,220,120,.6)'; g.fillRect(x + 12 + i * 13.5, y + 72, 11, 3); }
          if (b === 2) { for (let j = 0; j < 3; j++) { g.fillStyle = '#8f6a45'; g.fillRect(x + 12, y + 46 + j * 17, 104, 2); for (let i = 0; i < 13; i++) { g.fillStyle = ['#d9d2c0', '#b56a3a', '#8fb0b8', '#c9a13a'][r() * 4 | 0]; const h = 7 + r() * 7; g.fillRect(x + 14 + i * 7.8, y + 46 + j * 17 - h, 5.5, h); } } }
          if (b === 3) { { const X = x + 44, Y = y + 60, E = (c, a, b, w, h) => { g.fillStyle = c; g.beginPath(); g.ellipse(X + a, Y + b, w, h, 0, 0, 7); g.fill(); }; g.fillStyle = '#6f4630'; g.fillRect(X - 3, Y + 6, 6, 6); g.fillStyle = '#e9e4d6'; g.beginPath(); g.roundRect(X - 13, Y + 10, 26, 28, 5); g.fill(); g.strokeStyle = '#c4bca9'; g.lineWidth = .7; g.beginPath(); g.moveTo(X, Y + 12); g.lineTo(X, Y + 36); g.moveTo(X - 4, Y + 10); g.lineTo(X, Y + 14); g.lineTo(X + 4, Y + 10); g.stroke(); E('#1a1412', 0, -2.4, 7.5, 7.6); E('#754a32', -7, .8, 1.3, 2); E('#754a32', 7, .8, 1.3, 2); E('#8a5a3e', 0, .6, 6.7, 8.3); E('#1a1412', 0, -6.3, 6, 2.6); for (const s of [1, -1]) { E('#f6f0e6', s * 2.7, -.3, 1.5, .85); E('#1c100b', s * 2.7, -.3, .75, .8); g.fillStyle = '#1a1210'; g.fillRect(X + s * 2.7 - 1.7, Y - 2.4, 3.4, .7); } E('#744832', 0, 2.2, 1.2, 1); g.fillStyle = '#17100e'; g.beginPath(); g.ellipse(X, Y + 4.2, 3.1, 1, 0, 3.14, 6.29); g.fill(); E('#8c4338', 0, 5.1, 1.8, .6); g.fillStyle = '#f2ece0'; g.fillRect(X - 2.2, Y - 4.6, 4.4, .7); } g.fillStyle = '#d9a43a'; g.fillRect(x + 78, y + 50, 26, 3); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#e8c23a' : '#7fa63a'; g.beginPath(); g.ellipse(x + 80 + i * 3, y + 60 + (i % 3) * 5, 3, 8, .3, 0, 7); g.fill(); } }
          g.fillStyle = ['#a07045', '#cfd3d6', '#8f5a34', '#b9a27c'][b]; g.fillRect(x + 8, y + 96, 78, 28); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 8, y + 96, 78, 4);
        }
        if (row === 3) { const k = ['#3f7ea6', '#8c9299', '#4c8c66', '#a4533b'][b]; g.fillStyle = k; g.fillRect(x + 8, y + 22, 112, 102); g.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < 17; i++) g.fillRect(x + 8, y + 24 + i * 6, 112, 2); }
        if (row === 5) { win(x + 38, y + 42, 50, 46); g.fillStyle = '#b5452f'; g.fillRect(x, y + 112, 128, 12); }
        if (row === 6) { g.fillStyle = '#2f5870'; g.fillRect(x + 4, y + 12, 120, 104); g.fillStyle = 'rgba(200,230,245,.4)'; g.fillRect(x + 4, y + 12, 60, 50); g.fillStyle = '#d5dade'; g.fillRect(x + 62, y + 12, 4, 104); g.fillRect(x + 4, y + 62, 120, 4); if (b !== 2) { e.fillStyle = '#d8ecff'; e.fillRect(x + 4, y + 12, 120, 50); } }
      }
    }
    g.fillStyle = '#fff'; g.fillRect(14, 4 * R + 62, 26, 26); // the plain patch that untextured parts use
    // temple wall stripes
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#fff' : '#c8372b'; g.fillRect(i * 32, 7 * R, 32, R); }
  });
  T.glow = new THREE.CanvasTexture(glow); T.glow.colorSpace = THREE.SRGBColorSpace; T.glow.wrapS = THREE.RepeatWrapping;
  // Shop boards: typical trades, not real businesses.
  const S = [['முருகன் டீ ஸ்டால்', 'TEA · COFFEE'], ['அன்னபூரணி மெஸ்', 'MEALS READY'], ['ஸ்ரீ துணிக்கடை', 'TEXTILES'], ['மீனாட்சி ஜுவல்லர்ஸ்', 'GOLD & SILVER'], ['வைகை மெடிக்கல்ஸ்', 'MEDICALS'], ['தேனி பேக்கரி', 'BAKERY · SWEETS'], ['மொபைல் வேர்ல்ட்', 'MOBILES'], ['செல்வம் ஸ்டோர்ஸ்', 'PROVISIONS'], ['ஏலக்காய் மண்டி', 'CARDAMOM'], ['பரோட்டா கடை', 'PAROTTA STALL'], ['ஜிகர்தண்டா', 'JIGARTHANDA'], ['பழக்கடை', 'FRUITS'], ['சலூன்', 'SALOON'], ['டூ வீலர் சர்வீஸ்', 'BIKE SERVICE'], ['புத்தகக் கடை', 'BOOKS'], ['ஹார்டுவேர்ஸ்', 'HARDWARES'], ['பூக்கடை', 'FLOWERS'], ['ஜெராக்ஸ்', 'XEROX · PRINT'], ['சைக்கிள் மார்ட்', 'CYCLE MART'], ['ஆப்டிகல்ஸ்', 'OPTICALS'], ['ஸ்டுடியோ', 'PHOTO STUDIO'], ['பாத்திரக் கடை', 'VESSELS'], ['தேங்காய் மண்டி', 'COCONUTS'], ['பட்டு மாளிகை', 'SILKS']];
  const K = [['#c8102e', '#fff'], ['#ffc21a', '#7a0f1c'], ['#0b5fa5', '#fff'], ['#fff', '#c8102e'], ['#1d7a46', '#fff'], ['#6b1d6b', '#ffd94a']];
  T.signs = paint(1024, 1024, g => { S.forEach(([a, b], i) => { const x = i % 3 * 341, y = (i / 3 | 0) * 128, [bg, fg] = K[(i * 5 + (i / 3 | 0)) % 6]; g.fillStyle = bg; g.fillRect(x, y, 341, 128); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(x + 7, y + 7, 327, 114); g.fillStyle = fg; g.textAlign = 'center'; g.font = `800 46px ${FONT}`; g.fillText(a, x + 170, y + 66, 306); g.font = `700 30px ${FONT}`; g.fillText(b, x + 170, y + 105, 300); }); }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
  T.signUV = i => { const c = i % 3, r = (i / 3 | 0) % 8; return [c * 341 / 1024, 1 - (r + 1) / 8, (c + 1) * 341 / 1024, 1 - r / 8]; };
  T.signCount = S.length;
  T.rail = paint(128, 128, (g, w, h) => { g.fillStyle = '#8b8178'; g.fillRect(0, 0, w, h); speck(g, w, h, 2500, .3); g.fillStyle = '#4c4038'; for (let i = 0; i < 4; i++) g.fillRect(18, i * 32 + 8, 92, 12); g.fillStyle = '#c9c4bd'; g.fillRect(36, 0, 6, h); g.fillRect(86, 0, 6, h); });
  return T;
}
// A name board drawn on a canvas.
// both faces of a board in one piece, so the graphics card is asked only once
const twoSided = (w, h, one) => { const g = new THREE.BufferGeometry, a = w / 2, b = h / 2, P = [-a, b, 0, a, b, 0, -a, -b, 0, a, -b, 0], N = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], U = [0, 1, 1, 1, 0, 0, 1, 0], I = [0, 2, 1, 2, 3, 1]; if (!one) { P.push(a, b, -.12, -a, b, -.12, a, -b, -.12, -a, -b, -.12); N.push(0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1); U.push(...U); I.push(4, 6, 5, 6, 7, 5); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; };
// Tamil boards always carry English too. en() gives the English for a board, or null if it does not know every word of it
const EN = Object.fromEntries(`தேனி|THENI
போடி|BODI
பெரியகுளம்|PERIYAKULAM
கம்பம்|CUMBUM
ஆண்டிபட்டி|ANDIPATTI
வீரபாண்டி|VEERAPANDI
சின்னமனூர்|CHINNAMANUR
அல்லிநகரம்|ALLINAGARAM
உத்தமபாளையம்|UTHAMAPALAYAM
மதுரை|MADURAI
திண்டுக்கல்|DINDIGUL
குமுளி|KUMILY
திருச்சி|TRICHY
மூணாறு|MUNNAR
சென்னை|CHENNAI
வத்தலகுண்டு|BATLAGUNDU
கோயம்புத்தூர்|COIMBATORE
போடிமெட்டு|BODIMETTU
பழனி|PALANI
தேவாரம்|THEVARAM
ராஜபாளையம்|RAJAPALAYAM
சின்னக்கானல்|CHINNAKANAL
சுருளி|SURULI FALLS
கானாவிலக்கு|KANAVILAKKU
ஊஞ்சாம்பட்டி|UNJAMPATTI
என்.ஆர்.டி நகர்|NRT NAGAR
பழனிசெட்டிபட்டி|PALANICHETTIPATTI
ரயில் நிலையம்|RAILWAY STATION
வைகை அணை|VAIGAI DAM
தேக்கடி|THEKKADY
தேக்கடி படகு சவாரி|THEKKADY BOATING
முல்லைப் பெரியாறு|MULLAI PERIYAR
யானைக் கரை|ELEPHANT BANK
லேக் பேலஸ்|LAKE PALACE
சூடான கடலை|HOT PEANUTS
சுண்டல்|SUNDAL
செல் பாயிண்ட்|CELL POINT
ஜூஸ் கடை|JUICE SHOP
டீ|TEA
காபி|COFFEE
வடை|VADAI
டீ கடை|TEA SHOP
பழக்கடை|FRUIT SHOP
புத்தகக் கடை|BOOK SHOP
பூக்கடை|FLOWER SHOP
பெட்டிக் கடை|PETTY SHOP
பேக்கரி|BAKERY
ஸ்வீட்ஸ்|SWEETS
மருந்தகம்|MEDICALS
உணவகம்|RESTAURANT
வகுப்பு|CLASS
மேரி மாதா பள்ளிகள்|MARY MATHA SCHOOLS
தேனி மேலப்பேட்டை மெட்ரிக் பள்ளி|THENI MELAPETTAI MATRIC SCHOOL
நாடார் சரஸ்வதி ஆண்கள் பள்ளி|NADAR SARASWATHI BOYS SCHOOL
நாடார் சரஸ்வதி பெண்கள் பள்ளி|NADAR SARASWATHI GIRLS SCHOOL
நாடார் சரஸ்வதி கலைக் கல்லூரி|NADAR SARASWATHI ARTS COLLEGE
நாடார் சரஸ்வதி பப்ளிக் ஸ்கூல்|NADAR SARASWATHI PUBLIC SCHOOL
நாடார் சரஸ்வதி பொறியியல் கல்லூரி|NADAR SARASWATHI ENGINEERING COLLEGE
நாடார் சரசுவதி ஆண்கள் மேல்நிலைப்பள்ளி, தேனி|NADAR SARASWATHI BOYS HR. SEC. SCHOOL, THENI
நாடார் சரசுவதி ஆண்கள் மேல்நிலைப் பள்ளி|NADAR SARASWATHI BOYS HR. SEC. SCHOOL`.split(/\r?\n/).map(l => l.split('|')));
const TA = /[\u0b80-\u0bff]/; export function en(s) { const n = s.match(/^\s*\d+\s+/)?.[0] || '', t = s.slice(n.length).trim(); if (EN[t]) return EN[t]; const c = t.match(/^(\D+?)\s+(\d+)$/); if (c && EN[c[1]]) return EN[c[1]] + ' ' + c[2]; const p = t.split(/\s+([–·])\s+/); if (p.length < 3) return null; const o = p.map((q, i) => i % 2 ? q : EN[q.trim()]); return o.every(Boolean) ? o.join(' ') : null; }
// the lines of a board, with the English added where there was only Tamil
export function both(lines) { if (!lines.some(s => TA.test(s)) || lines.some(s => /[A-Za-z]{3}/.test(s))) return lines; const e = lines.map(en).filter(Boolean); return e.length ? [...lines, e.join(' ')] : lines; }
const none = () => { };
// a plain picture that stands in until a board has its own
export const BLANK = (() => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = '#d8cdb8'; g.fillRect(0, 0, 4, 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
export function board(lines, { one = false, w = 8, h = 2, bg = '#0a6b3d', fg = '#fff', edge = '#fff' } = {}) {
  lines = both(lines); const k = Math.min(128, 1024 / w), t = () => paint(Math.round(w * k), Math.round(h * k), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = edge; g.lineWidth = H * .03; g.strokeRect(H * .05, H * .05, W - H * .1, H * .9); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = lines.length; lines.forEach((s, i) => { g.font = `800 ${H * .74 / n}px ${FONT}`; g.fillText(s, W / 2, H * (.12 + .76 * (i + .56) / n), W * .9); }); });
  const M = new THREE.MeshLambertMaterial({ map: BLANK, emissive: 0xffffff, emissiveMap: BLANK, emissiveIntensity: .12, side: THREE.FrontSide }), m = new THREE.Mesh(twoSided(w, h, one), M);
  // the words are painted the first time the board is on the screen, not while the area loads
  m.onBeforeRender = () => { m.onBeforeRender = none; M.map = M.emissiveMap = t(); }; return m;
}
