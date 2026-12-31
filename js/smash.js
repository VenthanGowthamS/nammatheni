// Things by the road that give way when a ride hits them: lamp posts that snap and pull their wires down, parked bikes and fruit carts that go over.
// They stand again once the rider is far away.
import * as THREE from 'three';
import { lerp } from './kit.js';
import { CH } from './world.js';

const LIE = { pole: 1.5, cart: 1.42, moto: 1.45 }, WIDE = { pole: .1, cart: .55, moto: .3 }, R0 = { pole: .16, cart: .95, moto: .55 }, sort = k => k === 'pole' ? 'pole' : k === 'cart' ? 'cart' : k.startsWith('moto') ? 'moto' : null;
const BITS = 220, UP = new THREE.Vector3(0, 1, 0), Y = new THREE.Vector3;

// sparks, dust and fruit: one cloud of dots
class Bits {
  constructor(scene) {
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), q = x.createRadialGradient(16, 16, 1, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(.55, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 32, 32);
    this.p = new Float32Array(BITS * 3).fill(-1e4); this.c = new Float32Array(BITS * 3); this.v = new Float32Array(BITS * 3); this.l = new Float32Array(BITS); this.y = new Float32Array(BITS); this.i = 0; this.live = 0;
    const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); this.o = new THREE.Points(g, new THREE.PointsMaterial({ size: .17, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, alphaTest: .3, depthWrite: false })); this.o.frustumCulled = false; scene.add(this.o);
  }
  add(n, x, y, z, floor, cols, push, life = 1, vx = 0, vz = 0) { const C = new THREE.Color; for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % BITS, a = Math.random() * 6.28, s = push * (.3 + Math.random()); this.p.set([x, y, z], i * 3); this.v.set([Math.cos(a) * s + vx, push * Math.random() * .9 + 1, Math.sin(a) * s + vz], i * 3); C.set(cols[Math.random() * cols.length | 0]); this.c.set([C.r, C.g, C.b], i * 3); this.l[i] = life * (.5 + Math.random() * .6); this.y[i] = floor + .06; } this.live = Math.max(this.live, life * 1.2); }
  step(dt) { if (this.live <= 0) return; this.live -= dt; const { p, v, l, y } = this; for (let i = 0; i < BITS; i++) { if (l[i] <= 0) continue; const k = i * 3; if ((l[i] -= dt) <= 0) { p[k + 1] = -1e4; continue; } v[k + 1] -= 9.8 * dt; p[k] += v[k] * dt; p[k + 1] += v[k + 1] * dt; p[k + 2] += v[k + 2] * dt; if (p[k + 1] < y[i]) { p[k + 1] = y[i]; v[k + 1] *= -.4; v[k] *= .7; v[k + 2] *= .7; } } this.o.geometry.attributes.position.needsUpdate = this.o.geometry.attributes.color.needsUpdate = true; }
}

