// The wild elephants of Periyar: one smooth body melted together from muscles and bones, with a skeleton inside, wrinkled skin, red dust and pink speckles.
// Everything is worked out here from measurements of Asian elephants; there is no model file. They face +z with the feet at y = 0; a grown cow is 2.5 m tall.
import * as THREE from 'three';
import { clamp, lerp, smooth, rng } from './kit.js';

/* ---------- the skeleton: [name, parent, x, y, z] in the standing pose ---------- */
const TJ = [[1.95, 1.9], [1.7, 2.05], [1.45, 2.1], [1.21, 2.1], [.98, 2.1], [.76, 2.1], [.55, 2.1], [.36, 2.1], [.18, 2.1], [.05, 2.1]], TR = [.215, .172, .145, .125, .108, .095, .084, .075, .068, .062];
const BONES = [['body', -1, 0, 1.6, -.2], ['neck', 0, 0, 1.9, .95], ['head', 1, 0, 1.98, 1.36], ...TJ.slice(0, 9).map(([y, z], i) => ['t' + i, i ? 2 + i : 2, 0, y, z]),
  ['fuL', 0, .36, 1.5, .66], ['flL', 12, .36, .98, .64], ['ffL', 13, .36, .44, .68], ['huL', 0, .33, 1.4, -.9], ['hlL', 15, .34, .84, -.76], ['hfL', 16, .34, .32, -.98],
  ['fuR', 0, -.36, 1.5, .66], ['flR', 18, -.36, .98, .64], ['ffR', 19, -.36, .44, .68], ['huR', 0, -.33, 1.4, -.9], ['hlR', 21, -.34, .84, -.76], ['hfR', 22, -.34, .32, -.98],
  ['eL', 2, .34, 2.16, 1.44], ['eR', 2, -.34, 2.16, 1.44], ['q0', 0, 0, 2.02, -1.5], ['q1', 26, 0, 1.68, -1.6], ['q2', 27, 0, 1.3, -1.6], ['q3', 28, 0, .95, -1.6]];
const ID = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

