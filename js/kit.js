// Small shared helpers: geometry builder, painted textures, random numbers.
import * as THREE from 'three';

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const pick = (r, a) => a[Math.floor(r() * a.length)];
const colours = new Map();
export const col = h => { let c = colours.get(h); if (!c) colours.set(h, c = new THREE.Color(h)); return c; };

// Collects coloured boxes, quads and three.js shapes into one mesh.
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  quad(a, b, c, d, n, k, uv = [0, 0, 1, 1]) {
    const s = this.p.length / 3; k = k.isColor ? k : col(k);
    this.p.push(...a, ...b, ...c, ...d);
    for (let i = 0; i < 4; i++) { this.n.push(n[0], n[1], n[2]); this.c.push(k.r, k.g, k.b); }
    this.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]);
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  // upright wall: centre, outward normal, half width, bottom, top
  wall(x, z, nx, nz, h, y0, y1, k, uv) {
    const tx = nz * h, tz = -nx * h;
    this.quad([x - tx, y0, z - tz], [x + tx, y0, z + tz], [x + tx, y1, z + tz], [x - tx, y1, z - tz], [nx, 0, nz], k, uv);
  }
  flat(x, z, ux, uz, w, d, y, k, uv) {
    const vx = -uz, vz = ux, a = w / 2, b = d / 2, f = (s, t) => [x + ux * s * a + vx * t * b, y, z + uz * s * a + vz * t * b];
    this.quad(f(-1, 1), f(1, 1), f(1, -1), f(-1, -1), [0, 1, 0], k, uv);
  }
  // box standing on y0; ux,uz is the direction of its width
  box(x, y0, z, w, h, d, k, ux = 1, uz = 0, uv) {
    const vx = -uz, vz = ux;
    this.wall(x + vx * d / 2, z + vz * d / 2, vx, vz, w / 2, y0, y0 + h, k, uv); this.wall(x - vx * d / 2, z - vz * d / 2, -vx, -vz, w / 2, y0, y0 + h, k, uv);
    this.wall(x + ux * w / 2, z + uz * w / 2, ux, uz, d / 2, y0, y0 + h, k, uv); this.wall(x - ux * w / 2, z - uz * w / 2, -ux, -uz, d / 2, y0, y0 + h, k, uv);
    this.flat(x, z, ux, uz, w, d, y0 + h, k, uv);
  }
  add(g, k, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    return this.addM(g, k, m);
  }
  addM(g, k, m) {
    if (g === SPH || g === CYL8) { const e = m.elements, q = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[8], e[9], e[10])); if (g === SPH) g = this.lo || q < .075 ? SPH_XS : q < .22 ? SPH_S : SPH; else if (this.lo) g = CYL_S; }
    const s = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m); k = k.isColor ? k : col(k);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(k.r, k.g, k.b); U ? this.u.push(U.getX(i), U.getY(i)) : this.u.push(0, 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(s + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(s + i);
    return this;
  }
  tube(a, b, r, k, seg = 6) {
    if (r < .03) seg = Math.min(seg, 4); if (this.lo) seg = Math.min(seg, 5);
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(r, L, r));
    return this.addM(CYL[seg] || (CYL[seg] = new THREE.CylinderGeometry(1, 1, 1, seg)), k, m);
  }
  get empty() { return !this.i.length; }
  done() {
    const g = new THREE.BufferGeometry(), f = a => new THREE.BufferAttribute(new Float32Array(a), 3);
    g.setAttribute('position', f(this.p)); g.setAttribute('normal', f(this.n)); g.setAttribute('color', f(this.c));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    g.computeBoundingSphere(); return g;
  }
}
const CYL = {}, SPH_S = new THREE.SphereGeometry(1, 9, 6), SPH_XS = new THREE.SphereGeometry(1, 6, 4), CYL_S = new THREE.CylinderGeometry(1, 1, 1, 7);
export const SPH = new THREE.SphereGeometry(1, 12, 8), ICO = new THREE.IcosahedronGeometry(1, 1), CONE = new THREE.ConeGeometry(1, 1, 8), CYL8 = new THREE.CylinderGeometry(1, 1, 1, 10);

