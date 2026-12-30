// Over the edge: on the ghat road, a ride that meets the kerb stones too fast and too square goes through them and rolls down the hill.
// Nobody is hurt, and it goes back on the road a little before the bend.
import * as THREE from 'three';

const FAST = 11, SQUARE = 5.5, DROP = 4; // metres a second along, and straight at the kerb; metres of hillside below it
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));

// is this the moment it goes through? gives the way out, away from the road
export function breaks(W, p, C) {
  if (W.id !== 'ghat' || C.two || p.v < FAST) return null;
  const q = W.road(p.x, p.z); if (!q || !q.w.fence || q.s.br || q.o < -.75 || q.o > 4 || W.tunnelAt?.(p.x, p.z, 30)) return null;
  const nx = (p.x - q.s.ax - q.s.dx * q.t) / (q.d || 1), nz = (p.z - q.s.az - q.s.dz * q.t) / (q.d || 1);
  if ((Math.sin(p.h) * nx + Math.cos(p.h) * nz) * p.v < SQUARE) return null;
  // only where there is a hillside to go down, and no kerb of the next loop straight away
  const at = d => W.ground(q.s.ax + q.s.dx * q.t + nx * (q.w.hw + d), q.s.az + q.s.dz * q.t + nz * (q.w.hw + d));
  return q.y - at(14) > DROP * .6 && q.y - at(24) > DROP ? { nx, nz } : null;
}

// the last few places on the road, ten metres apart, to go back to
export class Trail {
  constructor() { this.a = []; this.id = null; }
  add(W, p) {
    if (this.id !== W.id) { this.id = W.id; this.a = []; } const l = this.a.at(-1); if (l && Math.hypot(l.x - p.x, l.z - p.z) < 10) return;
    if (l && Math.hypot(l.x - p.x, l.z - p.z) > 60) this.a = []; const q = W.road(p.x, p.z); if (!q || q.o > -1 || p.v < 1) return;
    // stand in the left lane, straight along the road
    const k = Math.sin(p.h) * q.s.dx + Math.cos(p.h) * q.s.dz < 0 ? -1 : 1, h = Math.atan2(q.s.dx * k, q.s.dz * k), o = q.w.hw * .45, x = q.s.ax + q.s.dx * q.t + Math.cos(h) * o, z = q.s.az + q.s.dz * q.t - Math.sin(h) * o;
    this.a.push({ x, z, h }); if (this.a.length > 7) this.a.shift();
  }
  back() { return this.a[Math.max(0, this.a.length - 6)] || null; }
}

