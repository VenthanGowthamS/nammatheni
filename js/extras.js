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
    transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, at: { value: new THREE.Vector3 }, gap: { value: 1 }, tint: { value: new THREE.Color } },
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
