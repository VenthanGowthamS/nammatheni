// The sounds of the street, heard from the side they stand on: the kothu parotta griddle, the bus stand, sellers calling, temple bells,
// the railway platform, waterfalls, elephants and the tea hills.
import { length } from './clips.js';
// what keeps on sounding: where, how far it carries, how loud. inside: only while you sit in the shop
const LOOPS = { kothu: { at: 'kothu', r: 62, v: 1.05 }, stall: { at: 'kothu', r: 30, v: .9, inside: true }, stand: { at: 'stand', r: 85, v: .6 }, fall: { at: 'fall', r: 190, v: 1.15 }, crowd: { at: 'crowd', r: 70, v: .8 } };
// who calls what: how far it carries, how loud, and the least and most seconds between calls
const CALLS = {
  stand: { k: ['madurai', 'dindigul', 'cumbum', 'periyakulam'], r: 70, v: 1, gap: [2, 4.5] }, flower: { k: ['malli', 'malli', 'poo'], r: 42, v: .95, gap: [5, 9] }, fruit: { k: ['mango', 'fruit'], r: 40, v: .9, gap: [6, 11] }, tea: { k: ['tea'], r: 38, v: .9, gap: [7, 13] }, kothu: { k: ['kothucall'], r: 45, v: .85, gap: [9, 15] }, bell: { k: ['bell'], r: 75, v: .8, gap: [10, 18] },
  rail: { k: ['rail'], r: 80, v: .85, gap: [40, 65] }, veg: { k: ['veg'], r: 45, v: .95, gap: [6, 11] }, coco: { k: ['coco'], r: 42, v: .9, gap: [8, 14] }, kulfi: { k: ['kulfi'], r: 42, v: .95, gap: [8, 14] }, pick: { k: ['pick'], r: 48, v: 1, gap: [16, 28] }, elam: { k: ['elam'], r: 45, v: 1, gap: [11, 19] }, herd: { k: ['trumpet', 'bathe', 'bathe'], r: 230, v: 1.1, gap: [6, 14] }
};
const near = (d, r) => { const f = Math.max(0, 1 - d / r); return f * (.35 + .65 * f); };

// every spot in an area that makes a sound
export function streetSpots(W) {
  const L = [], add = (kind, x, z) => { if (!L.some(s => s.kind === kind && Math.hypot(s.x - x, s.z - z) < 45)) L.push({ kind, x, z, next: 0, last: '' }); }, at = k => (W.places || []).find(q => q.key === k);
  const put = (kind, ...keys) => { for (const k of keys) { const q = at(k); if (q) add(kind, ...(kind === 'stand' && q.hear || [q.x, q.z])); } };
  put('kothu', 'naagar', 'everest'); if (W.id === 'theni') { put('stand', 'oldbus', 'newbus'); put('rail', 'station'); put('crowd', 'station', 'uzhavar'); put('veg', 'uzhavar'); put('kulfi', 'kulfi'); } put('bell', 'pethatchi', 'kandha', 'meen', 'veera', 'kanni', 'pillaiyar', 'velappar'); put('tea', 'station', 'mettu', 'mstand'); put('flower', 'pethatchi', 'veera');
  put('fall', 'pillaiyar', 'fallsv', 'spill', 'sfalls'); put('elam', 'elam'); put('pick', 'teaest', 'teamuseum', 'photo'); if (W.herd) add('herd', W.herd.x, W.herd.z);
  for (const v of W.sellers || []) add(...v);
  // shops along the road whose own boards say so
  for (const c of W.bchunks?.values() || []) for (const b of c) { const n = b.name?.en || ''; if (/PAROTTA/.test(n)) add('kothu', b.x, b.z); else if (/TEA STALL/.test(n)) add('tea', b.x, b.z); else if (/FLOWER/.test(n)) add('flower', b.x, b.z); else if (/^FRUITS|FRUITS$/.test(n)) add('fruit', b.x, b.z); }
  return L;
}