export class Smash {
  constructor(scene) { this.bits = new Bits(scene); this.W = null; this.L = []; this.m = new THREE.Matrix4; this.q = new THREE.Quaternion; this.r = new THREE.Quaternion; this.s = new THREE.Vector3; this.ax = new THREE.Vector3; }
  // the ride meets something? returns what gave way (or stood firm), for the sound and the slowing down
  meet(W, p, C, half, soft) {
    if (this.W !== W) { this.W = W; this.L = []; } if (!W.chunks) return null; const v = Math.abs(p.v); if (v < .5) return null; const sn = Math.sin(p.h), cs = Math.cos(p.h), cx = Math.floor(p.x / CH), cz = Math.floor(p.z / CH);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const X = (cx + i) * CH, Z = (cz + j) * CH; if (p.x < X - 9 || p.x > X + CH + 9 || p.z < Z - 9 || p.z > Z + CH + 9) continue; const S = W.chunks.get(cx + i + ',' + (cz + j))?.s; if (!S) continue;
      for (const k in S) { const t = sort(k); if (!t) continue; for (const e of S[k]) { if (e.gone) continue; const dx = e[0] - p.x, dz = e[2] - p.z; if (dx > 8 || dx < -8 || dz > 8 || dz < -8 || Math.abs(e[1] - p.y) > 2.5) continue; const f = dx * sn + dz * cs, l = dx * cs - dz * sn, w = C.r * .82 + R0[t]; if (Math.abs(l) > w || Math.abs(f) > half + R0[t]) continue;
        // a cycle or a slow touch does not bring a post down
        if (t === 'pole' && (soft || v < 5.5) || v < 2) { const d = w - Math.abs(l), side = Math.sign(l) || 1; if (Math.abs(f) > half * .6) { const b = (half + R0[t] - Math.abs(f)) * Math.sign(f); p.x -= sn * b; p.z -= cs * b; } else { p.x -= cs * d * side; p.z += sn * d * side; } return { t, firm: true, v }; }
        this.down(k, t, e, sn * Math.sign(p.v), cs * Math.sign(p.v), v); return { t, firm: false, v, e }; } }
    } return null;
  }
  down(k, t, e, dx, dz, v) {
    e.gone = true; if (e.post) e.post.gone = true; const W = this.W, K = W.kinds[k], a = K.instanceMatrix.array; for (let i = 0; i < K.count; i++) if (Math.abs(a[i * 16 + 12] - e[0]) < .01 && Math.abs(a[i * 16 + 14] - e[2]) < .01) { a.fill(0, i * 16, i * 16 + 15); K.instanceMatrix.needsUpdate = true; break; }
    W.felled ||= {}; let M = W.felled[k]; if (!M) { M = W.felled[k] = new THREE.InstancedMesh(K.geometry, K.material, 8); M.count = 0; M.castShadow = true; M.frustumCulled = false; M.userData.own = true; W.group.add(M); }
    const mine = this.L.filter(o => o.k === k); if (mine.length >= 8) this.up(mine[0]);
    const o = { k, t, e, x: e[0], y: e[1], z: e[2], dx, dz, a: .04, w: t === 'pole' ? .5 + v * .05 : 2.4 + v * .16, vx: t === 'pole' ? 0 : dx * v * .55, vz: t === 'pole' ? 0 : dz * v * .55, vy: t === 'pole' ? 0 : 1.6 + v * .07, age: 0, still: false, hit: 0 }; this.L.push(o);
    const g = W.ground(o.x, o.z); if (t === 'pole') { this.bits.add(16, o.x, o.y + .7, o.z, g, ['#ffd36a', '#fff3c4', '#b9b4a8'], 4, .8, dx * 3, dz * 3); this.bits.add(26, o.x, o.y + 7.1, o.z, g, ['#9fe0ff', '#ffffff', '#ffe27a'], 5, 1.5); } else if (t === 'cart') this.bits.add(46, o.x, o.y + 1, o.z, g, ['#f4b52a', '#e23d3d', '#f07a26', '#5c9a34'], 4, 4, dx * v * .4, dz * v * .4); else this.bits.add(14, o.x, o.y + .5, o.z, g, ['#ffd36a', '#fff3c4', '#d8d4cc'], 4, .8, dx * 3, dz * 3);
    this.draw();
  }
  // the thing stands again
  up(o) { this.L.splice(this.L.indexOf(o), 1); o.e.gone = false; if (o.e.post) { o.e.post.gone = false; this.wires(o.e.post); } this.W.lx = 1e9; }
  // where a wire hangs from a post: s along its cross-arm, wherever the post has got to
  hook(q, s, out) { const o = this.L.find(o => o.e.post === q); out.set(q.sx * s, 7.12, q.sz * s); if (o) { out.applyAxisAngle(this.ax.set(o.dz, 0, -o.dx), o.a); } out.x += q[0]; out.y += q[1]; out.z += q[2]; if (o) out.y = Math.max(out.y, this.W.ground(out.x, out.z) + .1); return out; }
  wires(q) {
    const A = this.W.wire; if (!A) return; const P = new THREE.Vector3, Q = new THREE.Vector3, a = A.array; for (const w of q.spans) { this.hook(w.a, w.s, P); this.hook(w.b, w.s, Q); const loose = w.a.gone || w.b.gone, sag = loose ? .4 : .75; let px, py, pz; for (let n = 0; n <= 6; n++) { const u = n / 6, x = lerp(P.x, Q.x, u), z = lerp(P.z, Q.z, u); let y = lerp(P.y, Q.y, u) - Math.sin(u * Math.PI) * sag; if (loose) y = Math.max(y, this.W.ground(x, z) + .08); if (n) { a.set([px, py, pz, x, y, z], w.i + (n - 1) * 6); } px = x; py = y; pz = z; } } A.needsUpdate = true;
  }
  // moves what is falling; land(kind) when something heavy meets the ground
  step(dt, W, p, land) {
    this.bits.step(dt); if (this.W !== W) { this.W = W; this.L = []; return; } if (!this.L.length) return; let moved = false;
    for (const o of [...this.L]) { o.age += dt; if (o.still) { if (o.age > 25 && Math.hypot(o.x - p.x, o.z - p.z) > 150) { this.up(o); moved = true; } continue; } moved = true;
      if (o.t === 'pole') { o.w += Math.sin(o.a) * 2.6 * dt; o.a += o.w * dt; if (o.a >= LIE.pole) { o.a = LIE.pole; if (o.w > .7) { land(o); const tx = o.x + o.dx * 7, tz = o.z + o.dz * 7; this.bits.add(16, tx, W.ground(tx, tz) + .3, tz, W.ground(tx, tz), ['#9fe0ff', '#ffffff', '#ffe27a', '#fff7d8'], 4, 1.2); o.w *= -.16; } else o.still = true; } this.wires(o.e.post); }
      else { const g = W.ground(o.x, o.z); o.vy -= 9.8 * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; o.a = Math.min(LIE[o.t], o.a + o.w * dt); if (o.y <= g) { o.y = g; if (o.vy < -1.5) { if (!o.hit++) land(o); o.vy *= -.25; } else o.vy = 0; const k = Math.exp(-dt * 3.2); o.vx *= k; o.vz *= k; if (o.a >= LIE[o.t] && Math.hypot(o.vx, o.vz) < .2) o.still = true; } if (W.blocked(o.x + Math.sign(o.vx) * .4, o.y + .6, o.z + Math.sign(o.vz) * .4)) o.vx = o.vz = 0; } }
    if (moved) this.draw();
  }
  draw() { const F = this.W.felled || {}; for (const k in F) { let n = 0; for (const o of this.L) if (o.k === k) { this.q.setFromAxisAngle(this.ax.set(o.dz, 0, -o.dx), o.a); if (o.e[4].isQuaternion) this.r.copy(o.e[4]); else this.r.setFromAxisAngle(UP, o.e[4]); F[k].setMatrixAt(n++, this.m.compose(Y.set(o.x, o.y + Math.sin(o.a) * WIDE[o.t], o.z), this.q.multiply(this.r), this.s.setScalar(o.e[3]))); } F[k].count = n; F[k].instanceMatrix.needsUpdate = true; } }
}
