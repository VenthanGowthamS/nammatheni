// A person who can walk to a spot, look at something and reach for it with both hands.
import * as THREE from 'three';
import { clamp } from './kit.js';
import { Body } from './body.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), M4 = new THREE.Matrix4, turn = (dir, palm, e, o) => { Y.copy(dir).negate(); X.copy(palm).multiplyScalar(-e); X.addScaledVector(Y, -X.dot(Y)); if (X.lengthSq() < 1e-5) X.set(1, 0, 0).addScaledVector(Y, -Y.x); X.normalize(); Z.crossVectors(X, Y); return o.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); };
export class Hands extends Body {
  constructor(o) { super(o); this.h = { L: V(0, 0, 0), R: V(0, 0, 0) }; this.to = { L: null, R: null }; this.palm = { L: V(0, -1, 0), R: V(0, -1, 0) }; this.at = V(0, 0, 0); this.face = 0; this.lean = this.leanTo = 0; this.eyes = null; this.v = 0; this.quick = 16; this.set = false; }
  stand(x, z, h) { this.at.set(x, 0, z); this.face = h; return this; }
  // go towards a spot; true when there
  walk(x, z, dt, sp = 1.5) { const dx = x - this.at.x, dz = z - this.at.z, d = Math.hypot(dx, dz); if (d < .04) { this.v = 0; return true; } const a = Math.atan2(dx, dz); this.face += Math.atan2(Math.sin(a - this.face), Math.cos(a - this.face)) * Math.min(1, dt * 9); const s = Math.min(d, sp * dt); this.at.x += dx / d * s; this.at.z += dz / d * s; this.v = sp; return false; }
  turnTo(h, dt) { this.face += Math.atan2(Math.sin(h - this.face), Math.cos(h - this.face)) * Math.min(1, dt * 8); }
  step(dt, seat = 0) {
    this.lean += (this.leanTo - this.lean) * Math.min(1, dt * 7); this.pose(seat ? 'sit' : 'walk', this.v, dt); this.place(this.at.x, this.at.y - (seat ? .47 : 0), this.at.z, this.face, this.lean); for (const k of ['lL', 'lR']) this.j[k].rotation.x -= this.lean; this.g.updateMatrixWorld(true);
    for (const [n, e] of [['L', 1], ['R', -1]]) { const T = this.to[n]; if (!T) { this.h[n].copy(this.g.localToWorld(A1.set(e * .24, -.12, .1))); continue; } if (this.set) this.h[n].lerp(T, 1 - Math.exp(-dt * this.quick)); else this.h[n].copy(T); this.reach(n, e); } this.set = true;
    if (this.eyes) { const q = this.g.worldToLocal(A1.copy(this.eyes)).sub(this.head.position), y = clamp(Math.atan2(q.x, q.z), -1.1, 1.1), x = clamp(-Math.atan2(q.y, Math.hypot(q.x, q.z)), -.6, .75), k = Math.min(1, dt * 7); this.head.rotation.y += (y - this.head.rotation.y) * k; this.head.rotation.x = this.hx = (this.hx || 0) + (x - (this.hx || 0)) * k; }
  }
  reach(n, e) {
    const a = this.j['a' + n], b = this.j['e' + n], A = .29, B = .345, d = A1.copy(this.h[n]); this.g.worldToLocal(d).sub(a.position); const l = clamp(d.length(), .1, A + B - .004); d.normalize(); const c = clamp((A * A + l * l - B * B) / (2 * A * l), -1, 1), s = Math.sqrt(1 - c * c), pole = A2.set(e * .75, -1, -.35); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const el = A3.copy(d).multiplyScalar(c * A).addScaledVector(pole, s * A), fore = A4.copy(d).multiplyScalar(l).sub(el).normalize(), palm = A5.copy(this.palm[n]).applyQuaternion(Q1.copy(this.g.quaternion).invert()); el.normalize(); turn(el, palm, e, Q1); turn(fore, palm, e, Q2); a.quaternion.copy(Q1); b.quaternion.copy(Q1.invert().multiply(Q2));
  }
}
export const A1 = V(0, 0, 0), A2 = V(0, 0, 0), A3 = V(0, 0, 0), A4 = V(0, 0, 0), A5 = V(0, 0, 0), Q1 = new THREE.Quaternion, Q2 = new THREE.Quaternion;
