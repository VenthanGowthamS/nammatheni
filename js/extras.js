// Weather that can be seen and heard, and the bus conductor's voice.
import * as THREE from 'three';

/* ---------- weather ---------- */
export const WX = [['clear', 'Clear', 'வெயில்'], ['mist', 'Mist', 'பனி'], ['rain', 'Rain', 'மழை']];
// Streaks fall in a box that travels with the camera but stay put on the ground as it moves, so riding goes through the rain.
export function makeRain(few) {
  const n = few ? 1100 : 2200, a = new Float32Array(n * 12), e = new Float32Array(n * 8), I = [];
  for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(), k = i * 4; for (let c = 0; c < 4; c++) { a.set([x, y, z], (k + c) * 3); e.set([c & 1 ? 1 : -1, c >> 1], (k + c) * 2); } I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('end', new THREE.BufferAttribute(e, 2)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { t: { value: 0 }, at: { value: new THREE.Vector3 }, gap: { value: 1 }, tint: { value: new THREE.Color } },
    vertexShader: `attribute vec2 end;uniform float t,gap;uniform vec3 at;varying float a;const vec3 B=vec3(32.,20.,32.);
void main(){vec3 q=position*B;q.y-=mod(t*20.,B.y);q.x+=mod(t*2.4,B.x);vec3 w=mod(q-at+B*.5,B)-B*.5+at;vec2 r=w.xz-at.xz;float d=length(r);
w.y-=end.y*.75;w.x+=end.y*.09;w.xz+=vec2(-r.y,r.x)/max(d,.1)*end.x*(.004+d*.0011);
a=smoothstep(gap,gap+1.,d)*(1.-smoothstep(11.,16.,d))*(1.-end.y*.5);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `uniform vec3 tint;varying float a;void main(){if(a<.01)discard;gl_FragColor=vec4(tint,a*.42);}`
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.visible = false; return o;
}
// lays the weather over the light of the hour
export function overcast(wx, { U, sun, hemi, fog, grey }) {
  if (wx === 'clear') return; const rain = wx === 'rain', d = .1 + U.day.value * .9;
  grey.set(rain ? '#8b9aa0' : '#d3dbd8').multiplyScalar(d); U.sky.value.lerp(grey, rain ? .86 : .7); U.hor.value.lerp(grey, rain ? .8 : .75); U.sunC.value.multiplyScalar(rain ? .12 : .4);
  sun.intensity *= rain ? .3 : .5; hemi.intensity *= rain ? .86 : .95; hemi.color.lerp(grey, .5); fog.color.copy(U.hor.value); fog.density = U.fogD.value = rain ? .004 : .015;
}

/* ---------- the conductor (voice made with ElevenLabs) ---------- */
// start and end of each line in audio/conductor.mp3, in seconds
const LINES = { theni: [.08, 3.2], cumbum: [4.52, 8.3], madurai: [9.6, 13.05], inside: [14.36, 17.4], ticket: [18.48, 21.1], oldbus: [22.18, 24], hold: [24.92, 27.5], right: [28.38, 30.5] };
// what he calls out for where the bus is going; nothing for a place he has no line for
const CALL = { Theni: 'theni', Bodi: 'theni', Veerapandi: 'cumbum', Chinnamanur: 'cumbum', Cumbum: 'cumbum', Madurai: 'madurai' };
export const callFor = place => CALL[place] || null;
export class Conductor {
  constructor(AC, out) { this.AC = AC; this.out = out; this.buf = null; this.free = 0; this.src = null; this.asked = false; }
  load() { if (this.asked) return; this.asked = true; fetch('audio/conductor.mp3').then(r => { if (!r.ok) throw Error('no voice file'); return r.arrayBuffer(); }).then(b => this.AC.decodeAudioData(b)).then(b => { this.buf = b; }).catch(e => { console.warn(e); setTimeout(() => { this.asked = false; }, 30000); }); }
  // one line at a time: a new one waits its turn or is left out
  say(k, level = 1) {
    this.load(); const L = LINES[k], t = this.AC.currentTime; if (!L || !this.buf || t < this.free || level < .04) return false;
    const s = this.AC.createBufferSource(), g = this.AC.createGain(), d = L[1] - L[0]; s.buffer = this.buf; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + .03); g.gain.setValueAtTime(level, t + d - .08); g.gain.linearRampToValueAtTime(0, t + d);
    s.connect(g); g.connect(this.out); s.start(t, L[0], d); this.free = t + d + .5; this.src = s; return true;
  }
  stop() { try { this.src?.stop(); } catch { } this.src = null; this.free = 0; }
}

/* ---------- hitting another vehicle, the way the films do it (voice made with ElevenLabs) ---------- */
// four shouts of "dishyum!" and one "damaal!" in audio/dishum.mp3, start and end in seconds
const HITS = [[0, 1.06], [1.95, 2.62], [2.76, 3.8], [6.22, 7.12]], HARD = [4.6, 5.38];
export class Dishum {
  constructor(AC, out, noise) { this.AC = AC; this.out = out; this.noise = noise; this.buf = null; this.next = 0; this.last = -1; fetch('audio/dishum.mp3').then(r => { if (!r.ok) throw Error('no voice file'); return r.arrayBuffer(); }).then(b => AC.decodeAudioData(b)).then(b => { this.buf = b; }).catch(e => console.warn(e)); fetch('audio/crash.mp3').then(r => { if (!r.ok) throw Error('no crash file'); return r.arrayBuffer(); }).then(b => AC.decodeAudioData(b)).then(b => { this.crash = b; }).catch(e => console.warn(e)); }
  // into a wall: the recorded crash, or one built here while that is not loaded. big: 1 for a bus or car, less for a cycle
  wall(speed, big = 1) {
    const A = this.AC, t = A.currentTime, k = Math.min(1, .35 + speed / 15) * big;
    if (this.crash) { const s = A.createBufferSource(), g = A.createGain(), f = A.createBiquadFilter(); s.buffer = this.crash; s.playbackRate.value = (big < 1 ? 1.35 : 1.05 - speed / 90) * (.95 + Math.random() * .1); f.type = 'lowpass'; f.frequency.value = 1800 + speed * 900; g.gain.value = 1.1 * k; s.connect(f); f.connect(g); g.connect(this.out); s.start(t); }
    const n = (d, v, f0, f1, type, at = 0) => { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = .8; f.frequency.setValueAtTime(f0, t + at); f.frequency.exponentialRampToValueAtTime(f1, t + at + d); g.gain.setValueAtTime(v * k, t + at); g.gain.exponentialRampToValueAtTime(.001, t + at + d); s.connect(f); f.connect(g); g.connect(this.out); s.start(t + at, Math.random()); s.stop(t + at + d + .02); };
    const o = A.createOscillator(), h = A.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(38, t + .22); h.gain.setValueAtTime(.85 * k, t); h.gain.exponentialRampToValueAtTime(.001, t + .32); o.connect(h); h.connect(this.out); o.start(t); o.stop(t + .34);
    if (!this.crash) { n(.28, .8, 1700, 220, 'bandpass'); n(.14, .5, 3400, 1500, 'bandpass', .05); if (speed > 7) n(.4, .16, 7000, 5200, 'highpass', .1); }
  }
  // the long scrape along a wall
  rub(k) { const A = this.AC; if (!this.r) { if (k < .05) return; const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.value = 900; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.out); s.start(); this.r = { f, g }; } this.r.g.gain.setTargetAtTime(k < .05 ? 0 : k * .3, A.currentTime, .05); this.r.f.frequency.setTargetAtTime(600 + k * 1300 + Math.random() * 300, A.currentTime, .06); }
  // speed in metres a second; a second hit straight after stays quiet
  hit(speed, hard = speed > 13 && Math.random() < .5) {
    const A = this.AC, t = A.currentTime; if (t < this.next) return false; this.next = t + 1.3; const k = Math.min(1, .55 + speed / 28);
    // the punch: a slap of noise and a deep drop
    const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = .6; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(260, t + .16); g.gain.setValueAtTime(.9 * k, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + .22);
    const o = A.createOscillator(), h = A.createGain(); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(42, t + .2); h.gain.setValueAtTime(.8 * k, t); h.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(h); h.connect(this.out); o.start(t); o.stop(t + .32);
    if (this.buf) { let i; do i = Math.floor(Math.random() * HITS.length); while (i === this.last); this.last = i; const [a, b] = hard ? HARD : HITS[i], v = A.createBufferSource(), w = A.createGain(); v.buffer = this.buf; w.gain.value = 1.15 * k; v.connect(w); w.connect(this.out); v.start(t + .03, a, b - a); }
    return true;
  }
}

/* ---------- music on the road: Kevin MacLeod (incompetech.com), CC BY 4.0, re-encoded ---------- */
export const SONGS = [['naraina', 'Naraina'], ['vadodora', 'Vadodora'], ['jalandhar', 'Jalandhar']];
let spot = 0, lastSong = ''; // where the song had got to, should the sound have to start afresh
export class Music {
  constructor(AC, out) { this.AC = AC; const el = this.el = new Audio; el.preload = 'none'; this.g = AC.createGain(); this.g.gain.value = 0; AC.createMediaElementSource(el).connect(this.g); this.g.connect(out); this.song = ''; this.on = false; this.bad = 0; el.onended = () => this.next?.(); el.onerror = () => { if (this.song) { this.bad = performance.now(); } }; el.ontimeupdate = () => { spot = el.currentTime; }; }
  // plays the song, or rests when there is none. Called about twice a second, and from the first tap, which a phone needs
  tend(song, level) {
    const el = this.el, t = this.AC.currentTime; if (!song) { if (!el.paused) { this.g.gain.setTargetAtTime(0, t, .1); el.pause(); } return; } if (this.bad && performance.now() - this.bad < 20000) return; this.bad = 0;
    if (song !== this.song) { this.song = song; el.src = 'music/' + song + '.mp3'; if (song === lastSong && spot > 1) { const at = spot; el.addEventListener('loadedmetadata', () => { el.currentTime = at; }, { once: true }); } lastSong = song; }
    this.g.gain.setTargetAtTime(level, t, .4); if (el.paused) el.play().catch(() => { });
  }
}
