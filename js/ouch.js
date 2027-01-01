// A short cry when somebody is bumped: "aiyo!" or "amma!". No recording: a buzzing throat and three moving resonances, the way a voice works.
const F = { a: [800, 1230, 2600], i: [330, 2200, 3000], o: [470, 860, 2450], m: [250, 1050, 2200] };
// each word: [seconds, sound, loudness, pitch against the speaker's own]
const WORDS = { aiyo: [[0, 'a', 0, 1.1], [.035, 'a', 1, 1.5], [.11, 'a', 1, 1.75], [.19, 'i', .7, 1.6], [.28, 'o', .95, 1.4], [.42, 'o', .6, 1.05], [.56, 'o', 0, .85]], amma: [[0, 'a', 0, 1.15], [.03, 'a', 1, 1.6], [.13, 'a', .9, 1.7], [.18, 'm', .35, 1.55], [.27, 'm', .35, 1.45], [.32, 'a', 1, 1.5], [.46, 'a', .6, 1.1], [.6, 'a', 0, .85]] };
export function ouch(A, out, who = 'man', level = .5, pan = 0, word = Math.random() < .55 ? 'aiyo' : 'amma', t = A.currentTime) {
  const [f0, size] = { man: [150, 1], woman: [235, 1.16], child: [300, 1.3] }[who] || [150, 1], W = WORDS[word], end = t + W.at(-1)[0], base = f0 * (.93 + Math.random() * .14), g = A.createGain(), buzz = A.createOscillator(), sub = A.createOscillator(), mix = A.createGain(); let last = g;
  buzz.type = 'sawtooth'; sub.type = 'triangle'; const sg = A.createGain(); sg.gain.value = .5; buzz.connect(mix); sub.connect(sg); sg.connect(mix);
  F.a.forEach((_, i) => { const b = A.createBiquadFilter(), v = A.createGain(); b.type = 'bandpass'; b.Q.value = [6, 9, 10][i]; v.gain.value = [1.5, 1, .55][i]; W.forEach(([at, s], j) => j ? b.frequency.linearRampToValueAtTime(F[s][i] * size, t + at) : b.frequency.setValueAtTime(F[s][i] * size, t)); mix.connect(b); b.connect(v); v.connect(g); });
  W.forEach(([at, , v, p], j) => { if (j) { g.gain.linearRampToValueAtTime(v * level, t + at); for (const o of [buzz, sub]) o.frequency.linearRampToValueAtTime(base * p, t + at); } else { g.gain.setValueAtTime(0, t); for (const o of [buzz, sub]) o.frequency.setValueAtTime(base * p, t); } });
  if (A.createStereoPanner) { last = A.createStereoPanner(); last.pan.value = pan; g.connect(last); } last.connect(out); for (const o of [buzz, sub]) { o.start(t); o.stop(end + .03); } buzz.onended = () => { mix.disconnect(); last.disconnect(); }; return end - t;
}
