// Scene, lighting, fixed camera, and the grid office built from a layout JSON.
import * as THREE from 'three';
import { PIECES, bake, tree } from './models.js';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';

export const coarse = matchMedia('(pointer: coarse)').matches;
export const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.75 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
export const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9d58a');
scene.fog = new THREE.Fog('#a9d58a', 34, 60);
export const camera = new THREE.PerspectiveCamera(27, 1, 1, 90);

export const hemi = new THREE.HemisphereLight('#fff6e0', '#c9a884', 1.75);
export const sun = new THREE.DirectionalLight('#ffe9c4', 2.1);
sun.castShadow = true;
sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
scene.add(hemi, sun, sun.target);

/* ---------- fixed camera: same angle always, only slides with you ---------- */
export const view = { x: 9, z: 6, dist: 20, shake: 0, overview: false, title: false, focus: null };
const DIR = new THREE.Vector3(0, 1.0, 0.92).normalize();
export function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}
export function moveCamera(dt, tx, tz, L) {
  const a = camera.aspect, th = Math.tan(camera.fov * Math.PI / 360);
  let dist = a > 1 ? 17 : Math.min(26, 4.6 / (th * a));
  if (view.overview) dist = Math.max((L.d + 7) * 0.8 / (2 * th), (L.w + 3) / (2 * th * a));
  const halfW = th * a * dist, clamp = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  if (view.overview) { tx = L.w / 2; tz = L.d / 2 + 1.5; }
  else { tx = view.title && a > 1 ? 3.4 : clamp(tx, halfW - 1.4, L.w - halfW + 1.4); tz = clamp(tz, 4, L.d - 3.9) + (a < 1 ? 1.2 : 0); }
  if (view.focus) { tx = view.focus.x; tz = view.focus.z + (a > 1 ? 1.1 : 1.5); dist = a > 1 ? 9.5 : 12.5; }
  const k = 1 - Math.exp(-(view.focus ? 3 : 5) * dt);
  view.x += (tx - view.x) * k; view.z += (tz - view.z) * k; view.dist += (dist - view.dist) * k;
  view.shake = Math.max(0, view.shake - dt * 2.5);
  const s = view.shake * 0.14, sx = (Math.random() - 0.5) * s, sy = (Math.random() - 0.5) * s;
  camera.position.set(view.x + sx, DIR.y * view.dist + sy, view.z + DIR.z * view.dist);
  camera.lookAt(view.x + sx, 0.4, view.z);
  sun.position.set(view.x - 7, 15, view.z + 7); sun.target.position.set(view.x, 0, view.z);
  const r = Math.min(18, Math.max(11, halfW + 3)), c = sun.shadow.camera;
  if (Math.abs(c.right - r) > 1) { c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 45; c.updateProjectionMatrix(); }
}

/* ---------- painted textures ---------- */
function paint(w, h, fn, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);
const floorTex = (w, d) => paint(512, 512, (g, W, H) => {
  const cols = ['#dcae72', '#d6a568', '#e2b67c', '#d9a96c'];
  for (let r = 0; r < 8; r++) for (let i = -1; i < 3; i++) {
    const y = r * 64, x = i * 256 + ((r * 97) % 256); g.fillStyle = cols[(rnd() * 4) | 0]; g.fillRect(x, y, 256, 64);
    g.strokeStyle = 'rgba(140,90,45,.16)'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { const yy = y + 12 + rnd() * 40; g.beginPath(); g.moveTo(x + 10, yy); g.bezierCurveTo(x + 80, yy + 7, x + 160, yy - 7, x + 246, yy); g.stroke(); }
    g.strokeStyle = 'rgba(120,72,36,.5)'; g.lineWidth = 3; g.strokeRect(x, y, 256, 64);
  }
}, w / 4, d / 4);
const paperTex = w => paint(256, 256, g => {
  g.fillStyle = '#f5e2b8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#efd6a2'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 32, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { // little sprigs
    const x = i * 64 + 16 + (j % 2) * 32, y = j * 64 + 26; g.fillStyle = '#8fb58a'; for (const a of [-0.7, 0.7]) { g.beginPath(); g.ellipse(x + a * 7, y, 7, 3.4, a, 0, 7); g.fill(); }
    g.fillStyle = '#e08a6c'; g.beginPath(); g.arc(x, y - 6, 4, 0, 7); g.fill(); }
}, w / 2, 1);
const grassTex = () => paint(256, 256, g => {
  g.fillStyle = '#a9d58a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#9ccb7c';
  for (let i = 0; i < 34; i++) { const x = rnd() * 240 + 8, y = rnd() * 240 + 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y - 9); g.lineTo(x + 10, y); g.fill(); }
}, 24, 24);