export class Street {
  constructor(AC, clips) { this.AC = AC; this.C = clips; this.loops = {}; this.call = null; this.free = 0; this.W = null; this.spots = []; this.scan = 0; }
  // busy: somebody else is speaking (the conductor), so the sellers wait. air: sounds that go with you, such as { lap: .8 }
  tick({ t, dt, on, W, x, z, face, busy, inside, air = {} }) {
    const C = this.C;
    if (W !== this.W) { this.W = W; this.spots = []; this.scan = 0; for (const k in this.loops) { this.loops[k].off(); delete this.loops[k]; } this.call?.off(); this.call = null; }
    if (on && (this.scan -= dt) < 0) { this.scan = 6; for (const s of streetSpots(W)) if (!this.spots.some(o => o.kind === s.kind && Math.hypot(o.x - s.x, o.z - s.z) < 45)) this.spots.push(s); }
    const side = s => { const dx = s.x - x, dz = s.z - z; return -(dx * Math.cos(face) - dz * Math.sin(face)) / Math.max(6, Math.hypot(dx, dz)); }, far = s => Math.hypot(s.x - x, s.z - z), low = C.talking ? .45 : 1;
    // sent for in good time, before you are there
    if (on) for (const s of this.spots) if (far(s) < Math.max(220, (CALLS[s.kind]?.r || 0) + 60)) { if (CALLS[s.kind]) C.has(CALLS[s.kind].k[0]); else C.has(s.kind); }
    const aim = (v, s, r, vol) => { v.g.gain.setTargetAtTime(on ? vol * near(far(s), r) : 0, t, .12); v.pan?.pan.setTargetAtTime(side(s) * .85, t, .1); };
    for (const k in LOOPS) {
      const o = LOOPS[k]; let s = null, d = o.r; if (!o.inside || inside) for (const q of this.spots) if (q.kind === o.at && far(q) < d) { d = far(q); s = q; }
      let v = this.loops[k]; if (s && on && !v && C.has(k)) v = this.loops[k] = C.voice(k, true); if (!v) continue;
      if (s) { v.gone = 0; aim(v, s, o.r, o.v * low * (inside && k === 'kothu' ? .5 : 1)); } else { v.g.gain.setTargetAtTime(0, t, .15); if ((v.gone = (v.gone || 0) + dt) > 1.5) { v.off(); delete this.loops[k]; } }
    }
    for (const k of ['lap', 'estate']) {
      const want = on ? (air[k] || 0) * low : 0; let v = this.loops[k]; if (want > .02 && !v && C.has(k)) v = this.loops[k] = C.voice(k, true); if (!v) continue;
      v.g.gain.setTargetAtTime(want, t, .4); if (want > .02) v.gone = 0; else if ((v.gone = (v.gone || 0) + dt) > 3) { v.off(); delete this.loops[k]; }
    }
    if (this.call) { const c = this.call; if (t > c.end) { c.off(); this.call = null; this.free = t + .5; } else aim(c, c.at, c.r, c.v * low); }
    if (!on || this.call || busy || C.talking || t < this.free) return;
    let best = null, bv = .04; for (const s of this.spots) { const c = CALLS[s.kind]; if (!c || t < s.next || !C.has(c.k[0])) continue; const v = near(far(s), c.r) * c.v; if (v > bv) { bv = v; best = s; } } if (!best) return;
    const c = CALLS[best.kind]; let k; do k = c.k[Math.floor(Math.random() * c.k.length)]; while (k === best.last && new Set(c.k).size > 1 && Math.random() < .8); best.last = k; const n = length(k);
    this.call = Object.assign(C.voice(k), { at: best, r: c.r, v: c.v, k, end: t + n + .05 }); this.call.g.gain.value = bv; if (this.call.pan) this.call.pan.pan.value = side(best) * .85; best.next = t + n + c.gap[0] + Math.random() * (c.gap[1] - c.gap[0]);
  }
}