const DUST = 90, puffT = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 1, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(.5, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
export class Tumble {
  constructor(scene) {
    const g = new THREE.BufferGeometry; this.at = new Float32Array(DUST * 3).fill(-1e4); this.sp = new Float32Array(DUST * 3); this.i = 0; g.setAttribute('position', new THREE.BufferAttribute(this.at, 3));
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ map: puffT(), color: '#c9ab7e', size: 3, transparent: true, opacity: .5, depthWrite: false })); this.dust.frustumCulled = false; this.dust.visible = false; scene.add(this.dust);
    this.q = new THREE.Quaternion; this.r = new THREE.Quaternion; this.v = new THREE.Vector3; this.e = new THREE.Euler;
  }
  start(W, p, C, half) {
    const tall = C.tall ? 1.55 : .85; Object.assign(this, { W, tall, wide: C.tall ? 1.2 : .85, half: half || 2, t: 0, still: 0, hits: 0, bang: 0, h: p.h, roll: 0, pitch: p.pitch || 0, rr: 0, cx: p.x, cy: p.y + tall, cz: p.z, vx: Math.sin(p.h) * p.v, vy: 2.2, vz: Math.cos(p.h) * p.v, done: false });
    this.at.fill(-1e4); this.dust.visible = true; this.puff(18, p.x, p.y + .4, p.z);
  }
  puff(n, x, y, z) { for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % DUST, a = Math.random() * 6.28, s = 1 + Math.random() * 3; this.at.set([x + Math.cos(a), y + Math.random(), z + Math.sin(a)], i * 3); this.sp.set([Math.cos(a) * s, 1 + Math.random() * 2, Math.sin(a) * s], i * 3); } }
  // one step down the hill; hit(strength) is called each time it strikes the ground
  step(dt, p, g, hit) {
    const W = this.W; this.t += dt; this.bang -= dt; this.vy -= 13 * dt; this.cx += this.vx * dt; this.cy += this.vy * dt; this.cz += this.vz * dt;
    const G = (x, z) => W.ground(x, z), y = G(this.cx, this.cz), c = Math.abs(Math.cos(this.roll)), s = Math.abs(Math.sin(this.roll)), reach = c * this.tall + s * this.wide, up = Math.sqrt(this.vx ** 2 + this.vz ** 2);
    // the two ends must stay out of the hillside too
    const ex = Math.sin(this.h) * this.half * .8, ez = Math.cos(this.h) * this.half * .8, a = G(this.cx + ex, this.cz + ez), b = G(this.cx - ex, this.cz - ez), floor = Math.max(y, (a + b) / 2) + reach;
    if (this.cy < floor) {
      const gx = (G(this.cx + 2, this.cz) - G(this.cx - 2, this.cz)) / 4, gz = (G(this.cx, this.cz + 2) - G(this.cx, this.cz - 2)) / 4, l = Math.hypot(gx, 1, gz), nx = -gx / l, ny = 1 / l, nz = -gz / l, into = this.vx * nx + this.vy * ny + this.vz * nz;
      this.cy = floor;
      if (into < 0) { const k = into * (into < -3 ? 1.32 : 1); this.vx -= nx * k; this.vy -= ny * k; this.vz -= nz * k; if (into < -2.2 && this.bang <= 0) { this.bang = .28; this.hits++; this.puff(Math.min(16, 5 - into * 1.2 | 0), this.cx, this.cy - reach + .3, this.cz); hit(Math.min(1, -into / 11)); } }
      // it rolls the way it slides, and the hill slows it more and more
      const drag = Math.exp(-dt * (.35 + Math.max(0, this.t - 2) * 1.5)); this.vx *= drag; this.vz *= drag;
      const side = this.vx * Math.cos(this.h) - this.vz * Math.sin(this.h); this.rr += (-side / this.tall * .75 - this.rr) * (1 - Math.exp(-dt * 7));
      this.pitch += (-Math.atan2(a - b, this.half * 1.6) - this.pitch) * (1 - Math.exp(-dt * 6));
    } else this.pitch += (Math.min(.55, Math.max(-.2, -this.vy * .05)) - this.pitch) * (1 - Math.exp(-dt * 2));
    // swing side-on to the slope, by the shorter way
    if (up > 1.5) { const d = Math.atan2(this.vx, this.vz), k = turn(d + Math.PI / 2 - this.h), m = turn(d - Math.PI / 2 - this.h); this.h += (Math.abs(k) < Math.abs(m) ? k : m) * (1 - Math.exp(-dt * 1.7)); p.h += turn(d - p.h) * (1 - Math.exp(-dt * 1.5)); }
    const v = Math.hypot(up, this.vy);
    // nearly at rest: lie down on the nearest side, roof or wheels
    if (this.t > 1.2 && v < 3.2) { const q = Math.round(this.roll / (Math.PI / 2)) * Math.PI / 2; this.rr *= Math.exp(-dt * 8); this.roll += (q - this.roll) * (1 - Math.exp(-dt * 6)); }
    this.roll += this.rr * dt; this.still = v < 1.6 ? this.still + dt : 0; if (this.still > .5 || this.t > 5.5) this.done = true;
    this.pose(g); p.x = this.cx; p.y = this.cy - this.tall; p.z = this.cz; p.v = v; this.drift(dt);
  }
  pose(g) { this.q.setFromEuler(this.e.set(this.pitch, this.h, this.roll, 'YXZ')); this.v.set(0, -this.tall, 0).applyQuaternion(this.q); g.position.set(this.cx + this.v.x, this.cy + this.v.y, this.cz + this.v.z); g.quaternion.copy(this.q); }
  drift(dt) { const a = this.at, s = this.sp, k = Math.exp(-dt * 1.6); for (let i = 0; i < a.length; i++) { a[i] += s[i] * dt; s[i] *= k; } this.dust.material.opacity = Math.max(0, .5 - Math.max(0, this.t - 3) * .16); this.dust.geometry.attributes.position.needsUpdate = true; }
  stop() { this.dust.visible = false; }
}
