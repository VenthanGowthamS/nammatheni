// A person with joints: walks, runs, jumps, dives, swims and pedals. Forward is +z, the hips are the pivot.
import * as THREE from 'three';
import { Geo, SPH, ICO, clamp, lerp, smooth } from './kit.js';
import { handGeo, SKIN, faceMat, headGeo, frame, torso, drape, SARI, SHEM, VESHTI, VHEM, FROCK } from './people.js';

const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const HIP = .95, keys = ['aL', 'aR', 'eL', 'eR', 'lL', 'lR', 'kL', 'kR', 'tw', 'sp'];
export class Body {
  constructor({ shirt = '#ffc21a', legs = '#27406b', bare = false, girl = false, sari = false, veshti = false, bag = null, s = 1, v = null } = {}) {
    if (sari) legs = shirt; else if (veshti) legs = '#f8f4e8'; v ??= sari ? 2 : s < .9 || girl ? 3 : bare || veshti ? 0 : 1; const skin = SKIN[v];
    const g = this.g = new THREE.Group, mesh = (G, p, x, y, z) => { const m = new THREE.Mesh(G.done(), mat); m.castShadow = true; m.position.set(x, y, z); p.add(m); return m; }; g.rotation.order = 'YXZ'; g.scale.setScalar(s); this.s = s; g.userData.own = 1; const top = bare ? skin : shirt;
    let G = new Geo; G.add(SPH, legs, 0, 0, 0, 0, 0, 0, .145, .12, .1); const F = frame([0, .05, 0], [0, .54, 0]); torso(G, top, F, sari, false, bare); G.limb([0, .47, -.008], [0, .59, 0], .1, .057, skin, 11); G.tube([0, .55, 0], [0, .66, .012], .055, skin, 11); const hd = this.head = new THREE.Mesh(headGeo(v, 2), faceMat()); hd.castShadow = true; hd.position.set(0, .735, .025); g.add(hd); if (s < .9) hd.scale.setScalar(1.12); if (sari) { G.add(SARI[0], shirt, 0, -.97, 0); G.add(SHEM[0], '#ffd45a', 0, -.97, 0); drape(G, shirt, '#ffd45a', F); } if (veshti) { G.add(VESHTI[0], '#f8f4e8', 0, -.95, 0); G.add(VHEM[0], '#c8102e', 0, -.95, 0); }
    if (girl) { G.add(FROCK[0], legs, 0, -.93, 0); for (const e of [1, -1]) { G.tube([e * .08, .76, -.08], [e * .13, .48, -.12], .026, '#17120f'); G.add(SPH, '#e23d3d', e * .13, .48, -.12, 0, 0, 0, .035); G.add(SPH, '#e23d3d', e * .08, .77, -.09, 0, 0, 0, .03); } } if (bag) G.box(0, .1, -.24, .3, .36, .17, bag);
    this.trunk = mesh(G, g, 0, 0, 0); const J = this.j = {}, limb = (k, p, x, y, r0, k0, r1, k1, L) => { const a = new THREE.Group; a.position.set(x, y, 0); p.add(a); G = new Geo; const two = k0 !== k1, hem = k === 'l' ? .9 : .8; if (two) { G.limb([0, -L * .5, 0], [0, -L, 0], r1 * 1.16, r1 * 1.08, k1, 10); G.add(SPH, k1, 0, -L, 0, 0, 0, 0, r1 * 1.1); G.limb([0, 0, 0], [0, -L * hem, 0], r0 * 1.1, k === 'l' ? r0 * .96 : r0 * .9, k0, 12); } else { G.limb([0, 0, 0], [0, -L, 0], r0 * 1.12, r0 * (k === 'l' ? .76 : .92), k0, 10); G.add(SPH, k0, 0, -L, 0, 0, 0, 0, r0 * .78); } G.add(SPH, k0, 0, 0, 0, 0, 0, 0, r0 * 1.1); mesh(G, a, 0, 0, 0); const b = new THREE.Group; b.position.y = -L; a.add(b); G = new Geo; G.limb([0, 0, 0], [0, -L * .93, 0], r1 * 1.08, r1 * .7, k1, 9); G.add(SPH, k1, 0, 0, 0, 0, 0, 0, r1 * 1.08); k === 'l' ? G.add(SPH, bare ? skin : '#2a1d16', 0, -L, .05, 0, 0, 0, .05, .04, .12) : G.add(handGeo(x > 0 ? 1 : -1, 0, 0), skin, 0, -L * .9, 0, 0, 0, 0, 1.14); mesh(G, b, 0, 0, 0); return [a, b]; };
    for (const [n, e] of [['L', 1], ['R', -1]]) { [J['a' + n], J['e' + n]] = limb('a', g, e * .18, .432, .066, top, .043, skin, .29); [J['l' + n], J['k' + n]] = limb('l', g, e * .1, 0, .085, legs, .058, skin, .46); }
    this.now = Object.fromEntries(keys.map(k => [k, 0])); this.ph = Math.random() * 6; this.t = Math.random() * 9;
  }
  pose(kind, v, dt) {
    const a = Math.abs(v), q = Object.fromEntries(keys.map(k => [k, 0])), run = smooth((a - 2.4) / 2.5); this.t += dt; const t = this.t; q.sp = .1; let rate = 12;
    if (kind === 'walk') { this.ph += dt * v * lerp(3.3, 2.25, run); const s = Math.sin(this.ph), c = Math.cos(this.ph), A = Math.min(1, a / 1.3) * lerp(.5, .95, run); q.lL = -s * A; q.lR = s * A; q.kL = (.12 + Math.max(0, -c) * lerp(.6, 1.7, run)) * Math.min(1, a); q.kR = (.12 + Math.max(0, c) * lerp(.6, 1.7, run)) * Math.min(1, a); q.aL = s * A * .9; q.aR = -s * A * .9; q.eL = q.eR = -.15 - run * 1.35; if (a < .1) { q.aL = q.aR = Math.sin(t * 1.6) * .03; } this.bob = Math.abs(s) * .05 * run; rate = 18; }
    else if (kind === 'air') { q.lL = -.7; q.lR = .3; q.kL = 1; q.kR = .7; q.aL = -2.1; q.aR = -1.9; q.sp = .5; }
    else if (kind === 'ready') { q.aL = q.aR = -2.9; q.kL = q.kR = .25; q.lL = q.lR = -.15; rate = 6; }
    else if (kind === 'tuck') { q.lL = q.lR = -2.1; q.kL = q.kR = 2.3; q.aL = q.aR = -1; q.eL = q.eR = -1.1; rate = 16; }
    else if (kind === 'dive') { q.aL = q.aR = -3.08; q.sp = -.12; rate = 14; }
    else if (kind === 'swim') { const f = t * lerp(3, 6.5, Math.min(1, a / 2)); q.aL = -f % 6.283; q.aR = -(f + Math.PI) % 6.283; const k = Math.sin(t * 13) * .32; q.lL = k; q.lR = -k; q.kL = .15 + Math.max(0, k); q.kR = .15 + Math.max(0, -k); rate = 0; }
    else if (kind === 'tread') { q.aL = -.7 + Math.sin(t * 4) * .4; q.aR = -.7 - Math.sin(t * 4) * .4; q.sp = 1.1; q.lL = Math.sin(t * 5) * .4 - .3; q.lR = -Math.sin(t * 5) * .4 - .3; q.kL = q.kR = .8; }
    else if (kind === 'pray') { q.aL = q.aR = -.72; q.eL = q.eR = -1.62; q.sp = -.36; rate = 5; }
    else if (kind === 'sit') { q.lL = q.lR = -1.5; q.kL = q.kR = 1.4; q.aL = q.aR = -.5; q.eL = q.eR = -.7; }
    else if (kind === 'pedal') { this.ph += dt * v * 2.6; const s = Math.sin(this.ph), c = Math.cos(this.ph); q.lL = -1.35 + s * .28; q.lR = -1.35 - s * .28; q.kL = .95 + c * .35; q.kR = .95 - c * .35; q.aL = q.aR = -.8; q.eL = q.eR = -.4; rate = 0; }
    else if (kind === 'cheer') { const s = Math.sin(t * 9) * .3; q.aL = -2.7 + s; q.aR = -2.7 - s; q.sp = .35; this.bob = Math.abs(Math.sin(t * 6)) * .1; }
    const k = rate ? 1 - Math.exp(-dt * rate) : 1, n = this.now; for (const i of keys) n[i] += (q[i] - n[i]) * k; if (kind !== 'walk' && kind !== 'cheer') this.bob = 0;
    for (const i of keys.slice(0, 8)) this.j[i].rotation.x = n[i]; this.j.aL.rotation.z = n.sp; this.j.aR.rotation.z = -n.sp; const up = kind === 'swim' ? -.95 : kind === 'tuck' ? .5 : 0; this.head.rotation.x += (up - this.head.rotation.x) * Math.min(1, dt * 8);
  }
  // y is the height of the feet when standing
  place(x, y, z, h, pitch = 0) { this.g.position.set(x, y + (HIP + (this.bob || 0)) * this.s, z); this.g.rotation.set(pitch, h, 0, 'YXZ'); }
}