/* ---------- layout helpers ---------- */
export const size = it => { const p = PIECES[it.t]; return it.r % 2 ? [p.d, p.w] : [p.w, p.d]; };
export const centre = it => { const [w, d] = size(it); return [it.x + w / 2, it.z + d / 2]; };
export function buildGrid(L) {
  const g = Array.from({ length: L.d }, () => new Uint8Array(L.w));
  for (const it of L.items) { if (PIECES[it.t].flat) continue; const [w, d] = size(it); for (let z = it.z; z < it.z + d; z++) for (let x = it.x; x < it.x + w; x++) if (g[z] && x < L.w && x >= 0) g[z][x] = 1; }
  return g;
}
// Breadth-first path from a point to any free cell touching `it` (or onto it when flat).
export function pathTo(L, grid, px, pz, it) {
  const [w, d] = size(it), flat = PIECES[it.t].flat, sx = Math.max(0, Math.min(L.w - 1, px | 0)), sz = Math.max(0, Math.min(L.d - 1, pz | 0));
  const goal = (x, z) => flat ? x >= it.x && x < it.x + w && z >= it.z && z < it.z + d : (x >= it.x && x < it.x + w && (z === it.z - 1 || z === it.z + d)) || (z >= it.z && z < it.z + d && (x === it.x - 1 || x === it.x + w));
  const prev = new Map([[sz * L.w + sx, -1]]), q = [[sx, sz]];
  while (q.length) {
    const [x, z] = q.shift();
    if (goal(x, z)) { const out = []; let k = z * L.w + x; while (k !== -1) { out.unshift([k % L.w + 0.5, ((k / L.w) | 0) + 0.5]); k = prev.get(k); } return out; }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz, k = nz * L.w + nx; if (nx < 0 || nz < 0 || nx >= L.w || nz >= L.d || grid[nz][nx] || prev.has(k)) continue; prev.set(k, z * L.w + x); q.push([nx, nz]); }
  }
  return null;
}

/* ---------- office shell + props ---------- */
export const office = new THREE.Group(); scene.add(office);
export function buildOffice(L, editing = false) {
  office.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); office.clear();
  const { w, d } = L, mesh = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; office.add(m); return m; };
  const lam = o => new THREE.MeshLambertMaterial(o);
  const lawn = mesh(new THREE.PlaneGeometry(120, 120), lam({ map: grassTex() }), w / 2, -0.32, d / 2); lawn.rotation.x = -Math.PI / 2;
  const floor = mesh(new THREE.PlaneGeometry(w, d), lam({ map: floorTex(w, d) }), w / 2, 0, d / 2); floor.rotation.x = -Math.PI / 2;
  mesh(new RoundedBoxGeometry(w + 0.5, 0.34, d + 0.5, 2, 0.08), lam({ color: '#b98552' }), w / 2, -0.19, d / 2);
  // back wall with windows, short side walls so nothing hides the player
  const H = 2.5, back = mesh(new THREE.BoxGeometry(w + 0.4, H, 0.2), lam({ map: paperTex(w) }), w / 2, H / 2, -0.1); back.castShadow = false;
  office.add(bake([
    [new RoundedBoxGeometry(w + 0.6, 0.16, 0.34, 2, 0.05), '#a9713f', [w / 2, H + 0.05, -0.1]], [new RoundedBoxGeometry(w, 0.6, 0.08, 2, 0.02), '#c98f55', [w / 2, 0.3, 0.03]], [new RoundedBoxGeometry(w, 0.07, 0.12, 2, 0.02), '#a9713f', [w / 2, 0.62, 0.05]],
    ...[-0.1, w + 0.1].flatMap(x => [[new RoundedBoxGeometry(0.2, 0.8, d + 0.2, 2, 0.03), '#e9d3a8', [x, 0.4, d / 2]], [new RoundedBoxGeometry(0.3, 0.1, d + 0.3, 2, 0.03), '#a9713f', [x, 0.84, d / 2]]]),
    ...Array.from({ length: Math.floor(w / 4) }, (_, i) => { const x = (i + 0.5) * w / Math.floor(w / 4); return [
      [new RoundedBoxGeometry(1.5, 1.05, 0.1, 2, 0.05), '#fff6e0', [x, 1.68, 0.02]], [new RoundedBoxGeometry(1.3, 0.86, 0.06, 2, 0.03), '#bfe6ee', [x, 1.68, 0.06]], [new RoundedBoxGeometry(0.07, 0.9, 0.08, 1, 0.02), '#fff6e0', [x, 1.68, 0.08]],
      [new THREE.SphereGeometry(0.2, 12, 8), '#fff', [x + 0.3, 1.8, 0.05], [0, 0, 0], [1.3, 0.6, 0.3]], [new RoundedBoxGeometry(1.6, 0.08, 0.22, 2, 0.03), '#a9713f', [x, 1.13, 0.08]]]; }).flat(),
  ]));
  [[-2.4, 1, 1.25], [-3.4, 5, 1], [w + 2.3, 2, 1.1], [w + 3.2, 7, 1.3], [-2.6, 9.5, 0.9], [w + 2.2, 11, 0.85], [2, -3, 1.3], [w * 0.4, -3.6, 1.2], [w * 0.75, -3, 1.4], [w, -3.8, 1.2]].forEach(([x, z, s], i) => { const t = tree(s, i % 2 ? '#7dbb63' : '#6db06b'); t.position.set(x, -0.32, z); office.add(t); });
  const props = [];
  for (const it of L.items) {
    const p = PIECES[it.t]; if (!p || (p.editorOnly && !editing)) continue;
    const m = p.make(); const [cx, cz] = centre(it); m.position.set(cx, 0, cz); m.rotation.y = -it.r * Math.PI / 2; if (p.flat) m.castShadow = false;
    office.add(m); props.push({ it, mesh: m });
  }
  return props;
}

export function project(x, y, z) {
  const v = new THREE.Vector3(x, y, z).project(camera);
  return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
}
