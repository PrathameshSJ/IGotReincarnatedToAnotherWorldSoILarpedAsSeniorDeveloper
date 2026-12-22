// The title page: the whole office in very serious manga poses, with ink outlines, over a drawn background that keeps moving.
import * as THREE from 'three';
import { makeAnimal, bake, box, ball, cyl, MAT } from './models.js';
import { rays, INK } from './ink.js';

const line = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }); line.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.021;'); };
export const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60); let cast = null, C, tex, T = 0, last = -1;
// name, position, size, turn [x,y,z], arms [[x,z],[x,z]], legs [x,x], head [x,y,z]
const POSES = [
  ['hero', [0.35, -0.55, 2.2], 1.95, [0.12, -0.35, 0.36], [[-1.62, 0.5], [0.2, -2.35]], [-1.5, 0.9], [0.02, 0.3, -0.3]],
  ['Badshah', [0.1, 1.05, -2.6], 3.1, [0.12, 0, 0.04], [[-0.5, 1.7], [-0.5, -1.7]], [0, 0], [0.16, 0, -0.08]],
  ['Bhola', [2.2, 0.75, 0.7], 1.15, [0.1, -0.45, -0.38], [[-1.3, 0.2], [0.2, -2.1]], [-1, 0.8], [0, 0.2, 0.25]],
  ['Dot', [-1.75, 1.75, 0.2], 1.0, [0.2, 0.5, 0.55], [[-2.8, 0.5], [-2.8, -0.5]], [-1.3, 0.9], [-0.1, 0, -0.25]],
  ['Pogo', [1.85, 2.45, -0.5], 1.05, [0.25, -0.4, -0.7], [[0, 2.5], [0, -2.0]], [1.2, -1.2], [-0.1, 0, 0.3]],
  ['Chutney', [-2.25, 0.3, 0.8], 1.05, [-0.62, 0.75, 0.05], [[-2.6, 0.6], [-1.3, -0.2]], [-1.3, -1.3], [0.35, 0, 0]],
  ['Kevin Jr', [-1.45, -0.75, 2.4], 0.85, [0.1, 0.4, 0.25], [[-2.9, 0.5], [-2.9, -0.5]], [-0.9, 0.6], [-0.3, 0, 0.2]],
  ['Biscuit', [2.85, 1.45, -0.6], 1.0, [0, -0.3, 1.25], [[-0.3, 0.4], [-2.6, -0.6]], [0.3, -0.2], [0.2, 0, 0.2]],
  ['Miso', [-2.9, 1.15, -0.5], 1.05, [0, 0.4, 0.3], [[0.2, 0.7], [-0.2, -2.7]], [-0.6, 0.6], [0.1, -0.3, -0.3]],
  ['Waddles', [1.75, -0.7, 2.6], 0.8, [0.45, -0.35, -0.2], [[0.6, 1.2], [0.6, -1.2]], [0.5, -0.7], [0.35, 0, 0]],
  ['Momo', [2.75, -0.35, 1.2], 0.95, [0, -0.35, 0.03], [[0, 0.3], [0, -0.3]], [0, 0], [0.05, 0, 0]],
  ['Truffle', [-2.55, 2.75, -1.3], 1.0, [0.3, 0.4, -0.5], [[-1.6, 0.2], [-1.6, -0.2]], [-1, 1], [-0.2, 0, 0.2]],
  ['Jalebi', [3.1, 3.0, -1.6], 1.0, [0, -0.5, 0.35], [[-2.4, 0.2], [0.3, -0.9]], [0.7, -0.9], [0, 0, -0.3]],
];
function paint(t) {
  const g = C.getContext('2d'), W = C.width, H = C.height, x = W * 0.5, y = H * 0.47; const q = g.createRadialGradient(x, y, 20, x, y, W * 0.48); q.addColorStop(0, '#fff3b0'); q.addColorStop(0.34, '#ffc83a'); q.addColorStop(0.7, '#f2602c'); q.addColorStop(1, '#b3202c'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffffff2e'; for (let j = 0; j < H; j += 18) for (let i = (j / 18 % 2) * 9; i < W; i += 18) { const r = Math.hypot(i - x, j - y) / W * 11; if (r > 1.5) { g.beginPath(); g.arc(i, j, Math.min(r, 6.5), 0, 7); g.fill(); } }
  rays(g, x, y, W * 0.2, W * 1.1, 54, '#a81c2c'); rays(g, x, y, W * 0.24, W * 1.1, 44, INK); rays(g, x, y, W * 0.22, W * 1.1, 16, '#fff'); tex.needsUpdate = true;
}
function make() {
  cast = []; C = document.createElement('canvas'); C.width = 1280; C.height = 900; tex = new THREE.CanvasTexture(C); tex.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(29, 20.4), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); back.position.set(0, 1.7, -7); scene.add(back);
  scene.add(new THREE.HemisphereLight('#fff8e6', '#d97a5a', 1.9)); const d = new THREE.DirectionalLight('#fff1cc', 2.3); d.position.set(-4, 6, 8); scene.add(d); const r = new THREE.DirectionalLight('#ff9a4a', 2); r.position.set(6, 2, -4); scene.add(r);
  for (const [n, p, k, r, a, l, h] of POSES) { const m = makeAnimal(n), u = m.userData; m.position.set(...p); m.scale.setScalar(k); m.rotation.set(...r); u.arms.forEach((o, i) => o.rotation.set(a[i][0], 0, a[i][1])); u.legs.forEach((o, i) => { o.rotation.x = l[i]; }); u.head.rotation.set(...h);
    const all = []; m.traverse(o => { if (o.isMesh && o.material === MAT) all.push(o); }); all.forEach(o => o.add(new THREE.Mesh(o.geometry, line))); scene.add(m); cast.push({ m, p, r, f: cast.length * 1.7 }); }
  const papers = bake(Array.from({ length: 26 }, (_, i) => [box(0.3, 0.012, 0.4, 0.004), i % 4 ? '#fffdf4' : '#ffe58a', [Math.sin(i * 2.4) * (2 + i * 0.09), (i * 0.61) % 4.6 - 0.6, Math.cos(i * 1.7) * 1.8 - 0.6], [i * 47, i * 83, i * 29]])); papers.add(new THREE.Mesh(papers.geometry, line)); scene.add(papers); cast.papers = papers;
  const ph = new THREE.Group(); ph.add(bake([[box(0.3, 0.5, 0.05, 0.04), INK, [0, 0, 0]], [box(0.24, 0.41, 0.02, 0.01), '#fff6b8', [0, 0, 0.022]]])); ph.position.set(0, -0.36, 0.05); ph.rotation.z = Math.PI; cast[0].m.userData.arms[1].add(ph); cast[0].m.userData.arms[0].scale.setScalar(1.5);
}
export function step(dt, asp) {
  if (!cast) make(); T += dt; const f = Math.floor(T * 7); if (f !== last) { last = f; paint(T); }
  cast.forEach((c, i) => { c.m.position.y = c.p[1] + Math.sin(T * 1.5 + c.f) * (i === 1 ? 0.03 : 0.055); c.m.rotation.z = c.r[2] + Math.sin(T * 1.1 + c.f) * 0.025; }); cast.papers.rotation.y = Math.sin(T * 0.2) * 0.12; cast.papers.position.y = Math.sin(T * 0.5) * 0.12;
  const wide = asp > 1, z = wide ? 13 : 15.5; cam.aspect = asp; cam.position.set(Math.sin(T * 0.3) * 0.25, 1.1, z); cam.lookAt(0, 1.75, 0); if (wide) cam.setViewOffset(1000 * asp, 1000, -190 * asp, 0, 1000 * asp, 1000); else cam.setViewOffset(1000 * asp, 1000, 0, 200, 1000 * asp, 1000);
}
