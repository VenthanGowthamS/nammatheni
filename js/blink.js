// Indicators: amber lamps that sit in the lamps of each body, warm up and cool down like real bulbs, and throw a soft glow. Shared by every vehicle on the road.
import * as THREE from 'three';
// front, then back: [out, up, along, half width, half height, slope sideways, slope upwards, shape: 0 plate, 1 round lens, 2 ball on a stalk, 1 when the body has no lamp of its own there]
export const LAMPS = {
  bike: [[.17, .92, .55, .035, .035, 0, 0, 2], [.17, .74, -.89, .035, .035, 0, 0, 2]], chetak: [[.235, .8, .408, .034, .034, .9, .36, 1, 1], [.165, .47, -.887, .034, .034, .5, -.33, 1, 1]],
  milk: [[.15, .92, .526, .031, .031, 0, 0, 2], [.12, .7, -.9, .031, .031, 0, 0, 2, 1]], auto: [[.35, 1.03, 1.055, .1, .022, .45, .47, 0], [.49, .75, -1.523, .055, .03, .27, .19, 0]],
  share: [[.47, .625, 1.088, .06, .034, .64, -.1, 0, 1], [.615, .6, -2.07, .056, .042, 0, 0, 0, 1]], van: [[.62, .64, 2.365, .07, .045, 0, 0, 1], [.79, .645, -2.525, .062, .046, 0, 0, 0, 1]],
  mini: [[.601, .886, 1.848, .037, .037, .12, .08, 1], [.648, .61, -1.896, .04, .04, 0, 0, 0]], car: [[.588, .595, 2.02, .043, .044, 0, 0, 1], [.675, .65, -1.973, .034, .032, .73, -.3, 0]],
  maruti: [[.46, .455, 1.675, .086, .028, .15, 0, 0], [.55, .812, -1.572, .08, .028, .29, .3, 0]], indica: [[.715, .785, 1.584, .03, .062, 1.6, .48, 0], [.66, .885, -1.737, .075, .036, .55, .2, 0]],
  innova: [[.795, .9, 1.891, .024, .045, 2, .3, 0], [.7, 1.12, -2.113, .07, .036, .63, .26, 0]], jeep: [[.69, .958, 1.727, .036, .032, 0, 0, 1], [.65, .68, -1.96, .037, .037, 0, 0, 1]],
  lorry: [[1.055, .69, 3.709, .057, .052, .2, 0, 0], [.885, .975, -4.211, .045, .05, 0, 0, 0]], tractor: [[.8, 1.36, 2.442, .037, .037, 0, 0, 2], [.85, .92, -3.8, .07, .04, 0, 0, 0, 1]],
  bus: [[.8, .665, 3.407, .096, .058, 0, 0, 1], [.92, 1.36, -3.355, .1, .07, 0, 0, 0]], town: [[.98, 1.2, 4.77, .07, .05, 0, 0, 0], [.92, 1.36, -4.755, .1, .07, 0, 0, 0]], kerala: [[.98, .72, 5.013, .066, .048, 0, 0, 1], [.92, 1.36, -4.955, .1, .07, 0, 0, 0]],
}; LAMPS.tvs = LAMPS.milk;
const kind = k => LAMPS[k.replace(/\d+$/, '')]; export const canBlink = k => !!kind(k);
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), RATE = 1.45, MAX = 128;
// where each lamp is and which way it looks, worked out once for both sides
const SET = {}; for (const k in LAMPS) SET[k] = [1, -1].map(s => LAMPS[k].map(([x, y, z, w, h, sx, sy, shape]) => { const n = V(s * sx, sy, Math.sign(z)).normalize(), m = new THREE.Matrix4().lookAt(n, V(0, 0, 0), UP), d = shape === 2 ? w : shape ? Math.min(w, h) * .62 : .014; m.scale(V(w * 1.16, h * 1.16, d * 1.16)); m.setPosition(V(s * x, y, z).addScaledVector(n, shape === 2 ? -w : shape ? -d * .5 : .002)); return { m, ball: shape > 0, r: Math.max(w, h), n }; }));
// bodies without a lamp of their own get a real one: an amber lens in a dark rim
export function fitLamps(B, k, SPH, CUSH) { for (const q of kind(k) || []) { const [x, y, z, w, h, sx, sy, shape, own] = q; if (!own) continue; for (const s of [1, -1]) { const n = V(s * sx, sy, Math.sign(z)).normalize(), ry = Math.asin(n.x), rx = Math.atan2(-n.y, n.z), g = shape ? SPH : CUSH; if (shape === 2) { B.tube([0, y + .03, z + .06], [s * (x - .02), y, z + w], .009, '#26282c', 4); B.add(g, '#ff9a2a', s * x, y, z + w, 0, 0, 0, w, h, w); } else { B.add(g, '#1b1c1f', s * x, y, z, rx, ry, 0, w + .014, h + .014, .012); B.add(g, '#f39024', s * x, y, z, rx, ry, 0, w, h, shape ? h * .6 : .018); } } } }
// how bright a lamp is at a moment of its blink: on quickly, out a little slower
const glowAt = u => u < .08 ? u / .08 : u < .5 ? 1 : Math.max(0, 1 - (u - .5) / .13);
const M = new THREE.Matrix4, W = new THREE.Matrix4, Q = new THREE.Quaternion, E = new THREE.Euler, P = new THREE.Vector3, ONE = V(1, 1, 1);
const lamp = (g, glow) => { const q = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false,
  vertexShader: glow ? `attribute float k;varying float vk;varying vec2 q;void main(){vec4 c=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec3 n=normalize(instanceMatrix[2].xyz),e=cameraPosition-c.xyz;float d=length(e),r=max(length(instanceMatrix[0].xyz),d*.0105);e/=d;vk=k*smoothstep(-.12,.45,dot(n,e));c.xyz+=e*min(.16,d*.2);vec4 v=viewMatrix*c;v.xy+=position.xy*r*(vk>0.?1.:0.);q=position.xy;gl_Position=projectionMatrix*v;}` : `attribute float k;varying float vk;varying vec2 q;void main(){vk=k;q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader: glow ? `varying float vk;varying vec2 q;void main(){float r=length(q);if(r>1.||vk<=0.)discard;float a=pow(1.-r,2.);vec3 c=mix(vec3(1.,.15,0.),vec3(1.,.46,.07),pow(1.-r,4.));gl_FragColor=vec4(c*a*vk,a*vk*.86);\n#include <colorspace_fragment>\n}` : `varying float vk;varying vec2 q;void main(){float r=clamp(length(q),0.,1.);vec3 c=mix(vec3(1.,.82,.42),vec3(1.,.24,0.),smoothstep(.15,1.05,r));gl_FragColor=vec4(c*vk,vk);\n#include <colorspace_fragment>\n}` }), MAX); q.k = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('k', q.k); q.frustumCulled = false; q.count = 0; q.renderOrder = glow ? 6 : 5; return q; };
export class Blinkers {
  constructor(scene, CUSH) { this.ball = lamp(new THREE.SphereGeometry(1, 14, 10)); this.flat = lamp(CUSH.clone()); this.halo = lamp(new THREE.PlaneGeometry(2, 2), true); this.all = [this.ball, this.flat, this.halo]; scene.add(...this.all); this.lit = false; this.n = 0; this.list = []; this.t = 0; }
  // once a frame: who is turning, then their lamps, each vehicle in its own rhythm. True at the moment our own lamp comes on
  start(t) { const was = this.lit; this.t = t; this.lit = t * RATE % 1 < .5; this.n = 0; this.list.length = 0; for (const q of this.all) q.count = 0; return this.lit && !was; }
  add(k, side, x, y, z, h, pit, far, ph = 0) {
    const a = SET[k.replace(/\d+$/, '')]; if (!a || !side) return; this.list.push([k, side]); const b = this.hold ?? glowAt((this.t * RATE + ph) % 1); if (b <= 0) return; W.compose(P.set(x, y, z), Q.setFromEuler(E.set(pit || 0, h, 0, 'YXZ')), ONE);
    for (const l of a[side > 0 ? 0 : 1]) { if (this.halo.count >= MAX) return; M.multiplyMatrices(W, l.m); this.put(l.ball ? this.ball : this.flat, M, b); const e = M.elements, s = (.13 + l.r * 1.9) / Math.hypot(e[0], e[1], e[2]); for (let i = 0; i < 3; i++) e[i] *= s; this.put(this.halo, M, b); this.n++; }
  }
  put(q, m, b) { q.setMatrixAt(q.count, m); q.k.array[q.count++] = b; }
  end() { for (const q of this.all) { q.visible = q.count > 0; if (q.count) q.instanceMatrix.needsUpdate = q.k.needsUpdate = true; } }
}
