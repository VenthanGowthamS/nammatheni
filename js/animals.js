// Animals with real shapes: skins stretched over rings, legs with joints. All face +z with the feet at y = 0.
import * as THREE from 'three';
import { elephant, moveElephant, waterAt } from './elephant.js';
import { Geo, SPH, CONE, CYL8, skin, lerp, smooth, clamp, rng, paint } from './kit.js';

const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// rows are [along, up, half width, height above, depth below]; the skin runs smoothly through them
const along = (R, v) => { const u = v * (R.length - 1), i = Math.min(R.length - 2, u | 0), t = u - i, q = j => R[clamp(j, 0, R.length - 1)]; return R[0].map((_, k) => cat(q(i - 1)[k], q(i)[k], q(i + 1)[k], q(i + 2)[k], t)); };
export const hide = (R, J, n, shade) => skin(J, n, (v, t) => { const [z, y, w, hu, hd] = along(R, v), c = Math.cos(t); return [Math.sin(t) * w, y - c * (c > 0 ? hd : hu), z]; }, shade && ((v, t) => shade(v, t)));
// a leg from the hoof up: [height, forward, half width, half depth]
export const leg = (R, J, n, shade) => skin(J, n, (v, t) => { const [y, z, w, d] = along(R, v); return [Math.sin(t) * w, y, z + Math.cos(t) * d]; }, shade);
const at = (x, y, z, rx = 0, ry = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(s, s, s));
export const curve = (G, P, r0, r1, k, seg = 7, k1 = k) => { for (let i = 0; i + 1 < P.length; i++) { const n = P.length - 1, a = lerp(r0, r1, i / n), b = lerp(r0, r1, (i + 1) / n); G.limb(P[i], P[i + 1], a, b, i > n * .6 ? k1 : k, seg); G.add(SPH, i > n * .6 ? k1 : k, ...P[i + 1], 0, 0, 0, b); } };
export const bez = (a, b, c, d, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return a.map((_, k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });

/* ---------- a hill bull of the kind seen around Theni: hump, dewlap, long horns ---------- */
const BB = [[-.93, 1.16, .03, .05, .05], [-.88, 1.16, .17, .15, .2], [-.7, 1.13, .27, .24, .31], [-.42, 1.08, .3, .26, .34], [-.1, 1.05, .33, .28, .37], [.2, 1.05, .32, .3, .36], [.45, 1.1, .28, .3, .38], [.65, 1.18, .21, .26, .38], [.83, 1.29, .155, .21, .31], [.99, 1.4, .125, .17, .22], [1.12, 1.48, .1, .12, .14], [1.16, 1.5, .04, .05, .06]];
const BH = [[-.1, .0, .06, .05, .06], [-.05, .01, .115, .095, .11], [.06, .01, .122, .098, .125], [.18, .0, .1, .08, .115], [.3, -.01, .078, .062, .09], [.42, -.02, .076, .058, .075], [.5, -.025, .066, .048, .058], [.525, -.03, .02, .015, .02]];
const FL = [[0, .02, .055, .07], [.075, .015, .05, .06], [.1, .0, .042, .044], [.2, -.01, .044, .05], [.27, 0, .036, .04], [.42, 0, .036, .042], [.5, .01, .054, .06], [.6, 0, .056, .068], [.78, -.01, .085, .115], [.98, -.02, .1, .17], [1.12, -.02, .06, .12]];
const HL = [[0, .02, .055, .07], [.075, .015, .05, .06], [.1, 0, .042, .044], [.2, -.02, .044, .05], [.28, -.04, .036, .042], [.44, -.075, .04, .052], [.54, -.09, .05, .075], [.66, -.03, .066, .1], [.82, .03, .1, .17], [1.0, .04, .12, .23], [1.15, .0, .06, .16]];
let bullParts = null;
export function bull(G, { k = '#eee6d8', dark = .42, horn = '#5d5145', tip = '#c8102e', x = 0, z = 0, step = 0, bell = true, rope = true, head = 0 } = {}) {
  const P = bullParts ||= { body: hide(BB, 26, 18, (v, t) => { const [zz] = along(BB, v), f = Math.exp(-(((zz - .55) / .3) ** 2)), up = Math.max(0, -Math.cos(t)), rib = zz > -.4 && zz < .25 ? .02 * Math.sin(zz * 42) * Math.abs(Math.sin(t)) : 0; return .94 - .5 * f * (.45 + .55 * up) - .14 * Math.max(0, Math.cos(t)) + rib - .1 * smooth((-zz - .7) * 5); }), head: hide(BH, 14, 14, (v, t) => 1 - .22 * smooth((v - .3) * 3) * (1 - v * .4)), fl: leg(FL, 16, 9, (v) => v < .13 ? .22 : 1 - .3 * Math.exp(-(((v - .4) / .22) ** 2))), hl: leg(HL, 16, 9, (v) => v < .13 ? .22 : 1 - .24 * Math.exp(-(((v - .35) / .22) ** 2))), hump: new THREE.SphereGeometry(1, 14, 9) };
  const p0 = G.count, m = at(x, 0, z); G.addM(P.body, k, m); G.add(P.hump, new THREE.Color(k).multiplyScalar(1 - dark * .8), x, 1.42, z + .4, -.35, 0, 0, .12, .24, .23); G.add(P.hump, new THREE.Color(k).multiplyScalar(1 - dark * .5), x, 1.33, z + .3, 0, 0, 0, .17, .19, .32);
  // dewlap hanging in folds from the throat to the chest
  { const D = bez([0, 1.24, 1.05], [0, .86, .96], [0, .72, .72], [0, .74, .42], 9), U = bez([0, 1.34, 1.0], [0, 1.05, .9], [0, .92, .65], [0, .85, .35], 9), c = new THREE.Color(k).multiplyScalar(1 - dark * .35); for (let i = 0; i < 9; i++) { const w = (i % 2 ? 1 : -1) * .018, w2 = -w, f = (q, o) => [x + q[0] + o, q[1], z + q[2]]; for (const s of [1, -1]) G.quad(f(D[i], w), f(D[i + 1], w2), f(U[i + 1], s * .05), f(U[i], s * .05), [s, -.1, .15 * (i % 2 ? 1 : -1)], c); } }
  const neck = [x, 1.52, z + 1.1], M = at(...neck, .72 + head), q = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(M).toArray(); G.addM(P.head, k, M);
  for (const e of [1, -1]) {
    const E = (a, b, c, s, kk, r = [0, 0, 0]) => G.addM(SPH, kk, M.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(a, b, c), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)))); E(e * .1, .045, .1, [.022, .026, .032], '#120d0a'); E(e * .098, .066, .1, [.026, .012, .042], '#8a7a68'); E(e * .108, .052, .112, [.007, .007, .007], '#ffffff'); E(e * .035, .0, .505, [.018, .014, .014], '#1a1412'); E(e * .2, .02, -.04, [.115, .022, .05], k, [0, e * .35, -e * .28]); E(e * .2, .012, -.028, [.09, .012, .034], '#c9a592', [0, e * .35, -e * .28]);
    const h0 = q(e * .065, .085, -.05), H = bez([0, 0, 0], [e * .17, .06, -.04], [e * .26, .26, -.1], [e * .13, .52, -.06], 9).map(a => [h0[0] + a[0], h0[1] + a[1], h0[2] + a[2]]); curve(G, H, .036, .011, horn, 8, tip); G.add(SPH, '#d8a93a', ...H.at(-1), 0, 0, 0, .017);
  }
  G.addM(SPH, '#4a3d36', M.clone().multiply(at(0, -.028, .47).scale(new THREE.Vector3(.068, .05, .055)))); G.addM(SPH, '#2a211d', M.clone().multiply(at(0, -.062, .44).scale(new THREE.Vector3(.055, .014, .07))));
  if (rope) { const R = new THREE.TorusGeometry(1, .09, 5, 14); G.addM(R, '#c8102e', M.clone().multiply(at(0, -.015, .33).scale(new THREE.Vector3(.09, .085, .12)))); G.addM(R, '#e8dcc0', M.clone().multiply(at(0, 0, .02).scale(new THREE.Vector3(.13, .13, .12)))); }
  if (bell) { const C = new THREE.TorusGeometry(.2, .018, 5, 18); G.add(C, '#c8102e', x, 1.24, z + .84, .95, 0, 0, 1.05, 1.32, 1.4); G.add(CONE, '#d8a93a', x, .93, z + 1.0, 0, 0, 0, .05, .1, .05); for (let i = 0; i < 9; i++) { const a = -1.2 + i * .3; G.add(SPH, i % 2 ? '#ffd94a' : '#2f8fc9', x + Math.sin(a) * .19, 1.2 - Math.cos(a) * .2, z + .87 + Math.cos(a) * .12, 0, 0, 0, .022); } }
  const T = bez([x, 1.24, z - .9], [x, 1.2, z - 1.08], [x, .9, z - 1.02], [x, .52, z - 1.0], 6); curve(G, T, .032, .014, k, 5); G.add(SPH, '#2a211d', x, .42, z - 1.0, 0, 0, 0, .035, .13, .035); if (step >= 0) G.tag(p0, 0, 100 + step, () => 0);
  // legs move in opposite pairs
  for (const e of [1, -1]) for (const [g, zz, s] of [[P.fl, .5, e], [P.hl, -.66, -e]]) { const n = G.count; G.addM(g, k, at(x + e * .16, 0, z + zz)); if (step >= 0) G.tag(n, 0, 100 + step, () => s * .2); } return G;
}

