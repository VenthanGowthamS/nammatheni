// Temple music: a recorded festival procession with nadaswaram and thavil, the handbell of the aarti, the conch, and the poojari chanting the god's own name.
// If the recording cannot be fetched, a tune of our own in the five notes of Mohanam is worked out here in the browser and played instead.
import { length } from './clips.js';
const SA = 293.66, NOTE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3], BEAT = .6, RATE = 24000, hz = n => SA * NOTE[(n % 5 + 5) % 5] * 2 ** Math.floor(n / 5);
// each line is one round of eight beats: [note, beats]; null is a breath
const TUNE = [
  [[0, 1.5], [1, .5], [2, 1], [1, .5], [2, .5], [3, 3], [null, 1]],
  [[3, 1], [4, .5], [3, .5], [2, 1], [1, .5], [2, .5], [0, 3], [null, 1]],
  [[2, .5], [3, .5], [4, 1], [5, 2], [4, .5], [5, .5], [6, 1], [5, 1.5], [null, .5]],
  [[7, 1], [6, .5], [5, .5], [4, 1], [5, .5], [4, .5], [3, 2.5], [null, 1.5]],
  [[0, .25], [1, .25], [2, .25], [3, .25], [2, .25], [1, .25], [2, .5], [3, .25], [4, .25], [5, .25], [4, .25], [3, 1], [4, .25], [5, .25], [6, .25], [5, .25], [4, .5], [3, .5], [2, 1.5], [null, .5]],
  [[5, 3], [6, .5], [5, .5], [4, .5], [3, .5], [2, 2], [null, 1]],
  [[3, .5], [2, .5], [1, 1], [2, .5], [1, .5], [0, .5], [-1, .5], [0, 3.5], [null, .5]],
  [[null, 8]]
];
// the thavil: T the deep left head, k the sharp right head, B both; four strokes to a beat
const DRUM = ['T.k.T.kkT.k.T.k.T.kkT.k.B...k.k.', 'T.kkT.k.T.k.TkkkT.kkT.k.B.kkB...'], SOLO = 'TkkTkkTkTkkTkkTkkkkkTkTkB.kkB.B.', LEN = TUNE.length * 8 * BEAT;
const HITS = []; TUNE.forEach((_, i) => { const s = i === TUNE.length - 1 ? SOLO : DRUM[i % 2]; [...s].forEach((c, j) => { if (c !== '.') HITS.push([(i * 8 + j / 4) * BEAT, c]); }); });

