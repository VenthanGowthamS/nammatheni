// Every sound a vehicle makes, built in code: no sound files.
// Each engine is a loop of firing pulses (count, evenness and clatter differ) sent through a fixed "body" filter,
// so a moped rattles, an auto goes pata-pata and a tractor thumps. Times are passed in, so the same code can also render a film.
const VOICES = {
  //        firing/s idle, top   cylinders  uneven  pulse  clatter  body Hz, Q   low-pass shut, open   volume  gears  whine
  bike:    { idle: 11, top: 62, cyl: 1, un: .06, w: .34, clat: .16, body: [150, 1.1], lp: [620, 2600], vol: .302, gears: 4 },
  chetak:  { idle: 20, top: 84, cyl: 2, un: .3, w: .22, clat: .3, body: [430, 1.6], lp: [1100, 3400], vol: .445, gears: 4 },
  tvs:     { idle: 26, top: 104, cyl: 2, un: .34, w: .18, clat: .26, body: [680, 2], lp: [1500, 4200], vol: .349, gears: 1 },
  auto:    { idle: 15, top: 66, cyl: 2, un: .5, w: .2, clat: .34, body: [330, 1.8], lp: [1000, 3000], vol: .516, gears: 4 },
  share:   { idle: 9, top: 38, cyl: 1, un: .1, w: .2, clat: .6, body: [190, 1.5], lp: [1300, 2800], vol: .545, gears: 4 },
  car:     { idle: 24, top: 96, cyl: 4, un: .24, w: .42, clat: .1, body: [120, .9], lp: [420, 1500], vol: .169, gears: 4, whine: .012 },
  maruti:  { idle: 26, top: 118, cyl: 3, un: .16, w: .36, clat: .1, body: [210, 1], lp: [560, 2100], vol: .259, gears: 4 },
  indica:  { idle: 25, top: 92, cyl: 4, un: .14, w: .2, clat: .46, body: [170, 1.2], lp: [1300, 2600], vol: .250, gears: 5 },
  innova:  { idle: 24, top: 82, cyl: 4, un: .06, w: .32, clat: .22, body: [130, .9], lp: [700, 1700], vol: .167, gears: 5, whine: .008 },
  jeep:    { idle: 21, top: 80, cyl: 4, un: .26, w: .22, clat: .5, body: [145, 1.3], lp: [1100, 2700], vol: .242, gears: 4, whine: .03 },
  mini:    { idle: 22, top: 80, cyl: 4, un: .18, w: .24, clat: .42, body: [180, 1.2], lp: [1100, 2400], vol: .302, gears: 5 },
  van:     { idle: 21, top: 76, cyl: 4, un: .2, w: .26, clat: .4, body: [140, 1.2], lp: [900, 2200], vol: .219, gears: 5, whine: .016 },
  bus:     { idle: 20, top: 74, cyl: 4, un: .16, w: .28, clat: .42, body: [110, 1.2], lp: [800, 2100], vol: .212, gears: 5, whine: .03 },
  town:    { idle: 27, top: 92, cyl: 6, un: .12, w: .36, clat: .36, body: [84, 1.1], lp: [620, 1900], vol: .190, gears: 5, whine: .045 },
  lorry:   { idle: 26, top: 86, cyl: 6, un: .2, w: .34, clat: .42, body: [76, 1.2], lp: [640, 1900], vol: .222, gears: 6, whine: .04 },
  tractor: { idle: 10, top: 31, cyl: 3, un: .3, w: .26, clat: .34, body: [98, 1.8], lp: [720, 1700], vol: .438, gears: 1 },
  boat:    { idle: 17, top: 58, cyl: 3, un: .22, w: .3, clat: .2, body: [105, 1.5], lp: [460, 1300], vol: .209, gears: 1 },
  train:   { idle: 34, top: 74, cyl: 8, un: .14, w: .4, clat: .3, body: [62, 1.2], lp: [420, 1100], vol: .268, gears: 1, whine: .02 }
};
const SAME = { milk: 'tvs', mini2: 'mini', mini3: 'mini', kerala: 'town' }, voiceOf = k => VOICES[k] ? k : VOICES[SAME[k]] ? SAME[k] : null;

// loudness of one engine at a speed: engine note climbs, drops at each gear change, climbs again
export function revs(k, v, max, push) { const q = VOICES[voiceOf(k)]; if (!q) return 0; const s = Math.min(1, Math.abs(v) / max), n = q.gears, g = Math.min(n - 1, s * n | 0), w = s * n - g; const r = n === 1 ? s : g === 0 ? w * .82 : .34 + g * .05 + w * (.6 - g * .02); return Math.min(1, Math.max(s < .02 ? (push ? .12 : 0) : .1, r * (push ? 1 : .86))); }