/* ---------- a cart horse in harness ---------- */
const HB = [[-.8, 1.18, .03, .05, .05], [-.76, 1.18, .16, .17, .2], [-.6, 1.17, .25, .25, .29], [-.35, 1.13, .27, .22, .3], [0, 1.1, .285, .21, .34], [.3, 1.13, .265, .27, .37], [.5, 1.17, .22, .27, .37], [.64, 1.16, .14, .19, .27], [.69, 1.14, .03, .05, .05]];
const HN = [[-.05, 0, .16, .2, .24], [.1, 0, .175, .23, .26], [.28, .01, .13, .19, .2], [.46, .02, .1, .15, .15], [.62, .02, .088, .12, .12], [.7, .02, .03, .04, .04]];
const HH = [[-.1, 0, .04, .05, .06], [-.05, .01, .098, .095, .13], [.06, 0, .104, .098, .165], [.2, 0, .083, .08, .12], [.36, -.01, .062, .06, .072], [.47, -.02, .067, .058, .064], [.525, -.025, .05, .045, .05], [.545, -.03, .015, .015, .015]];
const HFL = [[0, .025, .052, .068], [.075, .012, .043, .053], [.1, .004, .033, .036], [.16, 0, .04, .045], [.22, 0, .029, .034], [.42, 0, .031, .037], [.5, .01, .046, .054], [.58, 0, .043, .054], [.76, -.01, .066, .09], [.95, -.02, .088, .15], [1.1, -.02, .05, .1]];
const HHL = [[0, .025, .052, .068], [.075, .012, .043, .053], [.1, 0, .033, .036], [.16, -.01, .04, .045], [.22, -.02, .03, .036], [.42, -.07, .033, .045], [.52, -.1, .046, .075], [.62, -.05, .055, .085], [.8, .02, .095, .165], [1.0, .03, .125, .23], [1.16, 0, .06, .15]];
let horseParts = null;
export function horse(G, { k = '#7a4424', mane = '#1d1512', sock = '#e9e2d4', x = 0, z = 0, step = 0, strap = '#c8102e' } = {}) {
  const P = horseParts ||= { body: hide(HB, 26, 18, (v, t) => .96 - .12 * Math.max(0, Math.cos(t)) + .05 * Math.max(0, -Math.cos(t))), neck: hide(HN, 14, 14, (v, t) => .97 - .08 * Math.max(0, Math.cos(t))), head: hide(HH, 16, 14, v => 1 - .45 * smooth((v - .62) * 4)), fl: leg(HFL, 18, 9, v => v < .13 ? .25 : 1 - .35 * smooth((.45 - v) * 5)), hl: leg(HHL, 18, 9, v => v < .13 ? .25 : 1 - .35 * smooth((.45 - v) * 5)) };
  const p0 = G.count, N = at(x, 1.2, z + .42, -.92), M = at(x, 1.71, z + .79, .82), on = (m, a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(m).toArray(), E = (m, g, kk, a, b, c, s, r = [0, 0, 0]) => G.addM(g, kk, m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(a, b, c), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s))));
  G.addM(P.body, k, at(x, 0, z)); G.addM(P.neck, k, N); G.addM(P.head, k, M);
  E(M, SPH, sock, 0, .078, .16, [.024, .02, .2]); // blaze down the face
  for (const e of [1, -1]) { E(M, SPH, '#0e0907', e * .088, .03, .07, [.02, .026, .03]); E(M, SPH, '#ffffff', e * .104, .04, .082, [.005, .006, .006]); E(M, SPH, k, e * .088, .055, .068, [.024, .012, .04]); E(M, SPH, '#160f0c', e * .045, -.005, .505, [.014, .018, .016]); E(M, CONE, k, e * .055, .15, -.05, [.032, .15, .022], [-.35, 0, -e * .15]); E(M, CONE, '#c99b86', e * .055, .145, -.04, [.02, .115, .012], [-.35, 0, -e * .15]); E(M, SPH, '#1d1a1a', e * .122, .03, .045, [.012, .05, .055]); } // eyes, nostrils, ears, blinkers
  // mane falls to the left, forelock between the ears, long tail
  for (let i = 0; i < 17; i++) { const t = i / 16, a = lerp(.02, .66, t), h = lerp(.21, .125, t), b = on(N, 0, h, a), w = .2 - .05 * t, m = [b[0] + .1, b[1] - .03, b[2] - .01], c = [b[0] + .135, b[1] - w, b[2] + .03 * Math.sin(i * 2.1)]; G.limb(b, m, .032, .03, mane, 6); G.limb(m, c, .03, .008, mane, 6); } G.limb(on(M, 0, .1, -.07), on(M, .01, .1, .1), .03, .008, mane, 6);
  for (let i = 0; i < 7; i++) { const o = (i - 3) * .022; curve(G, bez([x + o * .4, 1.27, z - .74], [x + o, 1.3, z - .98], [x + o * 1.6, .9, z - .98 - (i % 2) * .04], [x + o * 2, .42 + (i % 3) * .06, z - .9], 6), .034, .01, mane, 5); }
  // harness: bridle, collar, saddle pad, belly band and a red plume
  const R = new THREE.TorusGeometry(1, .07, 5, 18); E(M, R, '#2a1c14', 0, -.01, .36, [.074, .078, .1]); E(M, R, '#2a1c14', 0, -.03, -.02, [.108, .135, .1]); for (const e of [1, -1]) { G.limb(on(M, e * .1, .02, -.03), on(M, e * .07, -.01, .36), .008, .008, '#2a1c14', 4); E(M, SPH, '#d8a93a', e * .072, -.01, .36, [.012, .014, .014]); } for (let i = 0; i < 5; i++) { const q = (i - 2) * .02; G.limb(on(M, 0, .1, -.07), on(M, q, .3 - Math.abs(q), -.12), .013, .02, i % 2 ? '#ffd21f' : strap, 5); }
  G.add(new THREE.TorusGeometry(1, .16, 8, 24), strap, x, 1.2, z + .47, -.42, 0, 0, .235, .35, .3); G.add(R, '#d8a93a', x, 1.2, z + .52, -.42, 0, 0, .25, .37, .3); G.add(R, '#2a1c14', x, 1.05, z + .08, 0, 0, 0, .295, .315, .5); G.add(SPH, strap, x, 1.3, z + .08, 0, 0, 0, .19, .05, .17); for (const e of [1, -1]) G.add(SPH, '#d8a93a', x + e * .1, 1.35, z + .1, 0, 0, 0, .02);
  if (step >= 0) G.tag(p0, 0, 100 + step, () => 0);
  for (const e of [1, -1]) for (const [g, zz, s, r0] of [[P.fl, .46, e, .15], [P.hl, -.55, -e, .15]]) { const n = G.count; G.addM(g, k, at(x + e * r0, 0, z + zz)); if (s > 0) G.add(CYL8, sock, x + e * r0, .16, z + zz - (zz < 0 ? .01 : 0), 0, 0, 0, .043, .13, .048); if (step >= 0) G.tag(n, 0, 100 + step, () => s * .2); } return G;
}

