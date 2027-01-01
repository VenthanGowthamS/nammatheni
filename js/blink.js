// Orange indicators that blink on the side a vehicle is turning to. One set of lamps is shared by every vehicle on the road.
import * as THREE from 'three';
// where the lamps sit: [out, up, along] at the front, then at the back, measured on each body
const AT = { bike: [.21, .8, .62, .19, .74, -.9], chetak: [.27, .74, .6, .24, .66, -.98], milk: [.21, .8, .6, .19, .74, -.84], tvs: [.21, .78, .6, .19, .72, -.84], auto: [.5, .84, 1.12, .6, .9, -1.5], share: [.62, .82, 1.06, .7, .8, -2.05], van: [.86, .74, 2.44, .86, .86, -2.55], mini: [.7, .78, 2.06, .78, .7, -2.16], car: [.7, .67, 2.0, .7, .62, -2.06], maruti: [.58, .6, 1.62, .6, .62, -1.64], indica: [.66, .64, 1.72, .68, .7, -1.8], innova: [.74, .74, 2.04, .74, .8, -2.2], jeep: [.62, .8, 2.0, .7, .94, -1.96], lorry: [1.06, .84, 3.76, .96, .98, -4.22], tractor: [.34, 1.1, 3.86, .8, 1.2, -4.44], bus: [1.02, .74, 3.45, .94, .74, -3.42], town: [1.0, 1.2, 4.78, .94, 1.26, -4.8], kerala: [1.0, .74, 4.99, .94, .74, -5.02] };
export const canBlink = k => !!AT[k.replace(/\d+$/, '')];
const M = new THREE.Matrix4, Q = new THREE.Quaternion, E = new THREE.Euler, V = new THREE.Vector3, S = new THREE.Vector3, MAX = 96;
export class Blinkers {
  constructor(scene) { this.m = new THREE.InstancedMesh(new THREE.SphereGeometry(.072, 10, 7), new THREE.MeshBasicMaterial({ color: '#ff9a1c', toneMapped: false }), MAX); this.m.frustumCulled = false; this.m.count = 0; scene.add(this.m); this.lit = false; this.n = 0; this.list = []; }
  // once a frame: who is turning, then the lamps of those who are, in the bright half of each blink
  start(t) { const was = this.lit; this.lit = t * 1.45 % 1 < .55; this.n = 0; this.list.length = 0; return this.lit && !was; }
  add(k, side, x, y, z, h, pit, far) {
    const a = AT[k.replace(/\d+$/, '')]; if (!a || !side) return; this.list.push([k, side]); if (!this.lit || this.n + 2 > MAX) return; Q.setFromEuler(E.set(pit || 0, h, 0, 'YXZ')); const s = Math.min(3, Math.max(1, far / 26)) * (a[0] < .3 ? .62 : 1);
    for (const i of [0, 3]) { V.set(a[i] * side, a[i + 1], a[i + 2]).applyQuaternion(Q); this.m.setMatrixAt(this.n++, M.compose(V.set(V.x + x, V.y + y, V.z + z), Q, S.setScalar(s))); }
  }
  end() { this.m.count = this.n; this.m.visible = this.n > 0; if (this.n) this.m.instanceMatrix.needsUpdate = true; }
}