export class Sounds {
  constructor(AC, out) {
    this.AC = AC; this.loops = {}; this.out = out; const n = AC.sampleRate * 2, B = this.noiseB = AC.createBuffer(1, n, AC.sampleRate), d = B.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.me = this.voice(); this.near = [0, 1, 2].map(() => this.voice(true)); this.step = 0; this.last = 0; this.was = 0; this.toot = 5;
  }
  loop(k) {
    if (this.loops[k]) return this.loops[k]; const q = VOICES[k], sr = this.AC.sampleRate, P = Math.round(sr / q.idle), N = q.cyl * Math.max(2, Math.round(12 / q.cyl)), L = P * N, a = new Float32Array(L); let s = 7 + k.length * 131 + k.charCodeAt(0) * 977; const R = () => (s = s * 16807 % 2147483647) / 2147483647, amp = Array.from({ length: q.cyl }, (_, i) => i ? 1 - R() * q.un * 1.6 : 1);
    for (let i = 0; i < N; i++) { const o = i * P + Math.round((R() - .5) * P * .05 * q.un * 4), A = amp[i % q.cyl] * (1 + (R() - .5) * q.un * .5), W = q.w * P; for (let j = 0; j < P * 1.6; j++) { const t = j / W, x = (t < 1 ? Math.sin(Math.PI * t) : -.42 * Math.exp(-(t - 1) * 1.7) * Math.sin(Math.min(1, t - 1) * Math.PI / 2)) + (R() * 2 - 1) * q.clat * Math.exp(-j / (P * .16)); a[(((o + j) % L) + L) % L] += x * A; } }
    let m = 0, e = 0; for (const x of a) m += x; m /= L; for (let i = 0; i < L; i++) { a[i] -= m; e += a[i] * a[i]; } e = .24 / Math.sqrt(e / L); const B = this.AC.createBuffer(1, L, sr), d = B.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.tanh(a[i] * e * 1.4) / 1.4; return this.loops[k] = B;
  }
  voice(pan) { const A = this.AC, b = A.createBiquadFilter(), f = A.createBiquadFilter(), g = A.createGain(), w = A.createOscillator(), wg = A.createGain(); b.type = 'peaking'; b.gain.value = 9; f.type = 'lowpass'; f.Q.value = .5; g.gain.value = 0; w.type = 'triangle'; wg.gain.value = 0; b.connect(f); f.connect(g); const sh = A.createWaveShaper(), md = A.createBiquadFilter(), mg = A.createGain(), C = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; C[i] = Math.tanh(x * 5) - .35 * Math.exp(-x * x * 30); } sh.curve = C; md.type = 'bandpass'; md.Q.value = .55; mg.gain.value = .5; b.connect(sh); sh.connect(md); md.connect(mg); mg.connect(g); const hp = A.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 62; hp.Q.value = .5; g.connect(hp); w.connect(wg); w.start(); const v = { b, f, g, w, wg, md, mg, k: null, src: null, id: null }; if (pan && A.createStereoPanner) { v.p = A.createStereoPanner(); hp.connect(v.p); wg.connect(v.p); v.p.connect(this.out); } else { hp.connect(this.out); wg.connect(this.out); } return v; }
  // put engine k on a voice; the old loop fades before it stops
  set(v, k, t) { if (v.k === k) return; if (v.src) { const s = v.src, e = v.e; e.gain.setTargetAtTime(0, t, .05); s.stop(t + .4); } v.k = k; v.src = v.e = null; if (!k) return; const s = this.AC.createBufferSource(), e = this.AC.createGain(), q = VOICES[k]; s.buffer = this.loop(k); s.loop = true; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + .15); s.connect(e); e.connect(v.b); s.start(t); v.src = s; v.e = e; v.b.frequency.setTargetAtTime(q.body[0], t, .01); v.b.Q.setTargetAtTime(q.body[1], t, .01); v.md.frequency.setTargetAtTime(Math.min(1500, Math.max(520, q.body[0] * 4.2)), t, .01); }
  run(v, t, speed, max, push, level, pan = 0, bend = 1) {
    const q = VOICES[v.k]; if (!q) { v.g.gain.setTargetAtTime(0, t, .08); v.wg.gain.setTargetAtTime(0, t, .08); return; } const r = revs(v.k, speed, max, push), hz = q.idle + (q.top - q.idle) * r, load = push ? 1 : .5;
    v.src.playbackRate.setTargetAtTime(hz / q.idle * bend, t, .09); v.f.frequency.setTargetAtTime(q.lp[0] + (q.lp[1] - q.lp[0]) * Math.min(1, r * .7 + load * .3), t, .1); v.mg.gain.setTargetAtTime((.5 + load * .35) * (1 + Math.min(2, Math.max(0, (190 - q.body[0]) / 50))), t, .1); v.g.gain.setTargetAtTime(level * q.vol * (.5 + r * .3 + load * .2), t, .08); v.w.frequency.setTargetAtTime(Math.max(40, 160 + Math.abs(speed) * 62) * bend, t, .1); v.wg.gain.setTargetAtTime((q.whine || 0) * level * Math.min(1, Math.abs(speed) / 6), t, .12); if (v.p) v.p.pan.setTargetAtTime(pan, t, .1);
  }
  hiss(t, d, v, f0, f1, type = 'bandpass', q = .7) { const A = this.AC, n = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); n.buffer = this.noiseB; n.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.01, d * .1)); g.gain.exponentialRampToValueAtTime(.0001, t + d); n.connect(f); f.connect(g); g.connect(this.out); n.start(t, Math.random()); n.stop(t + d + .03); }
  ring(t, f, d, v) { for (const [m, a, l] of [[1, 1, 1], [2.76, .5, .6], [5.4, .22, .35]]) this.note(t, f * m, d * l, v * a, 'sine'); }
  note(t, f, d, v, type = 'sawtooth', to = f, lp = 0, soft = 0) { const A = this.AC, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + (soft || .006)); if (soft) { g.gain.setValueAtTime(v, t + Math.max(soft, d - .06)); g.gain.linearRampToValueAtTime(.0001, t + d); } else g.gain.exponentialRampToValueAtTime(.0001, t + d); if (lp) { const q = A.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; o.connect(q); q.connect(g); } else o.connect(g); g.connect(this.out); o.start(t); o.stop(t + d + .03); }
  // the ones without an engine: chain and freewheel, paddles, bells, hooves and a dry axle
  walk(k, v, dt, push, t, level = 1) {
    const a = Math.abs(v); if (a < .25) return; this.step += a * dt; const each = { cycle: push ? .34 : .22, pedal: 1.15, bcart: .62, hcart: .72 }[k]; if (!each || this.step < each) return; this.step %= each; const n = this.beat = (this.beat || 0) + 1, L = level;
    if (k === 'cycle') push ? this.hiss(t, .03, .16 * L, 2600, 1900, 'bandpass', 3) : this.hiss(t, .012, .34 * L, 4600, 3800, 'bandpass', 5);
    if (k === 'pedal') { this.hiss(t, .5, .2 * L, 900, 380); this.hiss(t + .12, .3, .1 * L, 2100, 900); if (n % 2) this.note(t, 210, .16, .035 * L, 'triangle', 180, 900); }
    if (k === 'bcart') { this.hiss(t, .1, .3 * L, 230, 90, 'lowpass'); if (n % 2) { this.ring(t + .02, 1180, .55, .06 * L); this.ring(t + .16, 1390, .5, .045 * L); } if (n % 5 === 0) { this.note(t, 310, .34, .03 * L, 'sawtooth', 430, 1300, .05); this.note(t + .36, 420, .26, .024 * L, 'sawtooth', 300, 1300, .05); } }
    if (k === 'hcart') { for (const [o, g] of [[0, 1], [.11, .7]]) { this.hiss(t + o, .05, .85 * g * L, 1250, 800, 'bandpass', 5); this.hiss(t + o, .07, .5 * g * L, 260, 110, 'lowpass'); } if (n % 2) for (let i = 0; i < 3; i++) this.ring(t + i * .07, 2100 + (i * 377) % 700, .22, .02 * L); }
  }
  horn(k, t, v = 1) {
    const pair = (a, b, d, g = .1, at = 0, lp = 3200) => { this.note(t + at, a, d, g * v, 'sawtooth', a, lp, .012); this.note(t + at, b, d, g * v * .85, 'square', b, lp, .012); }, air = (f, at, d, g = .11) => { this.note(t + at, f, d, g * v, 'sawtooth', f, 2700, .03); this.note(t + at, f * 1.006, d, g * v * .7, 'sawtooth', f * 1.006, 2700, .03); this.note(t + at, f * 1.5, d, g * v * .4, 'square', f * 1.5, 2400, .03); };
    switch (k) {
      case 'cycle': case 'pedal': for (const at of [0, .16]) for (let i = 0; i < 5; i++) this.ring(t + at + i * .028, 2150, .4, .05 * v); break;
      case 'bcart': for (let i = 0; i < 6; i++) this.ring(t + i * .11, i % 2 ? 1390 : 1180, .5, .09 * v); break;
      case 'hcart': for (const at of [0, .34]) { this.note(t + at, 330, .24, .17 * v, 'sawtooth', 250, 1100, .02); this.note(t + at, 660, .22, .05 * v, 'square', 500, 1500, .02); } for (let i = 0; i < 6; i++) this.ring(t + i * .08, 2100 + i % 3 * 230, .25, .03 * v); break;
      case 'auto': for (const at of [0, .26]) { this.note(t + at, 410, .2, .17 * v, 'sawtooth', 300, 1400, .015); this.note(t + at, 820, .18, .05 * v, 'square', 610, 1800, .015); } break;
      case 'share': pair(420, 505, .2, .1); pair(420, 505, .32, .1, .28); break;
      case 'chetak': pair(372, 744, .34, .085, 0, 2300); break;
      case 'tvs': case 'milk': pair(560, 1120, .24, .07, 0, 2600); break;
      case 'bike': pair(466, 588, .3, .095); break;
      case 'car': pair(311, 392, .55, .11, 0, 2100); break;
      case 'maruti': pair(494, 622, .26, .085); break;
      case 'indica': pair(440, 554, .34, .095); break;
      case 'innova': pair(392, 494, .4, .105); break;
      case 'jeep': pair(349, 440, .22, .11, 0, 2300); pair(349, 440, .3, .11, .3, 2300); break;
      case 'mini': case 'mini2': case 'mini3': pair(415, 523, .3, .1); break;
      case 'van': pair(370, 466, .36, .1); break;
      case 'tractor': pair(294, 370, .5, .12, 0, 1800); break;
      case 'bus': [523, 659, 784, 659, 784].forEach((f, i) => air(f, i * .14, .15, .075)); break;
      case 'kerala': [392, 523, 392, 523, 659, 523].forEach((f, i) => air(f, i * .16, .17, .085)); break;
      case 'town': air(277, 0, .8, .12); air(349, 0, .8, .09); break;
      case 'lorry': [349, 349, 466, 349, 587].forEach((f, i) => air(f, [0, .17, .34, .55, .72][i], i === 4 ? .42 : .15, .1)); break;
      case 'boat': air(174, 0, 1.1, .15); air(220, 0, 1.1, .08); break;
      case 'train': air(311, 0, 1.3, .15); air(370, 0, 1.3, .12); break;
      default: pair(440, 550, .35, .09);
    }
  }
  brakes(t, v = 1) { this.hiss(t, .5, .2 * v, 5200, 2400, 'highpass', .5); this.hiss(t + .02, .12, .2 * v, 900, 500); }
  // what the rider hears: own vehicle, then the three nearest engines passing by. list: [{ id, k, x, z, v, h, max }]
  tick(o) {
    const { t, dt, on, k, v, max, push, x, z, face, vx = 0, vz = 0, level = 1, list } = o, me = voiceOf(k); this.set(this.me, on ? me : null, t); if (on && me) this.run(this.me, t, v, max, push, level); else this.run(this.me, t, 0, 1, 0, 0); if (on && !me) this.walk(k, v, dt, push, t, level); const a = Math.abs(v); if (on && ['town', 'lorry', 'bus', 'kerala'].includes(k)) { if (a > 3) this.fast = 1; else if (a < .4 && this.fast) { this.fast = 0; this.brakes(t, .8 * level); } }
    if ((this.wait = (this.wait || 0) - dt) > 0) return; this.wait = .12; const best = on ? list.map(q => ({ q, d: Math.hypot(q.x - x, q.z - z) })).filter(e => e.d < 60 && voiceOf(e.q.k)).sort((a, b) => a.d - b.d).slice(0, 3) : [], keep = new Set(best.map(e => e.q.id)), free = this.near.filter(n => !keep.has(n.id));
    for (const e of best) { let n = this.near.find(n => n.id === e.q.id); if (!n) { n = free.pop(); n.id = e.q.id; } this.set(n, voiceOf(e.q.k), t); const dx = e.q.x - x, dz = e.q.z - z, d = Math.max(1, e.d), side = -(dx * Math.cos(face) - dz * Math.sin(face)) / d, away = ((Math.sin(e.q.h) * e.q.v - vx) * dx + (Math.cos(e.q.h) * e.q.v - vz) * dz) / d; this.run(n, t, e.q.v, e.q.max || 15, 0, level * .75 * Math.min(1, 7 / (d + 2)) * Math.min(1, (60 - e.d) / 15), side * .75, 1 / (1 + away / 340)); }
    for (const n of free) if (n.id != null) { n.id = null; this.set(n, null, t); this.run(n, t, 0, 1, 0, 0); }
    if (best.length && (this.toot -= .12) < 0) { this.toot = 5 + Math.random() * 8; const e = best[Math.random() * best.length | 0]; if (e.d < 45 && Math.abs(e.q.v) > 1) this.horn(e.q.k, t + .02, level * .3 * (1 - e.d / 50)); }
  }
}
export const voices = Object.keys(VOICES);