/* ---------- wild boar ---------- */
const PB = [[-.62, .6, .03, .04, .04], [-.58, .6, .14, .13, .15], [-.42, .58, .2, .18, .22], [-.12, .58, .23, .22, .25], [.18, .61, .235, .26, .27], [.38, .62, .2, .23, .24], [.52, .59, .155, .17, .17], [.66, .54, .12, .12, .12], [.8, .48, .08, .075, .08], [.93, .43, .055, .05, .05], [1.0, .41, .05, .046, .046], [1.01, .41, .01, .01, .01]];
const PL = [[0, .015, .032, .045], [.05, .01, .028, .036], [.09, 0, .024, .026], [.2, -.01, .027, .032], [.32, 0, .05, .07], [.46, 0, .085, .13], [.56, 0, .05, .08]]; let pig = null;
export function boar(G, { x = 0, z = 0, y = 0, a = 0, s = 1, k = '#4a4038', young = false } = {}) {
  const P = pig ||= { b: hide(PB, 24, 14, (v, t) => .92 + .14 * Math.sin(v * 70 + t * 17) * .5 - .2 * Math.max(0, Math.cos(t))), l: leg(PL, 10, 7, v => v < .1 ? .35 : .8) }, W = at(x, y, z, 0, a, s), q = (u, v, w) => new THREE.Vector3(u, v, w).applyMatrix4(W).toArray(), pt = (g, c, X, Y, Z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => G.addM(g, c, W.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(X, Y, Z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)))), p0 = G.count; pt(P.b, k, 0, 0, 0);
  for (const e of [1, -1]) { pt(SPH, '#0d0a08', e * .098, .6, .66, 0, 0, 0, .012); pt(CONE, k, e * .095, .73, .5, .25, 0, -e * .3, .05, .15, .03); if (!young) for (const w of [0]) G.limb(q(e * .05, .42, .9), q(e * .085, .5, .93), .014 * s, .005 * s, '#f0e6cc', 5); pt(SPH, '#1a1210', e * .018, .41, 1.005, 0, 0, 0, .009); }
  // the bristling mane along the back
  if (!young) for (let i = 0; i < 34; i++) { const v = i / 33, zz = lerp(.6, -.45, v), yy = zz > .38 ? lerp(.85, .7, (zz - .38) / .22) : lerp(.79, .86, smooth((zz + .45) / .7)), h = .1 * Math.sin(v * 2.8 + .3) + .02; G.quad(q(-.012, yy, zz + .02), q(.012, yy, zz - .02), q(.004, yy + h, zz - .07), q(-.004, yy + h, zz - .05), [1, .2, 0], i % 3 ? '#211b17' : '#5a4c40'); } else for (const e of [1, -1]) for (let i = 0; i < 3; i++) pt(SPH, '#d9b27a', e * (.2 - i * .035), .62 + i * .07, -.06, 0, 0, 0, .025, .018, .34);
  G.limb(q(0, .64, -.6), q(0, .4, -.68), .018 * s, .008 * s, k, 5); for (const e of [1, -1]) for (const [zz, m] of [[.32, e], [-.42, -e]]) pt(P.l, new THREE.Color(k).multiplyScalar(.8), e * .11, 0, zz); return G;
}
// spotted deer standing at the edge of the trees
const DB = [[-.62, .92, .02, .03, .03], [-.58, .92, .11, .1, .12], [-.4, .9, .155, .13, .18], [0, .88, .16, .14, .2], [.32, .9, .145, .15, .2], [.5, .98, .1, .13, .18], [.66, 1.14, .068, .09, .1], [.76, 1.3, .055, .07, .07], [.82, 1.4, .05, .05, .05]], DL = [[0, .01, .022, .035], [.06, .005, .018, .022], [.3, 0, .017, .02], [.45, .005, .026, .03], [.6, 0, .04, .06], [.82, 0, .06, .1], [.92, 0, .03, .05]], DH = [[-.08, 0, .03, .03, .03], [-.03, .005, .06, .055, .055], [.06, 0, .055, .05, .05], [.16, -.01, .035, .03, .032], [.24, -.02, .026, .02, .022], [.26, -.02, .005, .005, .005]]; let deerP = null;
export function deer(G, { x = 0, y = 0, z = 0, a = 0, stag = false, graze = false } = {}) {
  const P = deerP ||= { b: hide(DB, 22, 12, (v, t) => 1 - .1 * Math.max(0, -Math.cos(t)) + .3 * smooth((Math.cos(t) - .5) * 2)), l: leg(DL, 9, 6, v => v < .08 ? .3 : 1), h: hide(DH, 10, 9) }, W = at(x, y, z, 0, a), k = '#a8683a', pt = (g, c, X, Y, Z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => G.addM(g, c, W.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(X, Y, Z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)))), q = (...u) => new THREE.Vector3(...u).applyMatrix4(W).toArray(), r = rng(x * 7 + z | 0);
  pt(P.b, k, 0, 0, 0); pt(P.h, k, 0, 1.46, .86, .35); for (const e of [1, -1]) { for (let i = 0; i < 16; i++) { const v = r(), h = r(); pt(SPH, '#f6ead2', e * (.15 - h * .06), .92 + h * .1, -.45 + v * .8, 0, 0, 0, .012, .014, .016); } pt(SPH, k, e * .1, 1.52, .8, 0, 0, -e * .5, .065, .022, .035); pt(SPH, '#120c08', e * .05, 1.475, .93, 0, 0, 0, .012); for (const zz of [.32, -.44]) pt(P.l, k, e * .085, 0, zz); if (stag) { const A = bez([e * .035, 1.52, .84], [e * .22, 1.75, .6], [e * .34, 2.0, .62], [e * .2, 2.24, .82], 6).map(u => q(...u)); curve(G, A, .017, .007, '#c0a47c', 5); G.limb(A[1], q(e * .14, 1.82, .95), .012, .005, '#c0a47c', 5); } } pt(SPH, '#fff', 0, .9, -.64, .3, 0, 0, .03, .1, .03); return G;
}