async function cook() {
  const A = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.ceil(LEN * RATE), RATE), out = A.createGain(), node = (o, ...to) => { let p = o; for (const n of to) { p.connect(n); p = n; } return o; }, filter = (type, f, q = 1, g = 0) => { const n = A.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = g; return n; }, gain = v => { const n = A.createGain(); n.gain.value = v; return n; };
  out.connect(A.destination); for (const [d, v] of [[.043, .2], [.097, .13]]) { const l = A.createDelay(.2); l.delayTime.value = d; const g = gain(v), f = filter('lowpass', 2600); out.connect(l); l.connect(f); f.connect(g); g.connect(A.destination); }
  const nb = A.createBuffer(1, RATE, RATE), nd = nb.getChannelData(0); let seed = 7; for (let i = 0; i < nd.length; i++) { seed = seed * 16807 % 2147483647; nd[i] = seed / 1073741823.5 - 1; }
  const wave = L => A.createPeriodicWave(new Float32Array(L.length), new Float32Array(L)), reed = wave([0, .55, .8, 1, .85, .6, .5, .3, .34, .2, .16, .1, .08, .05]);
  // the drone: sa and pa, a little apart so that they breathe
  for (const [f, v] of [[SA / 2, .05], [SA / 2 * 1.003, .04], [SA * .75, .032], [SA, .022]]) { const o = A.createOscillator(); o.setPeriodicWave(reed); o.frequency.value = f; node(o, filter('lowpass', 1500), gain(v), out); o.start(); }
  // the pipe: one breath, sliding between the notes, with a slow shake on the long ones
  const o = A.createOscillator(), e = gain(0), l = A.createOscillator(), lg = gain(0), n = A.createBufferSource(), ng = gain(.02); o.setPeriodicWave(reed); node(o, filter('highpass', 260), filter('peaking', 1150, 1.4, 8), filter('peaking', 2900, 1.8, 7), filter('lowpass', 6200), e, gain(.2), out); n.buffer = nb; n.loop = true; node(n, filter('bandpass', 3000, .8), ng, e); l.frequency.value = 5.4; node(l, lg, o.frequency); o.frequency.value = SA;
  let t = 0, was = null; for (const line of TUNE) for (const [k, b] of line) { const d = b * BEAT; if (k == null) e.gain.setTargetAtTime(0, t, .05); else { const f = hz(k); if (was == null) { o.frequency.setValueAtTime(f * .94, t); e.gain.setTargetAtTime(1, t, .03); } else { e.gain.setTargetAtTime(.72, Math.max(0, t - .03), .012); e.gain.setTargetAtTime(1, t + .02, .025); } o.frequency.setTargetAtTime(f, t, was == null ? .035 : .028); lg.gain.setTargetAtTime(0, t, .03); if (d > .5) { lg.gain.setTargetAtTime(f * .016, t + .26, .16); if (d > 1.4) { e.gain.setTargetAtTime(1.18, t + d * .3, .3); e.gain.setTargetAtTime(.85, t + d * .75, .2); } } } was = k; t += d; }
  for (const s of [o, l, n]) s.start();
  // the thavil
  for (const [at, c] of HITS) { const v = at % (8 * BEAT) < .01 ? 1.15 : 1; if (c !== 'k') { const b = A.createOscillator(), g = gain(0); b.frequency.setValueAtTime(168, at); b.frequency.exponentialRampToValueAtTime(82, at + .13); g.gain.setValueAtTime(.62 * v, at); g.gain.exponentialRampToValueAtTime(.001, at + .3); node(b, g, out); b.start(at); b.stop(at + .32); } if (c !== 'T') { const b = A.createOscillator(), g = gain(0); b.type = 'triangle'; b.frequency.setValueAtTime(520, at); b.frequency.exponentialRampToValueAtTime(390, at + .05); g.gain.setValueAtTime(.26 * v, at); g.gain.exponentialRampToValueAtTime(.001, at + .1); node(b, g, out); b.start(at); b.stop(at + .12); } const x = A.createBufferSource(), xg = gain(0); x.buffer = nb; xg.gain.setValueAtTime((c === 'T' ? .16 : .3) * v, at); xg.gain.exponentialRampToValueAtTime(.001, at + (c === 'T' ? .05 : .035)); node(x, filter('bandpass', c === 'T' ? 700 : 3400, .9), xg, out); x.start(at, at % .7); x.stop(at + .06); }
  return A.startRendering ? A.startRendering() : null;
}
// one second of the handbell, shaken nine times
async function jingle() {
  const A = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, RATE, RATE); for (let i = 0; i < 9; i++) for (const [f, v, d] of [[2380, .12, .22], [3570, .1, .16], [5260, .07, .1], [7110, .04, .06]]) { const o = A.createOscillator(), g = A.createGain(), t = i / 9; o.frequency.value = f * (i % 2 ? 1 : 1.012); g.gain.setValueAtTime(v * (i % 2 ? .75 : 1), t); g.gain.exponentialRampToValueAtTime(.0008, Math.min(1, t + d)); o.connect(g); g.connect(A.destination); o.start(t); o.stop(Math.min(1, t + d)); } return A.startRendering();
}

