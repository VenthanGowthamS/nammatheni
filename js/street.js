// The sounds of the street, heard from the side they stand on: the kothu parotta griddle, the bus stand, sellers calling, temple bells.
// Voices and sounds were made with ElevenLabs and kept here as one file; the kothu beat keeps the hands' own timing, with short breaks put in.
const CLIP = { kothu: [0.25, 14.2752], stand: [15.0252, 28.5252], bell: [29.025, 33.525], madurai: [33.775, 37.155], dindigul: [37.405, 41.115], cumbum: [41.365, 44.505], periyakulam: [44.755, 47.815], tea: [48.065, 50.725], kothucall: [50.975, 53.785], malli: [54.035, 57.895], mango: [58.145, 61.685], poo: [61.935, 63.275], fruit: [63.525, 66.645] };
const LOOPS = { kothu: { r: 62, v: 1.05 }, stand: { r: 85, v: .6 } };
// who calls what: how far it carries, how loud, and the least and most seconds between calls
const CALLS = { stand: { k: ['madurai', 'dindigul', 'cumbum', 'periyakulam'], r: 70, v: 1, gap: [2, 4.5] }, flower: { k: ['malli', 'malli', 'poo'], r: 42, v: .95, gap: [5, 9] }, fruit: { k: ['mango', 'fruit'], r: 40, v: .9, gap: [6, 11] }, tea: { k: ['tea'], r: 38, v: .9, gap: [7, 13] }, kothu: { k: ['kothucall'], r: 45, v: .85, gap: [9, 15] }, bell: { k: ['bell'], r: 75, v: .8, gap: [10, 18] } };
const near = (d, r) => { const f = Math.max(0, 1 - d / r); return f * (.35 + .65 * f); };

// every spot in an area that makes a sound
export function streetSpots(W) {
  const L = [], add = (kind, x, z) => { if (!L.some(s => s.kind === kind && Math.hypot(s.x - x, s.z - z) < 45)) L.push({ kind, x, z, next: 0, last: '' }); }, at = k => (W.places || []).find(q => q.key === k);
  const put = (kind, ...keys) => { for (const k of keys) { const q = at(k); if (q) add(kind, q.x, q.z); } };
  put('kothu', 'naagar'); if (W.id === 'theni') put('stand', 'oldbus', 'newbus'); put('bell', 'pethatchi', 'veera', 'kanni', 'pillaiyar', 'velappar'); put('tea', 'station', 'mettu', 'mstand'); put('flower', 'pethatchi', 'veera');
  for (const v of W.sellers || []) add(...v);
  // shops along the road whose own boards say so
  for (const c of W.bchunks?.values() || []) for (const b of c) { const n = b.name?.en || ''; if (/PAROTTA/.test(n)) add('kothu', b.x, b.z); else if (/TEA STALL/.test(n)) add('tea', b.x, b.z); else if (/FLOWER/.test(n)) add('flower', b.x, b.z); else if (/^FRUITS|FRUITS$/.test(n)) add('fruit', b.x, b.z); }
  return L;
}

export class Street {
  constructor(AC, out) { this.AC = AC; this.out = out; this.buf = null; this.asked = false; this.loops = {}; this.call = null; this.free = 0; this.W = null; this.spots = []; this.scan = 0; }
  load() { if (this.asked) return; this.asked = true; fetch('audio/street.mp3').then(r => { if (!r.ok) throw Error('no street file'); return r.arrayBuffer(); }).then(b => this.AC.decodeAudioData(b)).then(b => { this.buf = b; }).catch(e => { console.warn(e); setTimeout(() => { this.asked = false; }, 20000); }); }
  voice(clip, loop) {
    const A = this.AC, s = A.createBufferSource(), g = A.createGain(), [a, b] = CLIP[clip]; s.buffer = this.buf; g.gain.value = 0; s.connect(g); let pan = null; if (A.createStereoPanner) { pan = A.createStereoPanner(); g.connect(pan); pan.connect(this.out); } else g.connect(this.out);
    if (loop) { s.loop = true; s.loopStart = a; s.loopEnd = b; s.start(0, a + Math.random() * (b - a) * .5); } else s.start(0, a, b - a); return { s, g, pan, off: () => { try { s.stop(); } catch { /* already over */ } s.disconnect(); g.disconnect(); pan?.disconnect(); } };
  }
  // busy: somebody else is speaking (the conductor), so the sellers wait
  tick({ t, dt, on, W, x, z, face, busy }) {
    if (W !== this.W) { this.W = W; this.spots = []; this.scan = 0; for (const k in this.loops) { this.loops[k].off(); delete this.loops[k]; } this.call?.off(); this.call = null; }
    if (on && (this.scan -= dt) < 0) { this.scan = 6; for (const s of streetSpots(W)) if (!this.spots.some(o => o.kind === s.kind && Math.hypot(o.x - s.x, o.z - s.z) < 45)) this.spots.push(s); }
    const side = s => { const dx = s.x - x, dz = s.z - z; return -(dx * Math.cos(face) - dz * Math.sin(face)) / Math.max(6, Math.hypot(dx, dz)); }, far = s => Math.hypot(s.x - x, s.z - z);
    if (!this.buf) { if (on && this.spots.some(s => far(s) < 220)) this.load(); return; }
    const aim = (v, s, r, vol) => { v.g.gain.setTargetAtTime(on ? vol * near(far(s), r) : 0, t, .12); v.pan?.pan.setTargetAtTime(side(s) * .85, t, .1); };
    for (const k in LOOPS) {
      const o = LOOPS[k]; let s = null, d = o.r; for (const q of this.spots) if (q.kind === k && far(q) < d) { d = far(q); s = q; }
      let v = this.loops[k]; if (s && on && !v) v = this.loops[k] = this.voice(k, true); if (!v) continue;
      if (s) { v.gone = 0; aim(v, s, o.r, o.v); } else { v.g.gain.setTargetAtTime(0, t, .15); if ((v.gone = (v.gone || 0) + dt) > 1.5) { v.off(); delete this.loops[k]; } }
    }
    if (this.call) { const c = this.call; if (t > c.end) { c.off(); this.call = null; this.free = t + .5; } else aim(c, c.at, c.r, c.v); }
    if (!on || this.call || busy || t < this.free) return;
    let best = null, bv = .04; for (const s of this.spots) { const c = CALLS[s.kind]; if (!c || t < s.next) continue; const v = near(far(s), c.r) * c.v; if (v > bv) { bv = v; best = s; } } if (!best) return;
    const c = CALLS[best.kind]; let k; do k = c.k[Math.floor(Math.random() * c.k.length)]; while (k === best.last && new Set(c.k).size > 1); best.last = k; const n = CLIP[k][1] - CLIP[k][0];
    this.call = Object.assign(this.voice(k), { at: best, r: c.r, v: c.v, k, end: t + n + .05 }); this.call.g.gain.value = bv; if (this.call.pan) this.call.pan.pan.value = side(best) * .85; best.next = t + n + c.gap[0] + Math.random() * (c.gap[1] - c.gap[0]);
  }
}