/* ---------- the animals round the lake ---------- */
export function planWild(W) {
  const B = (k, ...q) => { const b = W.bank(...q); W.clear.push([b.x + b.ux * 14, b.z + b.uz * 14, 25]); return { k, ...b }; };
  W.wild = [B('boar', 1353, -2242, 1460, -2242), B('boar', 1276, -1957, 1325, -1944), B('elephant', 1186, -1722, 1132, -1741), B('deer', 1353, -2130, 1457, -2126)]; if (W.herd) W.wild.push({ k: 'elephant', big: 1, ...W.herd });
}
export function raiseWild(W, G0) {
  const y0 = W.wl, mat = W.mPlain, spot = (b, s, d) => { const x = b.x + b.ux * d - b.uz * s, z = b.z + b.uz * d + b.ux * s; return [x, W.base(x, z), z]; };
  for (const b of W.wild || []) {
    const G = new THREE.Group, r = rng(Math.abs(b.x * 3 + b.z | 0) + 5), out = Math.atan2(-b.ux, -b.uz); G0.add(G);
    if (b.k === 'deer') { const D = new Geo; for (let i = 0; i < (W.lite ? 6 : 11); i++) { const q = spot(b, (r() - .5) * 30, 3 + r() * 16); deer(D, { x: q[0], y: q[1] + .02, z: q[2], a: out + (r() - .5) * 2.6, stag: i % 4 === 1 }); } const m = new THREE.Mesh(D.done(), mat); m.castShadow = true; G.add(m); W.live.push((dt, p) => { G.visible = Math.hypot(p.x - b.x, p.z - b.z) < 420; }); continue; }
    if (b.k === 'boar') {
      const kinds = ['#4a4038', '#3b332d', '#5a4c40'].map(k => boar(new Geo, { k }).done()), kid = boar(new Geo, { k: '#8a6238', young: true, s: .45 }).done(), L = [];
      for (let i = 0; i < (W.lite ? 7 : 11); i++) { const young = i % 4 === 3, m = new THREE.Mesh(young ? kid : kinds[i % 3], mat), s = (i % 11 - 5) * 2.4 + r(), d = 1.5 + r() * 11, q = spot(b, s, d); m.castShadow = true; m.scale.setScalar(young ? 1 : .95 + r() * .35); G.add(m); L.push({ m, s, d, x: q[0], z: q[2], h: out + (r() - .5) * 2.4, t: r() * 5, w: r() * 9, v: 0, to: q }); }
      W.live.push((dt, p) => { const far = Math.hypot(p.x - b.x, p.z - b.z); G.visible = far < 480; if (far > 260) { if (!L.set) L.set = 1; else return; }
        for (const o of L) { o.w += dt; if ((o.t -= dt) < 0) { o.t = 3 + Math.random() * 7; o.to = spot(b, clamp(o.s + (Math.random() - .5) * 12, -16, 16), 1 + Math.random() * 13); } const dx = o.to[0] - o.x, dz = o.to[2] - o.z, d = Math.hypot(dx, dz), go = d > .5; o.v += ((go ? Math.min(1.3, d) : 0) - o.v) * Math.min(1, dt * 3); if (go) { const a = Math.atan2(dx, dz); o.h += Math.atan2(Math.sin(a - o.h), Math.cos(a - o.h)) * Math.min(1, dt * 2); } o.x += Math.sin(o.h) * o.v * dt; o.z += Math.cos(o.h) * o.v * dt; const root = o.v < .25 ? .1 + Math.sin(o.w * 3.2) * .07 : 0; o.m.position.set(o.x, Math.max(y0 - .2, W.base(o.x, o.z)) + .02 + Math.abs(Math.sin(o.w * 9)) * .035 * o.v, o.z); o.m.rotation.set(root, o.h, Math.sin(o.w * 9) * .03 * o.v, 'YXZ'); } });
      continue;
    }
    // elephants: they come down to drink, go up to graze, one lies in the water, and the calves keep close to their mothers
    // [along the bank, depth it stands in, size, tusks, what it does, whose calf]
    const plan = b.big ? [[0, .3, 1.04, 0, 'herd'], [2, .2, .46, 0, 'calf', 0], [5.8, .35, .96, 0, 'herd'], [-7, 1.2, 1.1, 1, 'bath'], [7.4, .2, .4, 0, 'calf', 2], [12.4, .3, .98, 0, 'herd'], [-13.5, .3, .78, 0, 'herd'], [-9.5, .55, .55, 0, 'calf', 3]] : [[0, .3, 1, 0, 'herd'], [1.8, .2, .48, 0, 'calf', 0], [-7, 1.1, 1.06, 1, 'bath']], TONE = ['#7f7871', '#77706a', '#857d74', '#726c67'], L = [], V = new THREE.Vector3, V2 = new THREE.Vector3; waterAt(y0);
    const edge = (s, deep) => { for (let d = 4; d > -26; d -= .5) if (spot(b, s, d)[1] < y0 - deep) return d; return -5; }, turn = (a, b, k) => a + clamp(Math.atan2(Math.sin(b - a), Math.cos(b - a)), -k, k);
    plan.slice(0, W.lite ? 6 : 9).forEach(([s, deep, k, tusk, job, mum], i) => { const e = elephant({ s: k * 1.06, tone: job === 'bath' ? '#5f5a56' : TONE[i % 4], tusk: !!tusk, seed: i + 3, lite: W.lite }), up = job === 'herd' && i % 2, q = spot(b, s, up ? 9 + r() * 4 : edge(s, deep)); e.g.position.set(q[0], q[1], q[2]); e.h = up ? r() * 6 : out + (r() - .5) * .8; G.add(e.g); L.push({ e, s, deep, job, mum, st: up ? 'graze' : 'drink', c: r() * 9, left: 8 + r() * 14, x: q[0], z: q[2], to: q, look: e.h, d: 1 + r() * 3, v: 0 }); });
    const act = (o, dt) => {
      const e = o.e, bath = o.job === 'bath'; o.c += dt; o.left -= dt; let top = .92 * e.s, pose = 'hang';
      if (o.job === 'calf') { const m = L[o.mum], h = m.e.h, side = (o.x - m.x) * Math.cos(h) - (o.z - m.z) * Math.sin(h) < 0 ? -1 : 1, w = 1.55 * m.e.s, f = m.v > .2 ? -.5 : .5; o.to = [m.x + Math.cos(h) * side * w + Math.sin(h) * f, 0, m.z - Math.sin(h) * side * w + Math.cos(h) * f]; o.look = h + (m.v > .2 ? 0 : side * -.35 + Math.sin(o.c * .13) * .6); top = 1.7 * e.s + m.v * .3; const c = o.c % 17; pose = c < 4 ? 'wave' : c < 7 ? 'reach' : c < 11 && m.st === 'drink' ? 'drink' : c < 13 && m.st === 'drink' ? 'sip' : 'hang'; }
      else if (bath) { const c = o.c % 26; pose = c < 5 ? 'hang' : c < 8 ? 'drink' : c < 11.5 ? 'back' : c < 14 ? 'wave' : c < 17 ? 'spray' : 'hang'; e.lean += ((c > 18 && c < 25 ? .62 * Math.sin((c - 18) / 7 * Math.PI) : 0) - e.lean) * Math.min(1, dt * 1.6); }
      else {
        if (o.left < 0) { const down = o.st === 'graze', s = o.s + (r() - .5) * 2.4; o.st = down ? 'drink' : 'graze'; o.to = spot(b, s, down ? edge(s, o.deep) : 6 + r() * 9); o.look = down ? out + (r() - .5) * .7 : out + 1.2 + r() * 3.6; o.left = (down ? 18 : 15) + r() * 14; o.c = 0; }
        const c = o.c % 9.5; pose = o.st === 'drink' ? c < 3.4 ? 'drink' : c < 5.8 ? 'sip' : c < 8 && o.left < 8 ? 'back' : 'drink' : c < 3.6 ? 'pick' : c < 5.4 ? 'sip' : 'hang';
      }
      // walking: turn first, then go; slow down on arriving
      const dx = o.to[0] - o.x, dz = o.to[2] - o.z, d = Math.hypot(dx, dz), go = d > (o.v > .1 ? .35 : .9), a = Math.atan2(dx, dz), off = Math.abs(Math.atan2(Math.sin(a - e.h), Math.cos(a - e.h))), want = go ? Math.min(top, .3 + d * .5) * clamp(1.5 - off, .12, 1) : 0; o.v += (want - o.v) * Math.min(1, dt * 1.8); const was = e.h; e.h = turn(e.h, go ? a : o.look, dt * (o.job === 'calf' ? 1.3 : .55) * (go ? 1 : .6)); e.turn = clamp((e.h - was) / dt * .5, -.4, .4); const spin = Math.abs(e.h - was) / dt * .5; if (go) pose = o.job === 'calf' && Math.sin(o.c) > .5 ? 'wave' : 'hang';
      o.x += Math.sin(e.h) * o.v * dt; o.z += Math.cos(e.h) * o.v * dt;
      // nobody walks through anybody: the smaller one steps aside (each is two circles, shoulder and hip)
      for (const q of L) if (q !== o && q.e.s > e.s) for (const i of [.75, -.75]) for (const j of [.75, -.75]) { const ax = o.x + Math.sin(e.h) * i * e.s - q.x - Math.sin(q.e.h) * j * q.e.s, az = o.z + Math.cos(e.h) * i * e.s - q.z - Math.cos(q.e.h) * j * q.e.s, l = Math.hypot(ax, az) || .01, k = .72 * (e.s + q.e.s) - l; if (k > 0) { const w = Math.min(k, dt * 2.2); o.x += ax / l * w; o.z += az / l * w; } }
      const f = .85 * e.s, y = (x, z) => W.base(x, z), y1 = y(o.x + Math.sin(e.h) * f, o.z + Math.cos(e.h) * f), y2 = y(o.x - Math.sin(e.h) * f, o.z - Math.cos(e.h) * f); e.g.position.set(o.x, Math.max((y1 + y2) / 2, y0 - 1.7 * e.s) - .02 - Math.abs(e.lean) * .5, o.z); e.g.rotation.set(-Math.atan2(y1 - y2, 2 * f) * .8, e.h, 0, 'YXZ'); moveElephant(e, dt, pose, Math.max(o.v, spin * .7)); o.pose = pose; return pose;
    };
    W.live.push((dt, p, spray, splash) => {
      const far = Math.hypot(p.x - b.x, p.z - b.z); G.visible = far < 700; if (far > 330) return; dt = Math.min(dt, .08);
      for (const o of L) {
        const was = o.pose, pose = act(o, dt); if (pose !== was) o.hold = 0; o.hold = (o.hold || 0) + dt;
        if (far < 190 && o.hold > 1.3 && o.hold < 3 && (pose === 'back' || pose === 'spray')) { o.e.tip.getWorldPosition(V); o.e.J.t7.getWorldPosition(V2); V2.subVectors(V, V2).normalize(); for (let i = 0; i < 3; i++) { const v = 4 + Math.random() * 2.2, j = () => (Math.random() - .5) * 1.3; spray.L.push({ x: V.x, y: V.y, z: V.z, vx: V2.x * v + j(), vy: V2.y * v + .8 + j(), vz: V2.z * v + j(), s: .025 + Math.random() * .045, t: 0, end: y0 - .05 }); } spray.trim(); }
        const g = o.e.g.position, wading = g.y < y0 - .12 && (o.v > .25 || o.job === 'bath'); if (far < 190 && wading && (o.d -= dt) < 0) { const roll = o.e.lean > .2; o.d = roll ? .7 : o.job === 'bath' ? 2.4 + Math.random() * 3 : .75; const e = Math.random() < .5 ? .5 : -.5, h = o.e.h, f = Math.random() < .5 ? .7 : -.9; spray.splash(g.x + Math.sin(h) * f + Math.cos(h) * e, y0, g.z + Math.cos(h) * f - Math.sin(h) * e, roll ? .5 : .2); if (far < 90) splash?.(roll ? .3 : .12); }
      }
    });
  }
}
