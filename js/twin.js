// Keeps the picture smooth. When one paint is used both on single objects and on repeated ones, three.js has to look its
// program up again at every change-over, many times in each picture. So repeated objects get a twin of the paint, which follows every change of the original.
import * as THREE from 'three';
const made = new WeakMap; let id = 1e6;
function twin(m, k) {
  let K = made.get(m); if (!K) made.set(m, K = {}); if (K[k]) return K[k]; const t = K[k] = Object.create(m); let own = 0;
  Object.defineProperties(t, { id: { value: id++ }, uuid: { value: m.uuid + k, writable: true }, _listeners: { value: undefined, writable: true }, version: { get: () => m.version + own, set: v => { own = v - m.version; } } });
  m.addEventListener('dispose', () => { delete K[k]; t.dispose(); }); return t;
}
const kind = o => o.instanceColor ? 'c' : 'i', depth = {}, P = THREE.InstancedMesh.prototype;
Object.defineProperty(P, 'material', { configurable: true, set(m) { this._paint = m; }, get() { const m = this._paint; return m?.isMaterial ? twin(m, kind(this)) : m; } });
// the same for shadows: single objects keep the common shadow paint, repeated ones share their own
Object.defineProperty(P, 'customDepthMaterial', { configurable: true, set(m) { this._depth = m; }, get() { if (this._depth) return this._depth; const m = this._paint; if (!m?.isMaterial || m.alphaTest > 0 || m.alphaMap || m.displacementMap) return undefined; return depth[kind(this)] ||= new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); } });