/* ---------- the flesh: balls stretched to size, and limbs that taper; the left half only, the right is its mirror ---------- */
const E = (b, k, x, y, z, rx, ry, rz) => ({ b: ID[b], k, x, y, z, rx, ry, rz }), C = (b, k, a, c, ra, rb) => ({ b: ID[b], k, a, d: [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l: (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2 + (c[2] - a[2]) ** 2, ra, rb });
const BODY = [E('body', 0, 0, 1.71, -.28, .64, .73, 1.04), E('body', .22, 0, 1.7, .55, .48, .64, .55), E('body', .24, 0, 1.6, -1.0, .5, .6, .52), C('body', .3, [0, 2.17, .8], [0, 2.27, .1], .12, .16), C('body', .3, [0, 2.27, .1], [0, 2.22, -.7], .16, .17), C('body', .3, [0, 2.22, -.7], [0, 1.98, -1.25], .17, .12), E('body', .16, .2, 1.18, -.35, .38, .26, .7),
  E('fuL', .14, .37, 1.5, .64, .23, .52, .3), C('fuL', .1, [.37, 1.35, .67], [.36, .98, .64], .225, .185), C('flL', .08, [.36, .98, .64], [.36, .5, .68], .178, .14), C('ffL', .06, [.36, .46, .68], [.36, .14, .71], .138, .158), E('ffL', .05, .36, .09, .74, .178, .13, .195),
  E('huL', .16, .33, 1.42, -.92, .26, .56, .42), C('huL', .1, [.34, 1.2, -.88], [.34, .84, -.76], .27, .185), C('hlL', .08, [.34, .84, -.76], [.34, .4, -.97], .172, .122), C('hfL', .06, [.34, .36, -.98], [.34, .13, -.95], .122, .142), E('hfL', .05, .34, .085, -.92, .16, .12, .182),
  C('neck', .2, [0, 1.84, .85], [0, 1.96, 1.38], .47, .37), C('neck', .16, [0, 1.6, .95], [0, 1.72, 1.45], .3, .2)];
const HEAD = [E('head', 0, 0, 2.08, 1.55, .35, .4, .38), E('head', .1, .155, 2.36, 1.5, .195, .22, .25), E('head', .12, 0, 2.12, 1.76, .23, .34, .2), E('head', .12, .2, 1.84, 1.6, .16, .25, .24), C('head', .1, [0, 1.72, 1.56], [0, 1.5, 1.76], .17, .066), C('head', .09, [.14, 1.96, 1.8], [.165, 1.7, 1.94], .115, .078), E('head', .05, .275, 2.03, 1.8, .055, .06, .075), C('head', .06, [.27, 2.14, 1.66], [.25, 2.12, 1.84], .05, .045), C('head', .1, [.24, 1.84, 1.46], [.3, 1.9, 1.7], .1, .06)];
const TRUNK = TJ.slice(0, 9).map(([y, z], i) => C('t' + i, .05, [0, y, z], [0, ...TJ[i + 1]], TR[i], TR[i + 1])); TRUNK.push(C('t8', .02, [0, .08, 2.15], [0, .015, 2.185], .03, .018));
const smin = (a, b, k) => { if (!(k > 0)) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const part = (q, x, y, z) => { if (q.a) { const u = x - q.a[0], v = y - q.a[1], w = z - q.a[2], t = clamp((u * q.d[0] + v * q.d[1] + w * q.d[2]) / q.l, 0, 1); return Math.sqrt((u - q.d[0] * t) ** 2 + (v - q.d[1] * t) ** 2 + (w - q.d[2] * t) ** 2) - (q.ra + (q.rb - q.ra) * t); } const u = (x - q.x) / q.rx, v = (y - q.y) / q.ry, w = (z - q.z) / q.rz, a = Math.sqrt(u * u + v * v + w * w), b = Math.sqrt((u / q.rx) ** 2 + (v / q.ry) ** 2 + (w / q.rz) ** 2); return b < 1e-6 ? -Math.min(q.rx, q.ry, q.rz) : a * (a - 1) / b; };
const all = (L, x, y, z) => { let d = 9; for (const q of L) d = smin(d, part(q, x, y, z), q.k); return d; };
// how far a point is from the skin; below zero is inside
function flesh(x, y, z) {
  x = Math.abs(x); let d = 9; if (z < 1.95) d = all(BODY, x, y, z); if (z > .9) { d = smin(d, all(HEAD, x, y, z), .15); d = smin(d, all(TRUNK, x, y, z), lerp(.015, .15, smooth((y - 1.62) / .28))); }
  if (z > 1.4) { const h = Math.hypot(x - .37, (y - 2.2) * .8, z - 1.72) - .1; const k = .09, m = Math.max(k - Math.abs(d + h), 0) / k; d = Math.max(d, -h) + m * m * k * .25; }
  d += .006 * Math.sin(y * 11 + z * 4) * Math.sin(z * 9 - x * 6) + (z < 1 && y > .9 ? .007 * Math.sin(z * 17 + y * 5) * smooth((1.75 - y) * 2) : 0); return Math.max(d, .004 - y);
}
/* ---------- the skin: a net drawn tight over the flesh ---------- */
function net(h) {
  const nx = Math.ceil(.86 / h), X = nx * 2 + 1, Y = Math.ceil(2.78 / h) + 2, Z = Math.ceil(3.95 / h) + 2, y0 = -h * 1.5, z0 = -1.66, V = new Float32Array(X * Y * Z).fill(9), id = (i, j, k) => i + X * (j + Y * k), B = 5;
  for (let k = 0; k < Z; k += B) for (let j = 0; j < Y; j += B) for (let i = nx; i < X; i += B) { const c = flesh((i - nx + B / 2) * h, y0 + (j + B / 2) * h, z0 + (k + B / 2) * h), far = Math.abs(c) > B * h * 1.35 + .05; for (let c3 = k; c3 < Math.min(Z, k + B); c3++) for (let b = j; b < Math.min(Y, j + B); b++) for (let a = i; a < Math.min(X, i + B); a++) { const v = far ? c : flesh((a - nx) * h, y0 + b * h, z0 + c3 * h); V[id(a, b, c3)] = v; V[id(2 * nx - a, b, c3)] = v; } }
  const P = [], I = [], M = [], at = new Int32Array(X * Y * Z).fill(-1), D = [1, X, X * Y];
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    const o = id(i, j, k); let m = 0; for (let c = 0; c < 8; c++) if (V[o + (c & 1) + (c >> 1 & 1) * D[1] + (c >> 2) * D[2]] < 0) m |= 1 << c; if (!m || m === 255) continue; let n = 0, sx = 0, sy = 0, sz = 0;
    for (let c = 0; c < 8; c++) for (let a = 0; a < 3; a++) { if (c >> a & 1) continue; const e = c | 1 << a; if ((m >> c & 1) === (m >> e & 1)) continue; const va = V[o + (c & 1) + (c >> 1 & 1) * D[1] + (c >> 2) * D[2]], vb = V[o + (e & 1) + (e >> 1 & 1) * D[1] + (e >> 2) * D[2]], t = va / (va - vb); sx += (c & 1) + (a === 0 ? t : 0); sy += (c >> 1 & 1) + (a === 1 ? t : 0); sz += (c >> 2) + (a === 2 ? t : 0); n++; }
    at[o] = P.length / 3; M.push(id(X - 2 - i, j, k)); P.push((i - nx + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h);
    for (let a = 0; a < 3; a++) { if (V[o] < 0 === V[o + D[a]] < 0) continue; const u = (a + 1) % 3, w = (a + 2) % 3, g = [i, j, k]; if (!g[u] || !g[w]) continue; const p = at[o], q = at[o - D[u]], r = at[o - D[u] - D[w]], s = at[o - D[w]]; if (V[o] < 0) I.push(p, q, r, p, r, s); else I.push(p, r, q, p, s, r); }
  } return { P, I, M: M.map(o => at[o]) };
}
let made = {};
function shape(h, tusk) {
  const key = h + (tusk ? 't' : ''); if (made[key]) return made[key]; const { P, I, M } = made['n' + h] ||= net(h), pos = [...P], idx = [...I], nor = [], col = [], si = [], sw = [], wr = [], n = P.length / 3, prims = [...BODY, ...HEAD, ...TRUNK], best = new Float32Array(BONES.length);
  if (!made['v' + h]) { const N = [], K = [], SI = [], SW = [], WR = []; made['v' + h] = { N, K, SI, SW, WR };
    // the right half is worked out; the left half is its mirror
    const right = []; for (let v = 0; v < n; v++) if (P[v * 3] >= 0 || M[v] < 0) right.push(v); const slot = new Int32Array(n);
    for (const v of right) { slot[v] = WR.length / 2;
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], e = .012; let a = flesh(x + e, y, z) - flesh(x - e, y, z), b = flesh(x, y + e, z) - flesh(x, y - e, z), c = flesh(x, y, z + e) - flesh(x, y, z - e); const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l; N.push(a, b, c);
      // the light that reaches into the folds, under the belly and between the legs
      const ao = clamp(.32 + .4 * flesh(x + a * .12, y + b * .12, z + c * .12) / .12 + .38 * flesh(x + a * .42, y + b * .42, z + c * .42) / .42, .25, 1); K.push(ao, ao, ao);
      best.fill(9); for (const q of prims) best[q.b] = Math.min(best[q.b], part(q, Math.abs(x), y, z)); const L = [...best].map((d, i) => [d, i]).sort((p, q) => p[0] - q[0]).slice(0, 4), g = y > 1.2 && z < 1 ? .075 : .038, w = L.map(([d]) => Math.exp(-(d - L[0][0]) / g)), s = w.reduce((p, q) => p + q, 0); for (let i = 0; i < 4; i++) { let k = L[i][1]; if (x < 0 && k >= 12 && k <= 17) k += 6; SI.push(k); SW.push(w[i] / s); }
      const tr = z > 1.86 ? 1 : 0, knee = Math.max(...[[.98, .64], [.46, .68]].map(q => Math.exp(-(((y - q[0]) / .13) ** 2)) * (z > 0 && z < 1.2 ? 1 : 0)), ...[[.84, -.76], [.34, -.98]].map(q => Math.exp(-(((y - q[0]) / .12) ** 2)) * (z < 0 ? 1 : 0))); WR.push(tr ? smooth((c + .1) * 1.2) * (.45 + .4 * smooth((y - .3) / 1.2)) : z > 1.62 && y > 1.9 ? .3 * smooth((c - .2) * 2) : z > 1.2 && y < 1.75 ? .3 : 0, tr ? 1 : knee * .8);
    }
    const all = [N, K, SI, SW, WR].map(a => a.slice()), size = [3, 3, 4, 4, 2]; [N, K, SI, SW, WR].forEach((a, i) => { a.length = 0; for (let v = 0; v < n; v++) { const own = P[v * 3] >= 0 || M[v] < 0, o = slot[own ? v : M[v]] * size[i]; for (let c = 0; c < size[i]; c++) { let q = all[i][o + c]; if (!own && i === 0 && c === 0) q = -q; if (!own && i === 2 && q >= 12 && q <= 17) q += 6; a.push(q); } } }); }
  { const q = made['v' + h]; nor.push(...q.N); col.push(...q.K); si.push(...q.SI); sw.push(...q.SW); wr.push(...q.WR); }
  // small parts that ride on one or two bones
  const put = (p, m, k, L, w = [0, 0]) => { pos.push(...p); nor.push(...m); col.push(...k); for (let i = 0; i < 4; i++) { si.push(L[i]?.[0] ?? 0); sw.push(L[i]?.[1] ?? 0); } wr.push(...w); return pos.length / 3 - 1; };
  const ball = (x, y, z, rx, ry, rz, k, b, a = 8, c = 5, cut = 0) => { const s = pos.length / 3; for (let j = 0; j <= c; j++) for (let i = 0; i <= a; i++) { const u = i / a * 6.2832, v = j / c * Math.PI, m = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)]; put([x + m[0] * rx, y + m[1] * ry, z + m[2] * rz], m, k, [[b, 1]], [-1, 0]); } for (let j = 0; j < c; j++) for (let i = 0; i < a; i++) { const p = s + j * (a + 1) + i; idx.push(p, p + 1, p + a + 1, p + 1, p + a + 2, p + a + 1); } };
  const rope = (L, a, k, bones, w) => { const s = pos.length / 3; L.forEach(([x, y, z, r], j) => { const p = L[Math.max(0, j - 1)], q = L[Math.min(L.length - 1, j + 1)], d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), u = new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), v = d.clone().cross(u); for (let i = 0; i <= a; i++) { const t = i / a * 6.2832, m = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t)); put([x + m.x * r, y + m.y * r, z + m.z * r], m.toArray(), k(j / (L.length - 1)), bones(j / (L.length - 1)), w); } }); for (let j = 0; j + 1 < L.length; j++) for (let i = 0; i < a; i++) { const p = s + j * (a + 1) + i; idx.push(p, p + a + 1, p + 1, p + 1, p + a + 1, p + a + 2); } };
  for (const e of [1, -1]) {
    const S = e > 0 ? 'L' : 'R'; ball(e * .302, 2.03, 1.83, .03, .03, .036, [.07, .042, .024], ID.head); ball(e * .335, 2.045, 1.85, .006, .006, .006, [2.2, 2.2, 2.2], ID.head, 5, 3);
    for (let i = -2; i <= 2; i++) { const a = i * .5; ball(e * .36 + Math.sin(a) * .16, .075, .745 + Math.cos(a) * .178, .036, .045, .022, [1.25, 1.12, .92], ID['ff' + S], 6, 4); } for (let i = -1.5; i <= 1.5; i++) { const a = i * .52; ball(e * .34 + Math.sin(a) * .145, .07, -.915 + Math.cos(a) * .165, .034, .042, .02, [1.25, 1.12, .92], ID['hf' + S], 6, 4); }
    if (tusk) { const T = []; for (let i = 0; i <= 9; i++) { const t = i / 9, u = 1 - t, z = q => u * u * u * q[0] + 3 * u * u * t * q[1] + 3 * u * t * t * q[2] + t * t * t * q[3]; T.push([e * z([.16, .2, .25, .17]), z([1.78, 1.46, 1.32, 1.46]), z([1.9, 2.05, 2.4, 2.78]), t > .98 ? .003 : lerp(.05, .02, t)]); } rope(T, 9, t => [3.0, 2.8, 2.35].map(q => q * lerp(.8, 1, smooth(t * 4))), () => [[ID.head, 1]], [-1, 0]); }
    // the ear: a sheet that hangs from its front edge, rolled over at the top, thin and pink at the hem
    const O = [[0, .27], [.13, .4], [.33, .43], [.53, .35], [.65, .16], [.67, -.08], [.61, -.34], [.49, -.58], [.36, -.74], [.23, -.68], [.1, -.42], [0, -.14]].map(([a, b]) => new THREE.Vector2(a, b)), cu = new THREE.SplineCurve(O), nu = 22, nl = 7, f = (t, l) => { const o = cu.getPoint(t), r = lerp(.27, -.14, t), roll = smooth((l - .8) / .2) * smooth((.4 - t) / .2) * smooth(t * 12), hang = o.x * l; return [e * (.02 + .2 * Math.sin(hang * 2.4) * .8 + .012 * Math.sin(t * 34) * l * l + roll * .05), lerp(r, o.y, l) - roll * .035, -hang * .86 + roll * .01]; }, b = ID['e' + S], base = [e * .34, 2.16, 1.44];
    for (const side of [1, -1]) { const s = pos.length / 3; for (let j = 0; j <= nl; j++) for (let i = 0; i <= nu; i++) { const t = i / nu, l = j / nl, p = f(t, l), q = f(Math.min(1, t + .01), l), q0 = f(Math.max(0, t - .01), l), w = f(t, Math.min(1, l + .01)), w0 = f(t, Math.max(0, l - .01)), m = new THREE.Vector3(q[0] - q0[0], q[1] - q0[1], q[2] - q0[2]).cross(new THREE.Vector3(w[0] - w0[0], w[1] - w0[1], w[2] - w0[2])); if (m.lengthSq() < 1e-12) m.set(1, 0, 0); m.normalize(); if (m.x * e < 0) m.negate(); m.multiplyScalar(side); const th = .013 * (1 - l * .75) * side * e, k = side > 0 ? lerp(.8, 1.05, l) : lerp(.55, .85, l); put([base[0] + p[0] + th, base[1] + p[1], base[2] + p[2]], m.toArray(), [k, k, k], [[b, smooth(l * 5)], [ID.head, 1 - smooth(l * 5)]], [smooth((l - .55) / .45) * (.55 + .45 * smooth((t - .35) * 3)), 0]); } for (let j = 0; j < nl; j++) for (let i = 0; i < nu; i++) { const p = s + j * (nu + 1) + i, u = [p, p + 1, p + nu + 1, p + 1, p + nu + 2, p + nu + 1]; idx.push(...(side * e > 0 ? u : u.reverse())); } }
  }
  // the tail, with its brush of black wire
  const QL = [[0, 2.0, -1.3, .09], [0, 1.95, -1.47, .075], [0, 1.86, -1.56, .056], [0, 1.68, -1.6, .042], [0, 1.4, -1.6, .034], [0, 1.1, -1.6, .027], [0, .92, -1.6, .023]], tb = t => { const u = t * 3.2; return u < 1 ? [[ID.q0, 1 - u * .5], [ID.q1, u * .5]] : u < 2 ? [[ID.q1, 1 - (u - 1) * .6], [ID.q2, (u - 1) * .6]] : [[ID.q2, 1 - clamp((u - 2) * .8, 0, 1)], [ID.q3, clamp((u - 2) * .8, 0, 1)]]; }; rope(QL, 7, () => [.8, .8, .8], tb, [0, .12]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, u = Math.sin(a), w = Math.cos(a); rope([[u * .012, 1.02 - (i % 3) * .05, -1.6 + w * .014, .009], [u * .035, .82, -1.6 + w * .05, .007], [u * .025, .6 - (i % 4) * .03, -1.6 + w * .04, .002]], 3, () => [.12, .1, .09], () => [[ID.q3, 1]], [-1, 0]); }
  const G = new THREE.BufferGeometry, A = (k, a, s, T = Float32Array) => G.setAttribute(k, new THREE.BufferAttribute(new T(a), s)); A('position', pos, 3); A('normal', nor, 3); A('color', col, 3); A('skinIndex', si, 4, Uint16Array); A('skinWeight', sw, 4); A('wr', wr, 2); G.setIndex(idx); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.35, .3), 3.3); return made[key] = G;
}
/* ---------- the hide: cracks like dry mud, rings round the trunk and knees, dust on the back, dark where it is wet ---------- */
let cracks = null; function crackMap() {
  if (cracks) return cracks; const S = 256, D = new Uint8Array(S * S * 4), cell = (n, seed) => { const r = rng(seed), P = Array.from({ length: n * n }, () => [r(), r(), r()]); return (x, y) => { x *= n; y *= n; const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const q = P[((j + v + n) % n) * n + (i + u + n) % n], d = Math.hypot(i + u + q[0] - x, j + v + q[1] - y); if (d < a) { b = a; a = d; id = q[2]; } else if (d < b) b = d; } return [b - a, id]; }; }, f1 = cell(11, 3), f2 = cell(23, 8), f3 = cell(5, 21);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, a = f1(u, v), b = f2(u, v), c = f3(u, v), o = (y * S + x) * 4, h = smooth(a[0] * 4) * .55 + smooth(b[0] * 3.2) * .3 + .15 * a[1]; D[o] = h * 255; D[o + 1] = 255 * (.5 * b[1] + .5 * a[1]); D[o + 2] = 255 * smooth(c[0] * 2.2); D[o + 3] = 255; }
  const T = cracks = new THREE.DataTexture(D, S, S); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.anisotropy = 4; T.needsUpdate = true;
  const N = new Uint8Array(S * S * 4), H = (x, y) => D[(((y + S) % S) * S + (x + S) % S) * 4] / 255, clip = v => clamp(v * 127 + 128, 0, 255); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4; N[o] = clip((H(x + 1, y) - H(x - 1, y)) * 2.2); N[o + 1] = clip((H(x, y + 1) - H(x, y - 1)) * 2.2); N[o + 3] = 255; }
  const M = T.slope = new THREE.DataTexture(N, S, S); M.wrapS = M.wrapT = THREE.RepeatWrapping; M.magFilter = THREE.LinearFilter; M.minFilter = THREE.LinearMipmapLinearFilter; M.generateMipmaps = true; M.anisotropy = 4; M.needsUpdate = true; return T;
}
const wet = { value: -99 }, HIDE = {};
function hide(tone) {
  if (HIDE[tone]) return HIDE[tone]; const m = HIDE[tone] = new THREE.MeshPhongMaterial({ color: tone, vertexColors: true, shininess: 14, specular: '#1c1a18' }), map = { value: crackMap() }; m.customProgramCacheKey = () => 'elephant';
  m.onBeforeCompile = s => { s.uniforms.crk = map; s.uniforms.slp = { value: crackMap().slope }; s.uniforms.wetY = wet;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 wr; varying vec3 vO, vR; varying vec2 vW; varying float vY; varying mat3 vM;').replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n#ifdef USE_SKINNING\nvM = normalMatrix * mat3(skinMatrix);\n#else\nvM = normalMatrix;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vR = normal; vW = wr;').replace('#include <project_vertex>', '#include <project_vertex>\nvY = (modelMatrix * vec4(transformed, 1.)).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D crk, slp; uniform float wetY; varying vec3 vO, vR; varying vec2 vW; varying float vY; varying mat3 vM;
vec2 sl(vec2 p) { return texture2D(slp, p).rg * 2. - 1.004; }
vec3 tri(vec3 p, vec3 w) { return texture2D(crk, p.zy).rgb * w.x + texture2D(crk, p.xz).rgb * w.y + texture2D(crk, p.xy).rgb * w.z; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 tw = pow(abs(normalize(vR)), vec3(4.)); tw /= tw.x + tw.y + tw.z; vec3 fine = tri(vO * 1.9, tw), wide = tri(vO * .62 + .37, tw); float ra = (vO.y + .02 * sin(vO.x * 14.)) * 118. + wide.g * 2., near = smoothstep(26., 4., vViewPosition.z), ring = mix(.5, sin(ra) * .5 + .5, near); float hgt = mix(fine.r * .75 + wide.b * .22 + .1, ring * .28 + fine.r * .5 + .28, clamp(vW.y, 0., 1.)); bool hard = vW.x < -.5;
if (!hard) { diffuseColor.rgb *= .58 + .5 * hgt + .16 * (wide.g - .5); float up = normalize(vR).y; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .2, .128) * (.6 + .6 * hgt) * vColor.r, clamp(smoothstep(.0, .95, up) * .45 + (wide.g - .5) * .25, 0., .5)); float spk = smoothstep(.62, .38, fine.g * .5 + wide.g * .5 + (1. - vW.x) * .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .31, .245) * (.6 + .45 * hgt) * vColor.r, spk * smoothstep(.02, .35, vW.x) * .8); }
float damp = smoothstep(.22, .0, vY - wetY - wide.g * .16); if (!hard) diffuseColor.rgb *= mix(1., .5, damp);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (!hard) { vec2 a = sl(vO.zy * 1.9) * tw.x, b = sl(vO.xz * 1.9) * tw.y, c = sl(vO.xy * 1.9) * tw.z, a2 = sl(vO.zy * .62 + .37) * tw.x, b2 = sl(vO.xz * .62 + .37) * tw.y, c2 = sl(vO.xy * .62 + .37) * tw.z; float rw = clamp(vW.y, 0., 1.); vec3 g = (vec3(b.x + c.x, a.y + c.y, a.x + b.y) * (1. - rw * .6) + .34 * vec3(b2.x + c2.x, a2.y + c2.y, a2.x + b2.y)) * .5; g.y += cos(ra) * rw * .26 * near; normal = normalize(normal - vM * g * faceDirection); }`)
      .replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nspecularStrength = mix(.5, 5., damp);'); };
  return m;
}
export const waterAt = y => { wet.value = y; };

/* ---------- one elephant ---------- */
export function elephant({ s = 1, tone = '#7f7871', tusk = false, seed = 1, lite = false } = {}) {
  const G = shape(lite ? .058 : .045, tusk), bones = BONES.map(([n]) => { const b = new THREE.Bone; b.name = n; return b; }), J = Object.fromEntries(bones.map(b => [b.name, b])); BONES.forEach(([, p, x, y, z], i) => { const q = p < 0 ? [0, 0, 0] : BONES[p].slice(2); bones[i].position.set(x - q[0], y - q[1], z - q[2]); if (p >= 0) bones[p].add(bones[i]); });
  const m = new THREE.SkinnedMesh(G, hide(tone)), g = new THREE.Group; m.add(bones[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones), new THREE.Matrix4); m.boundingSphere = G.boundingSphere.clone(); m.castShadow = true; m.receiveShadow = !lite; g.add(m); g.scale.setScalar(s); const r = rng(seed), calf = s < .75;
  // calves: a big head on a small body, a short trunk
  if (calf) { J.head.scale.setScalar(1.14); J.t0.scale.set(.86, .8, .86); } const tip = new THREE.Object3D; tip.position.set(0, -.14, 0); J.t8.add(tip);
  return { g, m, J, tip, s, calf, t: r() * 20, ph: r(), v: 0, lean: 0, y0: J.body.position.y, flap: .9 + r() * .4, pose: 'hang' };
}
// how each joint of the trunk turns: plus curls it back towards the mouth, minus lifts it forward
const POSE = { hang: [-.05, .04, .06, .06, .08, .1, .12, .14, .16], drink: [-.06, .02, .02, .03, .05, .1, .16, .22, .2], sip: [-.74, .14, .5, .62, .64, .56, .46, .4, .3], back: [-1.0, -.62, -.52, -.46, -.42, -.36, -.3, -.24, -.2], spray: [-.95, -.4, -.26, -.18, -.12, -.1, -.08, -.06, -.04], pick: [-.02, -.05, -.04, 0, .1, .28, .42, .4, .3], reach: [-.7, -.3, -.12, 0, .08, .12, .18, .22, .26], wave: [-.3, -.1, .1, .25, .3, .2, 0, -.2, -.3] };
// one foot through a step: on the ground for two thirds, then up and forward
const stride = p => { p -= Math.floor(p); if (p < .66) return [1 - p / .66 * 2, 0]; const u = (p - .66) / .34; return [-Math.cos(u * Math.PI), Math.sin(u * Math.PI)]; };
export function moveElephant(e, dt, pose = e.pose, v = e.v) {
  const { J, s } = e; e.t += dt; const t = e.t, q = Math.min(1, dt * 2.4), k = Math.min(1, dt * 5), go = clamp(v / (.55 * s), 0, 1); e.ph += v / s * .78 * dt; const Q = POSE[pose] || POSE.hang; e.go = (e.go || 0) + (go - (e.go || 0)) * k;
  for (let i = 0; i < 9; i++) { const b = J['t' + i], w = pose === 'wave' ? .22 : .035; b.rotation.x += (Q[i] + Math.sin(t * (pose === 'wave' ? 2.4 : 1.2) - i * .55) * w + e.go * Math.sin(e.ph * 6.283 - i * .4) * .03 - b.rotation.x) * q; b.rotation.z += (Math.sin(t * .75 - i * .45) * (pose === 'hang' ? .05 : .018) + e.go * Math.sin(e.ph * 6.283 * 2 - i * .5) * .025 - b.rotation.z) * q; }
  // the slow walk: hind foot, then the front foot of the same side
  let up = 0; for (const [S, o] of [['L', 0], ['R', .5]]) for (const [f, d] of [['h', 0], ['f', .23]]) { const [a, l] = stride(e.ph + o + d), A = f === 'f' ? .29 : .27, u = J[f + 'u' + S], m = J[f + 'l' + S], w = J[f + 'f' + S]; u.rotation.x = -a * A * e.go - (f === 'f' ? .1 : .22) * l * e.go; m.rotation.x = (f === 'f' ? .16 : .62) * l * e.go; w.rotation.x = (f === 'f' ? .85 * l : -.12 * l) * e.go + a * A * .55 * e.go * (l ? 0 : 1) * (f === 'f' ? .4 : .7); if (!l) up += Math.cos(a * A * e.go); }
  const bob = Math.sin(e.ph * 12.566) * .018 * e.go; J.body.position.y = e.y0 + bob - .018 * e.go; J.body.rotation.z = Math.sin(e.ph * 6.283) * .022 * e.go + e.lean; J.body.rotation.x = Math.sin(e.ph * 12.566 + 1) * .008 * e.go; J.body.scale.set(1 + Math.sin(t * .9) * .004, 1, 1);
  const nod = pose === 'drink' ? .2 : pose === 'pick' ? .16 : pose === 'back' || pose === 'spray' ? -.2 : pose === 'reach' ? -.12 : 0; J.neck.rotation.x += (nod * .5 + Math.sin(e.ph * 12.566 + .6) * .03 * e.go - J.neck.rotation.x) * q; J.head.rotation.x += (nod * .5 + Math.sin(t * .6) * .025 - J.head.rotation.x) * q; J.neck.rotation.y += ((e.turn || 0) * .5 + Math.sin(t * .31) * .05 - J.neck.rotation.y) * q; J.head.rotation.y = J.neck.rotation.y * .8;
  // ears fan slowly, one after the other beat; the tail swings at flies
  const f = Math.max(0, Math.sin(t * 1.55 * e.flap)) ** 1.5 * (.42 + .25 * Math.sin(t * .23)); J.eL.rotation.set(0, -.34 - f, .04); J.eR.rotation.set(0, .34 + f * .95, -.04); const w = Math.sin(t * 1.9) * (.16 + .14 * Math.sin(t * .37)); J.q0.rotation.set(-.05, 0, w * .5); J.q1.rotation.set(.04, 0, w * .7); J.q2.rotation.set(0, 0, Math.sin(t * 1.9 - .7) * .22); J.q3.rotation.set(0, 0, Math.sin(t * 1.9 - 1.3) * .28);
}