export class Melam {
  constructor(AC, out, clips) { this.AC = AC; this.out = out; this.C = clips; this.at = null; this.st = ''; this.v = 0; this.wait = 0; this.next = 0; }
  load() { if (this.st) return; this.st = 'cooking'; Promise.all([this.C.buf.temple ? null : cook(), jingle()]).then(([a, b]) => { this.tune = a; this.bell = b; this.st = 'ready'; }).catch(e => { console.warn(e); this.st = 'none'; }); }
  play(buf) { const A = this.AC, s = A.createBufferSource(), g = A.createGain(), p = A.createStereoPanner?.(); s.buffer = buf; s.loop = true; g.gain.value = 0; s.connect(g); if (p) { g.connect(p); p.connect(this.out); } else g.connect(this.out); s.start(); return { s, g, p, t0: A.currentTime, off: () => { try { s.stop(); } catch { /* already over */ } s.disconnect(); g.disconnect(); p?.disconnect(); } }; }
  // the recording, and an ear on it that tells when the drum is struck: low for the left head, high for the right
  real() {
    const v = this.C.voice('melam', true), A = this.AC, n = A.createAnalyser(), D = new Uint8Array(256), was = [0, 0], hit = [-9, -9], band = [[2, 7], [40, 110]]; n.fftSize = 512; n.smoothingTimeConstant = 0; v.s.connect(n);
    const ear = now => { n.getByteFrequencyData(D); band.forEach(([a, b], i) => { let e = 0; for (let k = a; k < b; k++) e += D[k]; e /= b - a; if (e > was[i] * 1.16 + 3 && now - hit[i] > .13) hit[i] = now; was[i] += (e - was[i]) * .35; }); return hit; };
    return { s: v.s, g: v.g, p: v.pan, ear, off: v.off };
  }
  // louder as you come near, and a little louder still while the flame is shown
  tick({ t, dt, on, W, x, z, face, busy }) {
    let T = null, d = 95; for (const q of W.holy || []) { const r = Math.hypot(q.x - x, q.z - z); if (q.music && r < d) { d = r; T = q; } }
    if (this.was && this.was !== T) { this.was.beat = null; this.was = null; } if (!T || !on) { if (this.pipe) { this.pipe.g.gain.setTargetAtTime(0, t, .25); this.ring.g.gain.setTargetAtTime(0, t, .08); if ((this.gone = (this.gone || 0) + dt) > 2) { this.pipe.off(); this.ring.off(); this.pipe = this.ring = null; } } if (T) T.beat = null; if (this.song) { this.song.off(); this.song = null; } return; }
    this.gone = 0; if (this.st !== 'ready') { if (this.C.has('melam') || (this.wait += dt) > 12) this.load(); return; } if (!this.pipe) { this.pipe = this.tune ? this.play(this.tune) : this.real(); this.ring = this.play(this.bell); } this.was = T;
    const k = Math.max(0, 1 - d / 95), v = k ** 1.7 * (T.arti ? .95 : .72) * (busy || this.C.talking || this.song ? .4 : 1), dx = T.x - x, dz = T.z - z, side = -(dx * Math.cos(face) - dz * Math.sin(face)) / Math.max(8, d) * .8; this.v = v; this.pipe.g.gain.setTargetAtTime(v, t, .2); this.ring.g.gain.setTargetAtTime(T.ringing ? k ** 2 * .5 : 0, t, .06); for (const q of [this.pipe, this.ring]) q.p?.pan.setTargetAtTime(side, t, .12);
    // the poojari chants while he offers the flowers, and again through the flame
    if (this.song && t > this.song.end) { this.song.off(); this.song = null; } const s = this.song; if (s) { s.g.gain.setTargetAtTime(k ** 2 * (this.C.talking ? .25 : .95), t, .15); s.pan?.pan.setTargetAtTime(side, t, .12); }
    else if (T.chant && d < 60 && !this.C.talking && t > this.next && (T.phase === 'flowers' || T.phase === 'aarti' && T.lit > 5) && this.C.has('melam')) { const c = T.chant[Math.floor(Math.random() * T.chant.length)]; this.song = Object.assign(this.C.voice(c), { end: t + length(c) + .05 }); this.next = t + length(c) + 1.2 + Math.random() * 2; }
    if (this.pipe.ear) { T.beat = this.pipe.ear(T.t); return; }
    // tell the drummer's hands when each head was struck
    const at = (t - this.pipe.t0) % LEN, last = [99, 99]; for (let i = HITS.length; i--;) { const [h, c] = HITS[i]; const ago = (at - h + LEN) % LEN; if (c !== 'k') last[0] = Math.min(last[0], ago); if (c !== 'T') last[1] = Math.min(last[1], ago); } T.beat = [T.t - last[0], T.t - last[1]];
  }
}