/* ---------- drops, foam and bubbles ---------- */
export class Spray {
  constructor(scene, n = 260) { this.n = n; this.m = new THREE.InstancedMesh(ICO, new THREE.MeshBasicMaterial({ color: '#eefaff', transparent: true, opacity: .85, depthWrite: false }), n); this.m.frustumCulled = false; this.m.count = 0; scene.add(this.m); this.L = []; this.M = new THREE.Matrix4; this.rings = []; const g = new THREE.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2); for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false })); r.visible = false; r.renderOrder = 3; scene.add(r); this.rings.push({ r, t: 9 }); } }
  splash(x, y, z, k = 1) { for (let i = 0; i < 90 * k; i++) { const a = Math.random() * 6.283, r = Math.random(), up = (3 + Math.random() * 6.5) * k ** .5; this.L.push({ x: x + Math.cos(a) * r * .3, y, z: z + Math.sin(a) * r * .3, vx: Math.cos(a) * (.5 + r * 2.4), vy: up * (1 - r * .5), vz: Math.sin(a) * (.5 + r * 2.4), s: .02 + Math.random() * .05, t: 0, end: y - .1 }); } for (let i = 0; i < 3; i++) { const q = this.rings.reduce((a, b) => a.t > b.t ? a : b); q.t = -i * .22; q.k = k; q.r.position.set(x, y + .06, z); } this.trim(); }
  bubble(x, y, z, top) { this.L.push({ x: x + (Math.random() - .5) * .5, y, z: z + (Math.random() - .5) * .5, vx: 0, vy: 1.1 + Math.random(), vz: 0, s: .02 + Math.random() * .05, t: Math.random() * 6, end: top, up: 1 }); this.trim(); }
  trim() { if (this.L.length > this.n) this.L.splice(0, this.L.length - this.n); }
  step(dt) {
    this.L = this.L.filter(d => { d.t += dt; if (d.up) { d.x += Math.sin(d.t * 7) * .25 * dt; } else d.vy -= 9.8 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; return d.up ? d.y < d.end : d.y > d.end; });
    this.L.forEach((d, i) => { this.M.makeScale(d.s, d.s * (d.up ? 1 : 1.5), d.s).setPosition(d.x, d.y, d.z); this.m.setMatrixAt(i, this.M); }); this.m.count = this.L.length; this.m.instanceMatrix.needsUpdate = true;
    for (const q of this.rings) { q.t += dt; q.r.visible = q.t > 0 && q.t < 2.4; if (q.r.visible) { const s = (.4 + q.t * 2.6) * (.6 + q.k * .5); q.r.scale.set(s, 1, s); q.r.material.opacity = .7 * (1 - q.t / 2.4); } }
  }
}