export function paint(w, h, f, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? 8;
  t.wrapS = o.wrapS ?? THREE.RepeatWrapping; t.wrapT = o.wrapT ?? THREE.RepeatWrapping; return t;
}
function speck(g, w, h, n, a, r = rng(7)) { for (let i = 0; i < n; i++) { const v = r() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${r() * a})`; const s = 1 + r() * 2.5; g.fillRect(r() * w, r() * h, s, s); } }

const FONT = "'Baloo Thambi 2',sans-serif";
export function makeTextures() {
  const T = {};
  T.ground = paint(256, 256, (g, w, h) => { g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 260; i++) { const v = 190 + r() * 65 | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 16, 0, 7); g.fill(); } speck(g, w, h, 5000, .16); });
  const road = marked => paint(256, 512, (g, w, h) => {
    g.fillStyle = marked ? '#55555a' : '#77736e'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, .13);
    const r = rng(5); for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(20,20,24,${.05 + r() * .1})`; g.fillRect(r() * w, r() * h, 20 + r() * 60, 30 + r() * 90); }
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(w * .2, 0, w * .1, h); g.fillRect(w * .7, 0, w * .1, h);
    if (marked) { g.fillStyle = '#e8e6da'; g.fillRect(8, 0, 6, h); g.fillRect(w - 14, 0, 6, h); g.fillRect(w / 2 - 3, 0, 6, h * .5); }
  });
  T.roadA = road(true); T.roadB = road(false);
  // Facades: eight rows, each row one storey tall and four bays wide.
  const R = 128, rows = 8, glow = document.createElement('canvas'); glow.width = 512; glow.height = R * rows; const e = glow.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, 512, R * rows);
  T.facade = paint(512, R * rows, g => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 512, R * rows); const r = rng(11);
    const win = (x, y, w, h, frame = '#6b4a33') => { g.fillStyle = frame; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.fillStyle = '#26333c'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(190,215,225,.35)'; g.fillRect(x, y, w / 2 - 2, h); g.strokeStyle = '#d9d4c5'; g.lineWidth = 1.5; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x + w * i / 6, y); g.lineTo(x + w * i / 6, y + h); g.stroke(); } g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke(); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x - 10, y - 14, w + 20, 7); g.fillStyle = '#f3efe4'; g.fillRect(x - 10, y - 17, w + 20, 5); if (r() < .6) { e.fillStyle = r() < .7 ? '#ffcf7a' : '#cfe6ff'; e.fillRect(x, y, w, h); } };
    for (let row = 0; row < rows; row++) {
      const y = row * R; g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, y + R - 5, 512, 5); g.fillStyle = 'rgba(0,0,0,.045)'; for (let i = 0; i < 14; i++) g.fillRect(r() * 512, y + r() * 40, 2 + r() * 5, 30 + r() * 60);
      for (let b = 0; b < 4; b++) {
        const x = b * 128;
        if (row === 0) win(x + 36, y + 40, 56, 52);
        if (row === 1) { if (b % 2) win(x + 40, y + 34, 48, 50, '#355e7a'); else { g.fillStyle = '#5a3b28'; g.fillRect(x + 44, y + 24, 40, 92); g.fillStyle = '#26333c'; g.fillRect(x + 50, y + 30, 28, 40); } g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y + 84, 128, 4); g.strokeStyle = '#7d7468'; g.lineWidth = 3; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(x + i * 13 + 5, y + 86); g.lineTo(x + i * 13 + 5, y + 122); g.stroke(); } }
        if (row === 2) {
          const q = g.createLinearGradient(0, y + 22, 0, y + 124); q.addColorStop(0, '#6b4a2c'); q.addColorStop(.5, '#33241b'); q.addColorStop(1, '#1d1512'); g.fillStyle = q; g.fillRect(x + 6, y + 22, 116, 102); e.fillStyle = '#d9a85c'; e.fillRect(x + 6, y + 22, 116, 70);
          if (b === 0) { for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) { g.fillStyle = ['#d8443a', '#e9b83a', '#3b86b5', '#58a05c', '#efe9da'][(i + (r() * 2 | 0)) % 5]; g.fillRect(x + 12 + i * 9, y + 26 + j * 9, 7, 7.5); } }
          if (b === 1) for (let i = 0; i < 8; i++) { g.fillStyle = ['#a8325a', '#d98a2b', '#2d6f8f', '#6b8f3a', '#7a4a8f', '#c94f3a', '#e0c26a', '#3f8f86'][i]; g.fillRect(x + 12 + i * 13.5, y + 28, 11, 52 + r() * 14); g.fillStyle = 'rgba(255,220,120,.6)'; g.fillRect(x + 12 + i * 13.5, y + 72, 11, 3); }
          if (b === 2) { for (let j = 0; j < 3; j++) { g.fillStyle = '#8f6a45'; g.fillRect(x + 12, y + 46 + j * 17, 104, 2); for (let i = 0; i < 13; i++) { g.fillStyle = ['#d9d2c0', '#b56a3a', '#8fb0b8', '#c9a13a'][r() * 4 | 0]; const h = 7 + r() * 7; g.fillRect(x + 14 + i * 7.8, y + 46 + j * 17 - h, 5.5, h); } } }
          if (b === 3) { g.fillStyle = '#c9b48a'; g.beginPath(); g.arc(x + 44, y + 62, 9, 0, 7); g.fill(); g.fillStyle = '#7d5238'; g.beginPath(); g.arc(x + 44, y + 60, 8, 0, 7); g.fill(); g.fillStyle = '#e9e4d6'; g.fillRect(x + 32, y + 70, 24, 26); g.fillStyle = '#d9a43a'; g.fillRect(x + 78, y + 50, 26, 3); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#e8c23a' : '#7fa63a'; g.beginPath(); g.ellipse(x + 80 + i * 3, y + 60 + (i % 3) * 5, 3, 8, .3, 0, 7); g.fill(); } }
          g.fillStyle = ['#a07045', '#cfd3d6', '#8f5a34', '#b9a27c'][b]; g.fillRect(x + 8, y + 96, 78, 28); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 8, y + 96, 78, 4);
        }
        if (row === 3) { const k = ['#3f7ea6', '#8c9299', '#4c8c66', '#a4533b'][b]; g.fillStyle = k; g.fillRect(x + 8, y + 22, 112, 102); g.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < 17; i++) g.fillRect(x + 8, y + 24 + i * 6, 112, 2); }
        if (row === 5) { win(x + 38, y + 42, 50, 46); g.fillStyle = '#b5452f'; g.fillRect(x, y + 112, 128, 12); }
        if (row === 6) { g.fillStyle = '#2f5870'; g.fillRect(x + 4, y + 12, 120, 104); g.fillStyle = 'rgba(200,230,245,.4)'; g.fillRect(x + 4, y + 12, 60, 50); g.fillStyle = '#d5dade'; g.fillRect(x + 62, y + 12, 4, 104); g.fillRect(x + 4, y + 62, 120, 4); if (b !== 2) { e.fillStyle = '#d8ecff'; e.fillRect(x + 4, y + 12, 120, 50); } }
      }
    }
    // temple wall stripes
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#fff' : '#c8372b'; g.fillRect(i * 32, 7 * R, 32, R); }
  });
  T.glow = new THREE.CanvasTexture(glow); T.glow.colorSpace = THREE.SRGBColorSpace; T.glow.wrapS = THREE.RepeatWrapping;
  // Shop boards: typical trades, not real businesses.
  const S = [['முருகன் டீ ஸ்டால்', 'TEA · COFFEE'], ['அன்னபூரணி மெஸ்', 'MEALS READY'], ['ஸ்ரீ துணிக்கடை', 'TEXTILES'], ['மீனாட்சி ஜுவல்லர்ஸ்', 'GOLD & SILVER'], ['வைகை மெடிக்கல்ஸ்', 'MEDICALS'], ['தேனி பேக்கரி', 'BAKERY · SWEETS'], ['மொபைல் வேர்ல்ட்', 'MOBILES'], ['செல்வம் ஸ்டோர்ஸ்', 'PROVISIONS'], ['ஏலக்காய் மண்டி', 'CARDAMOM'], ['பரோட்டா கடை', 'PAROTTA STALL'], ['ஜிகர்தண்டா', 'JIGARTHANDA'], ['பழக்கடை', 'FRUITS'], ['சலூன்', 'SALOON'], ['டூ வீலர் சர்வீஸ்', 'BIKE SERVICE'], ['புத்தகக் கடை', 'BOOKS'], ['ஹார்டுவேர்ஸ்', 'HARDWARES'], ['பூக்கடை', 'FLOWERS'], ['ஜெராக்ஸ்', 'XEROX · PRINT'], ['சைக்கிள் மார்ட்', 'CYCLE MART'], ['ஆப்டிகல்ஸ்', 'OPTICALS'], ['ஸ்டுடியோ', 'PHOTO STUDIO'], ['பாத்திரக் கடை', 'VESSELS'], ['தேங்காய் மண்டி', 'COCONUTS'], ['பட்டு மாளிகை', 'SILKS']];
  const K = [['#c8102e', '#fff'], ['#ffc21a', '#7a0f1c'], ['#0b5fa5', '#fff'], ['#fff', '#c8102e'], ['#1d7a46', '#fff'], ['#6b1d6b', '#ffd94a']];
  T.signs = paint(1024, 1024, g => { S.forEach(([a, b], i) => { const x = i % 3 * 341, y = (i / 3 | 0) * 128, [bg, fg] = K[(i * 5 + (i / 3 | 0)) % 6]; g.fillStyle = bg; g.fillRect(x, y, 341, 128); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(x + 7, y + 7, 327, 114); g.fillStyle = fg; g.textAlign = 'center'; g.font = `800 46px ${FONT}`; g.fillText(a, x + 170, y + 66, 306); g.font = `700 30px ${FONT}`; g.fillText(b, x + 170, y + 105, 300); }); }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
  T.signUV = i => { const c = i % 3, r = (i / 3 | 0) % 8; return [c * 341 / 1024, 1 - (r + 1) / 8, (c + 1) * 341 / 1024, 1 - r / 8]; };
  T.signCount = S.length;
  T.rail = paint(128, 128, (g, w, h) => { g.fillStyle = '#8b8178'; g.fillRect(0, 0, w, h); speck(g, w, h, 2500, .3); g.fillStyle = '#4c4038'; for (let i = 0; i < 4; i++) g.fillRect(18, i * 32 + 8, 92, 12); g.fillStyle = '#c9c4bd'; g.fillRect(36, 0, 6, h); g.fillRect(86, 0, 6, h); });
  return T;
}
// A name board drawn on a canvas.
export function board(lines, { w = 8, h = 2, bg = '#0a6b3d', fg = '#fff', edge = '#fff' } = {}) {
  const k = Math.min(128, 1024 / w), t = paint(Math.round(w * k), Math.round(h * k), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = edge; g.lineWidth = H * .03; g.strokeRect(H * .05, H * .05, W - H * .1, H * .9); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = lines.length; lines.forEach((s, i) => { g.font = `800 ${H * .74 / n}px ${FONT}`; g.fillText(s, W / 2, H * (.12 + .76 * (i + .56) / n), W * .9); }); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12, side: THREE.FrontSide }));
  const back = new THREE.Mesh(m.geometry, m.material); back.rotation.y = Math.PI; back.position.z = -.12; m.add(back); return m;
}
