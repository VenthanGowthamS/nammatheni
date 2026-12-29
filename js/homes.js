// Samadharmapuram and Post Office Odai Street: homes stand wall to wall on both sides of the lanes, with more behind them.
// Street names, colours and trees follow the real streets; the exact homes are imagined.
import { rng, pick, board, Geo } from './kit.js';
import * as THREE from 'three';

const HUES = ['#63c4b0', '#5fc3ad', '#ec9a3c', '#62bd6b', '#c4929c', '#78b8e0', '#f3cf5a', '#f6ecd6', '#f6ecd6', '#b8694c', '#e58f8f', '#a9d08a', '#ffffff', '#d7b3dd'];
const AREA = { theni: { at: [705, -735, 135], names: /^(Post Office Odai|Keerthi|Narendradev) Street$/ } };
const inside = (A, w, x, z) => /Odai/.test(w.name) || Math.hypot(x - A.at[0], z - A.at[1]) < A.at[2];

export function packHomes(W, { put, free, hits, seat }) {
  const A = AREA[W.id]; if (!A) return; const R = rng(4177), lanes = W.ways.filter(w => A.names.test(w.name) || !w.name && w.rank === 1 && w.p.some(i => inside(A, w, W.nx[i], W.nz[i]))), S = new Set(lanes);
  // the loose houses there make way for the packed rows
  const gone = new Set; for (const [k, L] of W.bchunks) { const keep = L.filter(b => !(S.has(b.way) && !b.name && inside(A, b.way, b.x, b.z)) || !gone.add(b.sol)); if (keep.length !== L.length) W.bchunks.set(k, keep); }
  for (const L of W.solid.values()) for (let i = L.length; i--;) if (gone.has(L[i])) L.splice(i, 1);
  for (const s of W.shops) if (s.late) { seat(s); for (const L of W.bchunks.values()) for (const b of L) if (b.name === s) b.hue = s.hue; }
  W.yard ||= [];
  for (const row of [0, 1]) for (const w of lanes) for (const side of [1, -1]) {
    let next = 1 + R() * 3, at = 0, tree = 18 + R() * 25;
    for (let i = 0; i + 1 < w.p.length; i++) {
      const a = w.p[i], b = w.p[i + 1], dx = W.nx[b] - W.nx[a], dz = W.nz[b] - W.nz[a], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, spot = (t, o) => [W.nx[a] + ux * t - uz * o * side, W.nz[a] + uz * t + ux * o * side];
      while (next < at + L) {
        const bw = 5.6 + R() * 2.8, bd = row ? 7 + R() * 2 : 8 + R() * 2.5, t = next - at + bw / 2, [x, z] = spot(t, w.hw + 1 + R() * .5 + bd / 2 + row * 11.2), f = R(), shop = R() < .09;
        if (!inside(A, w, x, z)) { next += bw; continue; }
        if (!row && next > tree) { // a shady tree in the gap between two homes
          const [tx, tz] = spot(next - at + 2.4, w.hw + 1.7); tree = next + 34 + R() * 26; if (free(tx, tz, .4, .4, ux, uz, .9) && !hits(tx, tz, 1, 1, ux, uz)) { W.yard.push([R() < .6 ? 'neem' : 'mango', tx, W.ground(tx, tz) - .1, tz, .62 + R() * .22]); next += 4.6; continue; } }
        next += bw + (R() < .1 ? 1.2 : .12);
        if (W.inClear(x, z, 3) || !free(x, z, bw / 2, bd / 2, ux, uz, .8) || hits(x, z, bw / 2 - .1, bd / 2 - .1, ux, uz)) continue;
        const h = put(x, z, bw, bd, ux, uz, f < .34 ? 1 : f < .8 ? 2 : 3, -side, !row && shop); h.hue = pick(R, HUES); h.way = w;
      }
      at += L;
    }
  }
}

// the name of the area, on a post where Keerthi Street leaves Old GH Road
export function areaBoard(W, G) {
  if (W.id !== 'theni') return; const r = W.road(630, -731); if (!r) return; const { ax, az, dx, dz, w } = r.s, cx = ax + dx * r.t, cz = az + dz * r.t, l = Math.hypot(dx, dz), e = -dz > 0 ? 1 : -1, o = w.hw + 1.9, x = cx - dz / l * o * e, z = cz + dx / l * o * e, y = W.ground(x, z), T = new Geo;
  for (const s of [-1.1, 1.1]) T.tube([x - dz / l * s, y - .5, z + dx / l * s], [x - dz / l * s, y + 4.5, z + dx / l * s], .06, '#c9cdd0', 6);
  const p = new THREE.Mesh(T.done(), W.mPlain); p.castShadow = true; const b = board(['சமதர்மபுரம்', 'SAMADHARMAPURAM'], { w: 3, h: 1.5 }); b.position.set(x, y + 3.75, z); b.rotation.y = Math.atan2(dx, dz); G.add(p, b);
}