/* ---------- moving a person about ---------- */
// p.y is the feet, or 0.95 below the hips when off the ground
export class Walker {
  constructor(body, spray, on = {}) { this.b = body; this.spray = spray; this.on = on; this.reset(); }
  reset() { this.st = 'walk'; this.vy = 0; this.pitch = 0; this.t = 0; this.fx = this.fz = 0; this.cool = 0; }
  ahead(W, p) { for (const d of [3, 4.5, 6]) { const x = p.x + Math.sin(p.h) * d, z = p.z + Math.cos(p.h) * d, w = W.wet(x, z); if (w == null || w - W.floor(x, z, w) < 1.6 || p.y - w < 2.4 || W.floor(x, z, p.y + .4) > w + .2) return null; } return W.wet(p.x + Math.sin(p.h) * 4.5, p.z + Math.cos(p.h) * 4.5); }
  leap(W, p, w) { this.st = 'dive'; this.t = 0; this.vy = 5.4; const drop = p.y - w; this.T = (this.vy + Math.sqrt(this.vy ** 2 + 19.6 * Math.max(1, drop + .1))) / 9.8; this.turns = drop > 6.5 ? 3 : 1; const v = 5.2 / this.T; this.fx = Math.sin(p.h) * v; this.fz = Math.cos(p.h) * v; this.on.leap?.(); }
  step(dt, W, p, c) {
    const s = this.st; this.t += dt; this.cool -= dt; let kind = 'walk'; const w = W.wet(p.x, p.z);
    if (s === 'walk') {
      const wade = w != null && w > p.y + .35, top = (c.hard ? 7.2 : 4) * (wade ? .5 : 1), want = c.go * top - (c.br ? 1.7 : 0), x0 = p.x, z0 = p.z; p.v += clamp(want - p.v, -16 * dt, 11 * dt); p.h += c.st * dt * (Math.abs(p.v) > 5 ? 2.2 : 2.7); p.x += Math.sin(p.h) * p.v * dt; p.z += Math.cos(p.h) * p.v * dt; W.collide(p, .34);
      let f = W.floor(p.x, p.z, p.y + .55); if (f > p.y + 1.2) { const g = W.floor(x0, z0, p.y + .55); if (g < p.y + 1.2) { p.x = x0; p.z = z0; p.v = 0; f = g; } } // a cliff is not a step
      if (p.y > f + .5) { this.st = 'air'; this.vy = 0; this.fx = Math.sin(p.h) * p.v; this.fz = Math.cos(p.h) * p.v; } else { const e = f - p.y; p.y = Math.abs(e) < .22 ? f - clamp(e * Math.exp(-dt * 18), -.02, .02) : p.y + e * (1 - Math.exp(-dt * 18)); } // slopes are followed at once, steps are climbed softly
      if (w != null && w - f > 1.3 && p.y < w - 1.05) { this.st = 'swim'; this.on.wade?.(); }
      if (c.jump && this.cool < 0) { const d = this.ahead(W, p); if (d != null) this.leap(W, p, d); else { this.st = 'air'; this.vy = 4.5; this.fx = Math.sin(p.h) * p.v; this.fz = Math.cos(p.h) * p.v; } this.cool = .5; }
      this.pitch += ((Math.abs(p.v) > 5 ? .16 : 0) - this.pitch) * Math.min(1, dt * 8);
    } else if (s === 'air' || s === 'dive') {
      this.vy -= 9.8 * dt; p.x += this.fx * dt; p.z += this.fz * dt; p.y += this.vy * dt; W.collide(p, .34); kind = 'air';
      if (s === 'dive') { const u = clamp(this.t / this.T, 0, 1), e = this.turns > 1 ? clamp((u - .1) / .82, 0, 1) : smooth(u); this.pitch = Math.PI * this.turns * e; kind = u < .12 ? 'ready' : this.turns > 1 && u < .74 ? 'tuck' : 'dive'; }
      const f = W.floor(p.x, p.z, p.y + .5 - Math.min(0, this.vy * dt)); if (w != null && w - W.floor(p.x, p.z, w) > 1.2 && p.y < w + (s === 'dive' ? .15 : -.3)) { this.hit = Math.min(1.5, -this.vy / 9); this.spray.splash(p.x, w, p.z, this.hit); this.on.splash?.(this.hit); this.vy *= s === 'dive' ? .62 : .4; this.head = s === 'dive'; this.st = 'under'; this.t = 0; this.pitch %= Math.PI * 2; } else if (p.y <= f) { p.y = f; p.v = Math.hypot(this.fx, this.fz); if (s === 'dive') p.v = 0; this.st = 'walk'; this.pitch = 0; this.vy = 0; }
    } else if (s === 'under') {
      if (w == null) { this.st = 'walk'; return; } const f = W.floor(p.x, p.z, p.y + 1); this.vy += (c.jump ? -1.5 : 2.6) * dt; this.vy *= Math.exp(-dt * .9); this.vy = clamp(this.vy, -9, 2.1); p.y += this.vy * dt; const low = f + .5 - .95; if (p.y < low) { p.y = low; this.vy = Math.max(0, this.vy); }
      p.h += c.st * dt * 1.8; const v = 1.4 + c.go * 1.4; this.fx += (Math.sin(p.h) * v - this.fx) * dt * 1.5; this.fz += (Math.cos(p.h) * v - this.fz) * dt * 1.5; p.x += this.fx * dt; p.z += this.fz * dt; p.v = Math.hypot(this.fx, this.fz); W.collide(p, .34);
      const aim = this.vy < -1.2 ? 2.7 : this.vy > .6 ? .75 : 1.57; this.pitch += (aim - this.pitch) * Math.min(1, dt * 2.4); kind = this.t < .9 && this.head ? 'dive' : 'swim'; if (Math.random() < dt * 22) this.spray.bubble(p.x, p.y + .9, p.z, w); if (p.y > w - 1.15 && this.vy >= 0) { this.st = 'swim'; this.on.up?.(); }
    } else { // swimming on top
      if (w == null) { this.st = 'walk'; this.pitch = 0; } else { p.v += clamp(c.go * (c.hard ? 2.9 : 1.9) - (c.br ? .6 : 0) - p.v, -3 * dt, 3 * dt); p.h += c.st * dt * 1.9; p.x += Math.sin(p.h) * p.v * dt; p.z += Math.cos(p.h) * p.v * dt; W.collide(p, .34); const f = W.floor(p.x, p.z, p.y + 1.2), y = w - 1.15 + Math.sin(this.t * 2) * .04; p.y += (y - p.y) * Math.min(1, dt * 5); kind = Math.abs(p.v) > .35 ? 'swim' : 'tread'; this.pitch += ((kind === 'swim' ? 1.45 : .15) - this.pitch) * Math.min(1, dt * 4); if (w - f < 1.2) { this.st = 'walk'; p.y = Math.max(p.y, f); } else if (c.jump && this.cool < 0) { this.cool = 1; this.st = 'under'; this.t = 1; this.head = false; this.vy = -3.4; this.fx = Math.sin(p.h) * 2; this.fz = Math.cos(p.h) * 2; } }
    }
    if (p.pray && kind === 'walk' && Math.abs(p.v) < .3) kind = 'pray'; this.b.pose(kind, p.v, dt); this.b.place(p.x, p.y, p.z, p.h, this.pitch);
  }
}
