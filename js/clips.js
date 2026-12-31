// Every recorded sound of the places, kept in a few small files. A file is fetched only when you come near a place that needs it.
// Voices and sounds were made with ElevenLabs; the temple music is a real festival procession (see the README). The kothu beat keeps the hands' own timing, with short breaks put in.
// name: [start, end] in seconds
export const FILES = {
  street: { kothu: [.25, 14.2752], stand: [15.0252, 28.5252], bell: [29.025, 33.525], madurai: [33.775, 37.155], dindigul: [37.405, 41.115], cumbum: [41.365, 44.505], periyakulam: [44.755, 47.815], tea: [48.065, 50.725], kothucall: [50.975, 53.785], malli: [54.035, 57.895], mango: [58.145, 61.685], poo: [61.935, 63.275], fruit: [63.525, 66.645] },
  meal: { hello: [.25, 3.65], order: [3.96, 6.96], egg: [7.26, 9.78], hot: [10.08, 12], tear: [12.3, 14.44], more: [14.75, 16.29], bye: [16.59, 18.75], ready: [19.05, 21.42], pour: [21.73, 24.4], stall: [24.9, 34.3], clap1: [34.8, 35.398], clap2: [35.7, 36.298], clap3: [36.6, 37.188] },
  temple: { deepam: [.25, 2.87], take: [3.17, 5.15], go: [5.45, 8.01], sakthi: [8.31, 14.65], siva: [14.96, 19.45], narayana: [19.76, 25.23], ganapathi: [25.54, 31.56], saravana: [31.86, 36.17], conch: [36.47, 41.82], melam: [42.33, 82.33] },
  lake: { jacket: [.25, 3.37], look: [3.67, 7.27], lap: [7.77, 15.17], trumpet: [15.68, 18.68], bathe: [18.98, 22.58] },
  hills: { pick: [.25, 3.31], elam: [3.61, 7.45], fall: [7.95, 17.35], estate: [18.06, 27.46] },
  rail: { rail: [.25, 19.4] },
  town: { veg: [.25, 6.04], coco: [6.34, 9.98], kulfi: [10.28, 14.15], crowd: [14.65, 24.05] }
};
const AT = {}; for (const f in FILES) for (const k in FILES[f]) AT[k] = [f, ...FILES[f][k]];
export const length = k => AT[k][2] - AT[k][1];

export class Clips {
  constructor(AC, out) { this.AC = AC; this.out = out; this.buf = {}; this.asked = {}; this.line = null; this.until = 0; }
  // is this sound here? if not, it is sent for
  has(k) { const f = AT[k][0]; if (this.buf[f]) return true; this.load(f); return false; }
  load(f) { if (this.asked[f]) return; this.asked[f] = true; fetch('audio/' + f + '.mp3').then(r => { if (!r.ok) throw Error('no sound file ' + f); return r.arrayBuffer(); }).then(b => this.AC.decodeAudioData(b)).then(b => { this.buf[f] = b; }).catch(e => { console.warn(e); setTimeout(() => { this.asked[f] = false; }, 20000); }); }
  // one sound, silent until its volume is set
  voice(k, loop) {
    const A = this.AC, s = A.createBufferSource(), g = A.createGain(), [f, a, b] = AT[k]; s.buffer = this.buf[f]; g.gain.value = 0; s.connect(g); let pan = null; if (A.createStereoPanner) { pan = A.createStereoPanner(); g.connect(pan); pan.connect(this.out); } else g.connect(this.out);
    if (loop) { s.loop = true; s.loopStart = a; s.loopEnd = b; s.start(0, a + Math.random() * (b - a) * .5); } else s.start(0, a, b - a); return { s, g, pan, off: () => { try { s.stop(); } catch { /* already over */ } s.disconnect(); g.disconnect(); pan?.disconnect(); } };
  }
  // somebody speaks to you: one line at a time, the newer one wins
  say(k, level = 1) { if (!this.has(k)) return 0; this.hush(); const v = this.line = this.voice(k), t = this.AC.currentTime, n = length(k); v.g.gain.setValueAtTime(level, t); this.until = t + n; v.s.onended = () => { v.off(); if (this.line === v) this.line = null; }; return n; }
  play(k, level = 1) { if (!this.has(k)) return false; const v = this.voice(k); v.g.gain.setValueAtTime(level, this.AC.currentTime); v.s.onended = v.off; return true; }
  hush() { const v = this.line; this.line = null; this.until = 0; if (v) { v.s.onended = null; v.g.gain.setTargetAtTime(0, this.AC.currentTime, .03); setTimeout(v.off, 200); } }
  get talking() { return this.AC.currentTime < this.until; }
}
