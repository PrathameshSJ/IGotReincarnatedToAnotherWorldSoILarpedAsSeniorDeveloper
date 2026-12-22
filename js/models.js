// Every model is built from soft primitives baked into one vertex-coloured mesh, so a prop = 1 draw call.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';

export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const D = Math.PI / 180;

export const box = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r, s = 18) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7));
export const cyl = (a, b, h, s = 18) => new THREE.CylinderGeometry(a, b, h, s);
export const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12);
export const torus = (r, t, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 8, 20, arc);

// part = [geometry, colour, [x,y,z], [rx,ry,rz] degrees, [sx,sy,sz]]
export function bake(parts) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const geos = parts.map(([g, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]]) => {
    const n = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
    q.setFromEuler(new THREE.Euler(r[0] * D, r[1] * D, r[2] * D));
    n.applyMatrix4(m.compose(new THREE.Vector3(...p), q, new THREE.Vector3(...s)));
    c.set(col);
    const a = new Float32Array(n.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; }
    n.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return n;
  });
  const mesh = new THREE.Mesh(mergeGeometries(geos), MAT);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

const WOOD = '#c98f55', WOOD2 = '#a9713f', CREAM = '#fbf0d5', INK = '#4b3a33';

/* ---------- things you carry ---------- */
export const ITEMS = {
  coffee: () => bake([
    [cyl(0.15, 0.12, 0.26), '#fffaf0', [0, 0.13, 0]], [cyl(0.125, 0.125, 0.02), '#6b4024', [0, 0.255, 0]],
    [cyl(0.155, 0.14, 0.09), '#dd6a4d', [0, 0.13, 0]], [torus(0.075, 0.022), '#fffaf0', [0.17, 0.14, 0]]]),
  manual: () => bake([
    [box(0.42, 0.13, 0.32, 0.03), '#c9503f', [0, 0.08, 0]], [box(0.4, 0.09, 0.3, 0.01), '#fff6dc', [0.02, 0.08, 0.01]],
    [box(0.2, 0.01, 0.1, 0.004), '#f3c64b', [0, 0.148, 0]]]),
  cable: () => bake([
    [torus(0.15, 0.035), '#4a90b8', [0, 0.06, 0], [90, 0, 0]], [torus(0.14, 0.035), '#5aa6cf', [0.01, 0.12, 0], [84, 0, 0]],
    [box(0.1, 0.07, 0.07, 0.02), '#f7e7b0', [0.2, 0.1, 0.06]]]),
  duck: () => bake([
    [ball(0.17), '#ffd23e', [0, 0.14, 0], [0, 0, 0], [1, 0.8, 1.2]], [ball(0.115), '#ffd23e', [0, 0.32, 0.09]],
    [ball(0.05), '#f08a2c', [0, 0.3, 0.2], [0, 0, 0], [1.2, 0.5, 1]], [ball(0.06), '#ffd23e', [0, 0.2, -0.2], [-30, 0, 0], [0.8, 0.6, 1.3]],
    [ball(0.018), INK, [0.055, 0.35, 0.18]], [ball(0.018), INK, [-0.055, 0.35, 0.18]]]),
};

/* ---------- furniture. local origin = footprint centre, front = +z ---------- */
const bookRow = (y, x0, x1, seed) => {
  const cols = ['#d9634a', '#5a9e8f', '#f0bf4c', '#7a86b8', '#e79a86', '#8fb35c'], out = [];
  for (let x = x0, i = seed; x < x1; i++) {
    const w = 0.07 + ((i * 37) % 5) * 0.012, h = 0.27 + ((i * 53) % 7) * 0.014;
    out.push([box(w, h, 0.26, 0.012), cols[(i * 7) % 6], [x + w / 2, y + h / 2, 0.06], [0, 0, i % 6 === 5 ? -9 : 0]]);
    x += w + 0.012;
  }
  return out;
};

// Walls, glass and doorways join up with whatever stands next to them. arms = [north, east, south, west]
export function tileParts(t, arms, ox = 0, oz = 0, panes) {
  const out = [], B = (w, h, d, c, x, y, z) => out.push([new THREE.BoxGeometry(w, h, d), c, [ox + x, y, oz + z]]), dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  if (t === 'door') { const ew = arms[1] || arms[3], P = (k, on) => { if (on) B(ew ? 0.14 : 0.4, 2.1, ew ? 0.4 : 0.14, WOOD2, ew ? k * 0.46 : 0, 1.05, ew ? 0 : k * 0.46); }; P(-1, (ew ? arms[3] : arms[0]) !== 2); P(1, (ew ? arms[1] : arms[2]) !== 2); B(ew ? 1.06 : 0.4, 0.18, ew ? 0.4 : 1.06, WOOD2, 0, 2.12, 0); B(ew ? 1 : 0.5, 0.02, ew ? 0.5 : 1, '#8a5a35', 0, 0.012, 0); return out; }
  const g = t === 'glass', H = g ? 1.5 : 1.2, th = g ? 0.12 : 0.3; B(th, H, th, g ? '#e9f1ee' : '#f1dfb8', 0, H / 2, 0);
  const strip = (dx, dz, len, at) => { const S = (th2, h, c, y) => B(dx ? len : th2, h, dx ? th2 : len, c, dx * at, y, dz * at);
    if (g) { S(0.12, 0.3, '#e9f1ee', 0.15); S(0.12, 0.08, '#e9f1ee', 1.48); panes?.push([ox + dx * at, 0.88, oz + dz * at, dx ? len : 0.04, dx ? 0.04 : len]); } else { S(0.3, 1.2, '#f1dfb8', 0.6); S(0.34, 0.42, '#7fae9b', 0.21); S(0.4, 0.09, WOOD2, 1.22); } };
  dirs.forEach(([dx, dz], i) => { if (arms[i]) strip(dx, dz, 0.5, 0.25); }); if (!g) { B(0.34, 0.42, 0.34, '#7fae9b', 0, 0.21, 0); B(0.4, 0.09, 0.4, WOOD2, 0, 1.22, 0); } return out;
}

export const PIECES = {
  desk: { label: 'Desk + worker', w: 2, d: 2, make: () => bake([
    [box(1.8, 0.12, 0.86, 0.05), WOOD, [0, 0.62, 0.5]], [box(1.62, 0.46, 0.08, 0.03), WOOD2, [0, 0.36, 0.78]],
    [box(0.1, 0.6, 0.7, 0.03), WOOD2, [-0.8, 0.3, 0.5]], [box(0.1, 0.6, 0.7, 0.03), WOOD2, [0.8, 0.3, 0.5]],
    // chunky monitor parked to one side so the worker's face stays visible
    [box(0.52, 0.42, 0.34, 0.07), '#efe4c8', [-0.52, 0.95, 0.52], [0, 14, 0]], [box(0.3, 0.24, 0.2, 0.05), '#dccfae', [-0.5, 0.95, 0.72], [0, 14, 0]],
    [cyl(0.12, 0.15, 0.08), '#dccfae', [-0.52, 0.71, 0.52]],
    [box(0.3, 0.02, 0.22, 0.01), '#fffaf0', [0.5, 0.69, 0.62], [0, 18, 0]], [box(0.3, 0.02, 0.22, 0.01), '#fdeec0', [0.54, 0.705, 0.6], [0, -8, 0]],
    [cyl(0.05, 0.045, 0.12), '#5a9e8f', [0.75, 0.74, 0.35]],
    [box(0.6, 0.08, 0.5, 0.04), '#d9775f', [0, 0.36, -0.42]], [cyl(0.05, 0.05, 0.34), INK, [0, 0.17, -0.42]], [cyl(0.24, 0.27, 0.05), INK, [0, 0.04, -0.42]],
  ]) },
  coffee: { label: 'Coffee bar', w: 2, d: 1, station: 'coffee', verb: 'Grab coffee', make: () => bake([
    [box(1.86, 0.72, 0.78, 0.05), '#6fa28d', [0, 0.36, 0]], [box(1.96, 0.1, 0.88, 0.04), CREAM, [0, 0.76, 0]],
    [box(0.6, 0.62, 0.5, 0.1), '#d95d45', [-0.42, 1.12, -0.05]], [box(0.44, 0.24, 0.1, 0.03), INK, [-0.42, 1.06, 0.2]],
    [cyl(0.17, 0.2, 0.2), '#7b4a2a', [-0.42, 1.52, -0.05]], [cyl(0.08, 0.07, 0.12), '#fffaf0', [-0.42, 0.87, 0.26]],
    ...[0.22, 0.44, 0.66].map((x, i) => [cyl(0.085, 0.07, 0.15), ['#fffaf0', '#f0bf4c', '#fffaf0'][i], [x, 0.89, 0.1]]),
    [cyl(0.09, 0.09, 0.3), '#8a5a35', [0.35, 0.96, -0.22]], [cyl(0.09, 0.09, 0.3), '#e8b04a', [0.62, 0.96, -0.22]],
    ...[-0.5, 0, 0.5].map(x => [box(0.4, 0.44, 0.03, 0.015), '#83b7a0', [x, 0.36, 0.39]]),
  ]) },
  books: { label: 'Old manuals', w: 2, d: 1, station: 'manual', verb: 'Take the manual', make: () => bake([
    [box(1.9, 1.7, 0.1, 0.03), WOOD2, [0, 0.85, -0.28]], [box(0.1, 1.72, 0.6, 0.03), WOOD, [-0.92, 0.86, -0.02]], [box(0.1, 1.72, 0.6, 0.03), WOOD, [0.92, 0.86, -0.02]],
    ...[0.06, 0.6, 1.14, 1.7].map(y => [box(1.86, 0.08, 0.6, 0.03), WOOD, [0, y, -0.02]]),
    ...bookRow(0.1, -0.84, 0.8, 1), ...bookRow(0.64, -0.84, 0.35, 9), ...bookRow(1.18, -0.6, 0.84, 4),
    [ball(0.13), '#8fc0c9', [0.6, 0.8, 0.05]], [cyl(0.09, 0.11, 0.05), WOOD2, [0.6, 0.67, 0.05]],
  ]) },
  cables: { label: 'Cable cabinet', w: 1, d: 1, station: 'cable', verb: 'Untangle a cable', make: () => bake([
    [box(0.86, 0.95, 0.7, 0.05), '#7f9cb5', [0, 0.48, 0]], ...[0.22, 0.52, 0.8].map(y => [box(0.72, 0.22, 0.04, 0.02), '#9db6ca', [0, y, 0.35]]),
    ...[0.22, 0.52, 0.8].map(y => [box(0.18, 0.04, 0.05, 0.015), CREAM, [0, y + 0.02, 0.385]]),
    [torus(0.17, 0.04), '#d9634a', [-0.14, 1.0, 0], [84, 0, 0]], [torus(0.15, 0.04), '#f0bf4c', [0.13, 1.03, 0.05], [96, 0, 0]],
    [torus(0.14, 0.035, 4), '#4b3a33', [0.02, 1.08, -0.1], [80, 0, 30]], [torus(0.13, 0.03, 2.6), '#d9634a', [-0.3, 0.86, 0.36], [0, 0, 180]],
  ]) },
  ducks: { label: 'Rubber ducks', w: 1, d: 1, station: 'duck', verb: 'Pick a duck', make: () => {
    const g = [[cyl(0.44, 0.36, 0.55, 24), '#8ecad0', [0, 0.3, 0]], [torus(0.43, 0.05), CREAM, [0, 0.57, 0], [90, 0, 0]], [cyl(0.4, 0.4, 0.02, 24), '#d6f1ee', [0, 0.54, 0]]];
    [[-0.17, 0.08], [0.15, 0.14], [0.02, -0.18]].forEach(([x, z], i) => g.push(
      [ball(0.13, 12), '#ffd23e', [x, 0.62, z], [0, i * 50, 0], [1, 0.8, 1.15]], [ball(0.09, 12), '#ffd23e', [x, 0.76, z + 0.05]],
      [ball(0.036, 8), '#f08a2c', [x, 0.75, z + 0.14], [0, 0, 0], [1.3, 0.5, 1]], [ball(0.013, 6), INK, [x + 0.04, 0.785, z + 0.125]], [ball(0.013, 6), INK, [x - 0.04, 0.785, z + 0.125]]));
    return bake(g);
  } },
  server: { label: 'The Server', w: 2, d: 1, station: 'server', verb: 'Reboot!', mash: 4, make: () => bake([
    ...[-0.47, 0.47].flatMap((x, k) => [
      [box(0.88, 1.75, 0.76, 0.06), k ? '#59667f' : '#4f7a78', [x, 0.9, 0]],
      ...[0.35, 0.68, 1.01, 1.34].flatMap((y, i) => [[box(0.72, 0.24, 0.04, 0.02), '#2f3b49', [x, y, 0.38]],
        [ball(0.03, 8), ['#8fe07a', '#ffd23e', '#ff8a70'][(i + k) % 3], [x + 0.26, y, 0.405]], [ball(0.03, 8), '#8fe07a', [x + 0.16, y, 0.405]],
        [box(0.3, 0.03, 0.01, 0.004), '#73859a', [x - 0.14, y, 0.405]]])]),
    [box(0.34, 0.26, 0.02, 0.01), '#ffe58a', [-0.5, 1.56, 0.4], [0, 0, 6]],
  ]) },
  printer: { label: 'Printer', w: 1, d: 1, station: 'printer', verb: 'Whack it!', mash: 3, make: () => bake([
    [box(0.8, 0.5, 0.66, 0.04), WOOD, [0, 0.25, 0]], [box(0.8, 0.42, 0.62, 0.1), '#eee5d3', [0, 0.72, 0]], [box(0.56, 0.06, 0.1, 0.02), INK, [0, 0.68, 0.3]],
    [box(0.44, 0.02, 0.34, 0.008), '#ffffff', [0, 0.65, 0.42], [16, 0, 0]], [box(0.46, 0.34, 0.03, 0.01), '#ffffff', [0, 1.03, -0.16], [-18, 0, 0]],
    [ball(0.035, 8), '#ff6a4d', [0.28, 0.85, 0.3]], [ball(0.035, 8), '#8fe07a', [0.18, 0.85, 0.3]],
  ]) },
  plant: { label: 'Plant', w: 1, d: 1, make: () => bake([
    [cyl(0.27, 0.2, 0.36), '#d9775f', [0, 0.18, 0]], [cyl(0.29, 0.29, 0.08), '#e58d74', [0, 0.36, 0]], [cyl(0.24, 0.24, 0.03), '#6b4a35', [0, 0.4, 0]],
    ...[0, 60, 120, 180, 240, 300].map((a, i) => [ball(0.16, 12), i % 2 ? '#5f9d58' : '#79b765', [Math.sin(a * D) * 0.2, 0.72 + (i % 3) * 0.13, Math.cos(a * D) * 0.2], [i % 2 ? 28 : -20, a, 0], [0.65, 1.7, 0.4]]),
    [ball(0.15, 12), '#8cc572', [0, 1.08, 0], [0, 30, 0], [0.6, 1.8, 0.5]],
  ]) },
  sofa: { label: 'Sofa', w: 2, d: 1, make: () => bake([
    [box(1.8, 0.34, 0.8, 0.12), '#e0a458', [0, 0.28, 0.03]], [box(1.8, 0.62, 0.26, 0.12), '#d4944a', [0, 0.58, -0.3]],
    [box(0.26, 0.52, 0.82, 0.12), '#d4944a', [-0.82, 0.4, 0.02]], [box(0.26, 0.52, 0.82, 0.12), '#d4944a', [0.82, 0.4, 0.02]],
    [box(0.36, 0.34, 0.14, 0.06), '#5a9e8f', [-0.45, 0.6, -0.08], [-16, 0, 10]],
    ...[[-0.75, 0.3], [0.75, 0.3], [-0.75, -0.3], [0.75, -0.3]].map(([x, z]) => [cyl(0.05, 0.04, 0.14, 8), WOOD2, [x, 0.07, z]]),
  ]) },
  table: { label: 'Snack table', w: 1, d: 1, make: () => bake([
    [cyl(0.44, 0.44, 0.08, 28), WOOD, [0, 0.52, 0]], [cyl(0.07, 0.07, 0.48), WOOD2, [0, 0.26, 0]], [cyl(0.24, 0.28, 0.06), WOOD2, [0, 0.03, 0]],
    [cyl(0.24, 0.17, 0.07, 24), CREAM, [0, 0.6, 0]], [torus(0.08, 0.045), '#ef9db0', [-0.07, 0.67, 0.02], [80, 0, 0]], [torus(0.08, 0.045), '#8a5a35', [0.09, 0.68, -0.03], [100, 0, 0]],
  ]) },
  lamp: { label: 'Lamp', w: 1, d: 1, make: () => bake([
    [cyl(0.2, 0.24, 0.06), WOOD2, [0, 0.03, 0]], [cyl(0.035, 0.035, 1.3, 10), WOOD2, [0, 0.68, 0]], [cyl(0.18, 0.32, 0.36, 24), '#ffe3a0', [0, 1.42, 0]],
  ]) },
  wall: { label: 'Wall', w: 1, d: 1, tile: true, make: () => bake(tileParts('wall', [0, 1, 0, 1])) },
  glass: { label: 'Glass wall', w: 1, d: 1, tile: true, make: () => bake(tileParts('glass', [0, 1, 0, 1])) },
  door: { label: 'Doorway', w: 1, d: 1, flat: true, tile: true, make: () => bake(tileParts('door', [0, 1, 0, 1])) },
  pillar: { label: 'Pillar', w: 1, d: 1, make: () => bake([[box(0.62, 2.7, 0.62, 0.05), '#f4e8cd', [0, 1.35, 0]], [box(0.8, 0.22, 0.8, 0.05), WOOD2, [0, 0.11, 0]], [box(0.8, 0.16, 0.8, 0.05), WOOD2, [0, 2.7, 0]], [box(0.66, 0.5, 0.66, 0.04), '#6fa28d', [0, 0.46, 0]], [box(0.34, 0.44, 0.02, 0.01), '#ffe58a', [0, 1.6, 0.32], [0, 0, 4]]]) },
  toilet: { label: 'Toilet', w: 1, d: 1, make: () => bake([[box(0.06, 1.25, 0.95, 0.02), '#7fb3bd', [-0.47, 0.72, 0]], [box(0.06, 1.25, 0.95, 0.02), '#7fb3bd', [0.47, 0.72, 0]], [cyl(0.2, 0.15, 0.34), '#ffffff', [0, 0.17, 0.05]], [cyl(0.25, 0.22, 0.1), '#ffffff', [0, 0.38, 0.08], [0, 0, 0], [1, 1, 1.2]], [torus(0.18, 0.045), '#e9dcc0', [0, 0.44, 0.08], [90, 0, 0], [1, 1.2, 1]], [box(0.46, 0.44, 0.2, 0.05), '#ffffff', [0, 0.66, -0.28]], [cyl(0.07, 0.07, 0.12), '#fffaf0', [0.38, 0.62, 0.15], [0, 0, 90]]]) },
  sink: { label: 'Sink', w: 1, d: 1, make: () => bake([[box(0.9, 0.14, 0.6, 0.05), '#ffffff', [0, 0.72, -0.1]], [cyl(0.2, 0.2, 0.03), '#9fd3dc', [0, 0.79, -0.05]], [cyl(0.07, 0.1, 0.66), '#e9eef0', [0, 0.33, -0.15]], [cap(0.025, 0.12), '#b8c4cc', [0, 0.88, -0.28], [40, 0, 0]], [box(0.74, 0.8, 0.05, 0.05), '#a9713f', [0, 1.5, -0.42]], [box(0.62, 0.68, 0.05, 0.04), '#cfeef4', [0, 1.5, -0.4]], [box(0.08, 0.5, 0.05, 0.02), '#ffffff', [-0.12, 1.5, -0.395], [0, 0, -30]]]) },
  lunch: { label: 'Canteen table', w: 2, d: 2, make: () => bake([[cyl(0.62, 0.62, 0.08, 28), '#fffaf0', [0, 0.6, 0]], [torus(0.62, 0.035), '#d9634a', [0, 0.6, 0], [90, 0, 0]], [cyl(0.08, 0.22, 0.58), '#8d8f98', [0, 0.29, 0]], ...[[0.75, 0], [-0.75, 0], [0, 0.75], [0, -0.75]].flatMap(([x, z], i) => [[cyl(0.2, 0.2, 0.08, 18), ['#5a9e8f', '#f0bf4c'][i % 2], [x, 0.38, z]], [cyl(0.04, 0.12, 0.36, 10), '#8d8f98', [x, 0.18, z]]]), [box(0.34, 0.05, 0.24, 0.02), '#b8c4cc', [0.22, 0.67, 0.1], [0, 20, 0]], [new THREE.ConeGeometry(0.09, 0.13, 3), '#d99a3f', [0.2, 0.75, 0.08]], [new THREE.ConeGeometry(0.09, 0.13, 3), '#d99a3f', [0.3, 0.75, 0.14], [0, 40, 0]], [cyl(0.05, 0.04, 0.13), '#e08a3c', [-0.25, 0.7, -0.1]]]) },
  vending: { label: 'Vending machine', w: 1, d: 1, make: () => bake([[box(0.86, 1.8, 0.7, 0.06), '#c9402f', [0, 0.92, 0]], [box(0.52, 1.1, 0.04, 0.02), '#2f3b49', [-0.1, 1.12, 0.35]], ...[0.75, 1.05, 1.35].flatMap(y => [-0.25, -0.1, 0.05].map((x, i) => [box(0.1, 0.17, 0.05, 0.02), ['#ffd23e', '#8fe07a', '#ff9ad0'][(i + y * 10 | 0) % 3], [x, y, 0.36]])), [box(0.12, 0.3, 0.04, 0.02), '#fff6dc', [0.3, 1.2, 0.35]], [box(0.5, 0.16, 0.04, 0.02), INK, [-0.1, 0.32, 0.35]], [box(0.4, 0.2, 0.02, 0.01), '#fffaf0', [0.05, 1.62, 0.36], [0, 0, -6]]]) },
  cooler: { label: 'Water cooler', w: 1, d: 1, make: () => bake([[box(0.46, 0.9, 0.46, 0.06), '#f4efe0', [0, 0.45, 0]], [cyl(0.2, 0.2, 0.46, 20), '#8fd0e6', [0, 1.18, 0]], [cyl(0.08, 0.2, 0.1, 18), '#8fd0e6', [0, 0.92, 0]], [box(0.24, 0.16, 0.05, 0.02), '#8d8f98', [0, 0.62, 0.23]], [ball(0.03, 8), '#d9634a', [-0.06, 0.68, 0.26]], [ball(0.03, 8), '#5aa6cf', [0.06, 0.68, 0.26]]]) },
  darts: { label: 'Dartboard', w: 1, d: 1, spot: 'darts', make: () => bake([[box(0.96, 1.2, 0.1, 0.04), WOOD2, [0, 1.35, -0.38]], ...[[0.4, '#2f2730'], [0.34, '#fff3d6'], [0.24, '#c9402f'], [0.16, '#fff3d6'], [0.08, '#4f9d7c']].map(([q, k], i) => [cyl(q, q, 0.05 + i * 0.015, 28), k, [0, 1.4, -0.3], [90, 0, 0]]), [cap(0.012, 0.16), '#5aa6cf', [0.12, 1.52, -0.16], [80, 0, 0]], [cap(0.012, 0.16), '#ffd23e', [-0.2, 1.3, -0.16], [80, 0, 0]], [box(0.8, 0.5, 0.34, 0.04), WOOD, [0, 0.25, -0.24]]]) },
  meet: { label: 'Meeting table', w: 4, d: 2, make: () => bake([[box(3.3, 0.12, 1.0, 0.06), '#7a4f36', [0, 0.62, 0]], [box(2.2, 0.56, 0.3, 0.05), '#5d3b28', [0, 0.3, 0]], ...[-1.1, 0, 1.1].flatMap((x, i) => [-1, 1].flatMap(k => [[box(0.5, 0.08, 0.42, 0.04), '#5a7fa5', [x, 0.36, k * 0.72]], [box(0.5, 0.42, 0.08, 0.04), '#4a6b8f', [x, 0.6, k * 0.92]], [cyl(0.05, 0.16, 0.32, 10), INK, [x, 0.17, k * 0.72]], [box(0.26, 0.01, 0.2, 0.004), '#fffaf0', [x + 0.05, 0.69, k * 0.3], [0, i * 14, 0]]])), [cyl(0.1, 0.12, 0.2), '#8fd0e6', [0.4, 0.78, 0]], [box(0.3, 0.1, 0.2, 0.03), INK, [-0.5, 0.73, 0]]]) },
  board: { label: 'Whiteboard', w: 2, d: 1, make: () => bake([[box(1.8, 1.1, 0.07, 0.03), '#8d8f98', [0, 1.35, -0.3]], [box(1.68, 0.98, 0.08, 0.02), '#ffffff', [0, 1.35, -0.29]], ...[[-0.6, 0.2], [-0.35, 0.34], [-0.1, 0.5], [0.15, 0.36], [0.4, 0.16]].map(([x, h], i) => [box(0.16, h, 0.02, 0.005), ['#5aa6cf', '#4f9d7c', '#f0bf4c', '#e08a3c', '#c9402f'][i], [x, 1.0 + h / 2, -0.24]]), [box(0.9, 0.03, 0.02, 0.004), '#c9402f', [0.1, 1.72, -0.24], [0, 0, -14]], [cyl(0.03, 0.03, 0.8, 8), INK, [-0.8, 0.4, -0.3]], [cyl(0.03, 0.03, 0.8, 8), INK, [0.8, 0.4, -0.3]]]) },
  pot: { label: 'The Big Pot', w: 2, d: 2, make: () => bake([[new THREE.SphereGeometry(0.8, 26, 16, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.6), '#3c3a45', [0, 0.85, 0]], [torus(0.78, 0.07), '#565362', [0, 1.1, 0], [90, 0, 0]], [cyl(0.72, 0.72, 0.05, 28), '#d98a3a', [0, 1.02, 0]], [ball(0.12), '#e58d3a', [0.3, 1.06, 0.2]], [ball(0.12), '#f7f0e0', [-0.25, 1.06, 0.1]], ...[0, 90, 180, 270].map(a => [cyl(0.07, 0.09, 0.8, 8), WOOD2, [Math.sin(a * D) * 0.5, 0.08, Math.cos(a * D) * 0.5], [90, a, 0]]), [cyl(0.03, 0.03, 1.3, 8), WOOD, [0.45, 1.4, -0.2], [0, 0, -24]]]) },
  bell: { label: 'The Big Bell', w: 1, d: 1, make: () => bake([[cyl(0.05, 0.05, 1.7, 8), WOOD2, [-0.38, 0.85, 0]], [cyl(0.05, 0.05, 1.7, 8), WOOD2, [0.38, 0.85, 0]], [box(0.95, 0.1, 0.14, 0.03), WOOD, [0, 1.7, 0]], [new THREE.LatheGeometry([[0, 0.5], [0.14, 0.46], [0.2, 0.2], [0.3, 0], [0.26, 0]].map(p => new THREE.Vector2(...p)), 22), '#f3c64b', [0, 1.1, 0]], [ball(0.06, 10), '#a9713f', [0, 1.08, 0]]]) },
  recep: { label: 'Reception', w: 3, d: 1, make: () => bake([[box(2.8, 0.9, 0.5, 0.08), '#6fa28d', [0, 0.45, 0.1]], [box(2.9, 0.1, 0.62, 0.04), CREAM, [0, 0.94, 0.08]], [box(1.6, 0.3, 0.03, 0.02), '#ffe58a', [0, 0.5, 0.36]], [box(0.42, 0.32, 0.26, 0.05), '#efe4c8', [-0.9, 1.16, 0]], [cyl(0.09, 0.11, 0.06), '#f3c64b', [0.4, 1.02, 0.12]], [ball(0.09, 12), '#f3c64b', [0.4, 1.05, 0.12], [0, 0, 0], [1, 0.7, 1]], [cyl(0.08, 0.06, 0.18), '#5aa6cf', [1.0, 1.08, 0.05]], [ball(0.09, 10), '#ff9ad0', [1.0, 1.26, 0.05]], [ball(0.07, 10), '#ffd23e', [1.09, 1.22, 0.08]]]) },
  bucket: { label: 'Janitor cart', w: 1, d: 1, make: () => bake([[box(0.7, 0.1, 0.5, 0.03), '#8d8f98', [0, 0.2, 0]], [cyl(0.24, 0.18, 0.36, 18), '#f0bf4c', [-0.12, 0.42, 0]], [cyl(0.21, 0.21, 0.02, 18), '#9fd3dc', [-0.12, 0.58, 0]], [cyl(0.025, 0.025, 1.2, 8), WOOD, [0.26, 0.8, -0.1], [0, 0, 8]], [box(0.16, 0.3, 0.16, 0.04), '#5a9e8f', [0.24, 0.4, 0.1]], ...[[-0.28, 0.2], [0.28, 0.2], [-0.28, -0.2], [0.28, -0.2]].map(([x, z]) => [ball(0.06, 8), INK, [x, 0.07, z]])]) },
  boxes: { label: 'Boxes', w: 1, d: 1, make: () => bake([[box(0.7, 0.5, 0.6, 0.03), '#c99a62', [0, 0.25, 0], [0, 8, 0]], [box(0.12, 0.51, 0.61, 0.01), '#e8cfa0', [0, 0.25, 0], [0, 8, 0]], [box(0.5, 0.4, 0.46, 0.03), '#b98552', [0.05, 0.7, -0.02], [0, -16, 0]], [box(0.09, 0.41, 0.47, 0.01), '#e8cfa0', [0.05, 0.7, -0.02], [0, -16, 0]]]) },
  cot: { label: 'Sick bed', w: 2, d: 1, make: () => bake([[box(1.8, 0.16, 0.76, 0.05), '#ffffff', [0, 0.42, 0]], [box(1.1, 0.12, 0.8, 0.06), '#9fd3dc', [0.3, 0.5, 0]], [box(0.4, 0.14, 0.56, 0.06), '#fffaf0', [-0.65, 0.55, 0], [0, 0, 8]], ...[[-0.8, 0.3], [0.8, 0.3], [-0.8, -0.3], [0.8, -0.3]].map(([x, z]) => [cyl(0.035, 0.035, 0.4, 8), '#8d8f98', [x, 0.2, z]]), [box(0.06, 0.62, 0.76, 0.03), '#8d8f98', [-0.88, 0.5, 0]], [box(0.02, 0.22, 0.07, 0.01), '#d9402f', [-0.92, 0.7, 0]]]) },
  puddle: { label: 'Wet floor (since 2011)', w: 1, d: 1, flat: true, make: () => bake([[cyl(0.44, 0.44, 0.012, 24), '#a8dce8', [0, 0.012, 0], [0, 0, 0], [1, 1, 0.8]], [cyl(0.2, 0.2, 0.014, 18), '#d5f1f6', [-0.1, 0.014, 0.08]], [box(0.26, 0.42, 0.03, 0.02), '#ffd23e', [0.32, 0.2, -0.24], [-14, 0, 0]], [box(0.26, 0.42, 0.03, 0.02), '#f0b92e', [0.32, 0.2, -0.36], [14, 0, 0]], [box(0.05, 0.16, 0.034, 0.01), INK, [0.32, 0.24, -0.222], [-14, 0, 0]]]) },
  page: { label: 'Diary page', w: 1, d: 1, flat: true, live: true, make: () => bake([[box(0.36, 0.02, 0.46, 0.008), '#fff3c4', [0, 0.05, 0], [0, 18, 0]], ...[-0.12, -0.04, 0.04, 0.12].map(z => [box(0.24, 0.022, 0.018, 0.004), '#a9713f', [0, 0.052, z], [0, 18, 0]])]) },
  rug: { label: 'Rug', w: 3, d: 2, flat: true, make: () => bake([
    [box(2.8, 0.03, 1.8, 0.014), '#5a9e8f', [0, 0.016, 0]], [box(2.56, 0.03, 1.56, 0.014), CREAM, [0, 0.022, 0]], [box(2.4, 0.03, 1.4, 0.014), '#e08a6c', [0, 0.028, 0]],
    ...[-0.8, 0, 0.8].map(x => [box(0.34, 0.03, 0.34, 0.014), CREAM, [x, 0.034, 0], [0, 45, 0]]),
  ]) },
  dock: { label: 'Robot charger', w: 1, d: 1, flat: true, single: true, make: () => bake([
    [cyl(0.4, 0.44, 0.06, 28), '#f7e7c4', [0, 0.03, 0]], [torus(0.32, 0.03), '#4fb6a8', [0, 0.065, 0], [90, 0, 0]],
  ]) },
  start: { label: 'Your start spot', w: 1, d: 1, flat: true, single: true, editorOnly: true, make: () => bake([
    [cyl(0.34, 0.34, 0.04, 28), '#d95d45', [0, 0.02, 0]], [cyl(0.2, 0.2, 0.05, 28), CREAM, [0, 0.025, 0]],
  ]) },
};

export const tree = (s = 1, c = '#7dbb63') => bake([
  [cyl(0.16 * s, 0.22 * s, 0.9 * s), '#9b6b44', [0, 0.45 * s, 0]], [ball(0.75 * s), c, [0, 1.4 * s, 0], [0, 0, 0], [1, 0.9, 1]],
  [ball(0.5 * s), '#92cb74', [-0.25 * s, 1.85 * s, 0.1 * s]], ...[[0.4, 1.35, 0.55], [-0.45, 1.25, 0.5], [0.1, 1.75, 0.55]].map(([x, y, z]) => [ball(0.1 * s, 10), '#e5593f', [x * s, y * s, z * s]])]);

/* ---------- animals ---------- */
export const CAST = {
  hero:    { name: 'You', kind: 'goat', fur: '#efe7d8', pale: '#fffaf0', shirt: '#4f7d6b', trim: '#f0bf4c', pants: '#6b5444', pitch: 0.85 },
  Biscuit: { kind: 'bear', fur: '#b9793f', pale: '#f3d9ad', shirt: '#f0bf4c', trim: '#d9634a', pants: '#5b6f8f', pitch: 0.6, vibe: 'sleepy bear who naps through meetings, says "mrmf"' },
  Miso:    { kind: 'cat', fur: '#8b8fa3', pale: '#f6f1ea', shirt: '#d9634a', trim: '#fff3d6', pants: '#4b3a33', pitch: 1.25, vibe: 'sarcastic grey cat who blames everybody else, says "purrlease"' },
  Pogo:    { kind: 'frog', fur: '#7dba5b', pale: '#e8f3c0', shirt: '#5b83b8', trim: '#ffffff', pants: '#8a5a35', pitch: 0.8, vibe: 'overexcited frog who ships on Fridays, says "ribbit"' },
  Dot:     { kind: 'bunny', fur: '#f6dfe0', pale: '#fffaf5', shirt: '#8a6fa8', trim: '#f0bf4c', pants: '#5a9e8f', pitch: 1.5, vibe: 'anxious rabbit who talks very fast, says "oh no oh no"' },
  Truffle: { kind: 'pig', fur: '#f0a59a', pale: '#fbc7bd', shirt: '#5a9e8f', trim: '#fff3d6', pants: '#6b5444', pitch: 0.7, vibe: 'cheerful pig always thinking of lunch, says "snrk"' },
  Waddles: { kind: 'penguin', fur: '#46566e', pale: '#fffaf0', shirt: '#e08a3c', trim: '#fff3d6', pants: '#46566e', pitch: 1.1, vibe: 'very formal penguin who writes everything as a memo, says "regards"' },
};
Object.assign(CAST, {
  Laddoo:  { kind: 'dog', fur: '#e2b06a', pale: '#fff3dc', shirt: '#4a7fa5', trim: '#fff3d6', pants: '#6b5444', pitch: 0.95, vibe: 'loyal, over-friendly dog who agrees with everybody, says "yes yes yes"' },
  Jalebi:  { kind: 'fox', fur: '#e27d3b', pale: '#fff6ea', shirt: '#6d8f5a', trim: '#f0bf4c', pants: '#4b3a33', pitch: 1.3, vibe: 'sly fox who loves gossip and conspiracy theories, says "between us"' },
  Chutney: { kind: 'mouse', fur: '#a99a92', pale: '#f7ece4', shirt: '#e5a3b3', trim: '#fff', pants: '#5b6f8f', pitch: 1.7, vibe: 'tiny strict mouse from accounts who counts everything, says "to be exact"' },
  Gaju:    { kind: 'elephant', fur: '#9fb0bd', pale: '#c8d4dc', shirt: '#c9503f', trim: '#f0bf4c', pants: '#5b4a42', pitch: 0.5, vibe: 'gentle old elephant who never forgets and is watching for possessions, says "I remember"' },
});
Object.assign(CAST, {
  Badshah: { kind: 'tiger', fur: '#ef9440', pale: '#fff3df', shirt: '#3d3a56', trim: '#c9402f', pants: '#2f2c42', pitch: 0.55, vibe: 'pompous tiger CTO who stole the credit for Gopal\'s login page and took his corner office, says "synergy"' },
  'Kevin Jr':  { kind: 'chick', fur: '#ffd95a', pale: '#fff0b0', shirt: '#7fc4d6', trim: '#ffffff', pants: '#e08a3c', pitch: 1.9, vibe: 'brand new intern who is also called Kevin, which makes everyone flinch. Eager, terrified, has no chair budget, says "is that bad?"' },
  Momo:    { kind: 'panda', fur: '#fbf7ee', pale: '#ffffff', shirt: '#b7cf6a', trim: '#4b3a33', pants: '#4b3a33', pitch: 1.05, vibe: 'intern for eleven years, calm and completely over it, says "I just work here. Unpaid."' },
  Bhola:   { kind: 'raccoon', fur: '#8c8f98', pale: '#f1ede4', shirt: '#3f8f86', trim: '#f0bf4c', pants: '#39597a', pitch: 0.7, vibe: 'wise janitor who has been drying the same wet floor since 2011, sees everything, Gopal\'s best friend, says "mind the floor"' },
});
// what makes each of them visibly themselves
for (const [n, acc, title, dept, health] of [
  ['Biscuit', 'nightcap', 'Backend, asleep', 'Engineering', 'Narcolepsy. Falls asleep mid-word. Everyone just waits.'],
  ['Miso', 'cast', 'Frontend, not guilty', 'Engineering', 'Broken arm. Blames the stairs, the stairs\' manager, and Pogo.'],
  ['Pogo', 'cap', 'Ships on Fridays', 'Engineering', 'Cannot sit still. Has ADHD and nine side projects.'],
  ['Dot', 'glasses', 'Tests everything twice', 'Engineering', 'Anxiety. Has a plan for every disaster, including soup.'],
  ['Laddoo', 'headset', 'Customer support', 'Support', 'Allergic to conflict. And to nuts.'],
  ['Truffle', 'bib', 'Support, mostly lunch', 'Support', 'Diabetic. Carries emergency toffees and guards them.'],
  ['Jalebi', 'patch', 'Marketing and rumours', 'Marketing', 'Pink eye. Tells everybody it was a duel.'],
  ['Waddles', 'cold', 'Memos', 'Accounts', 'Has had the same cold since March. Sneezes in capital letters.'],
  ['Chutney', 'wheelchair', 'Head of accounts', 'Accounts', 'Uses a wheelchair. Fastest thing in the building. Has a horn.'],
  ['Gaju', 'hearing', 'Human Resources', 'HR', 'Wears a hearing aid and turns it off in meetings.'],
  ['Badshah', 'boss', 'CTO, sadly', 'Corner office', 'Perfectly healthy. Very disappointing.'],
  ['Kevin Jr', 'propeller', 'Intern, day one', 'Interns', 'Faints when somebody says "Kevin".'],
  ['Momo', 'lanyard', 'Intern, year eleven', 'Interns', 'Back pain from a chair that is a box.'],
  ['Bhola', 'bandana', 'Janitor, sees all', 'Store room', 'Bad knee. It predicts rain and layoffs.'],
]) Object.assign(CAST[n], { acc, title, dept, health });
CAST.hero.name = 'Gopal';
export const NAMES = Object.keys(CAST).filter(n => n !== 'hero');

export function makeAnimal(id) {
  const c = CAST[id], g = new THREE.Group(), pink = '#ee9a8d';
  const root = new THREE.Group(); g.add(root);

  // body: pear shape, shirt with a stripe, belly button-line
  const body = bake([
    [new THREE.LatheGeometry([[0, 0], [0.24, 0.0], [0.29, 0.08], [0.28, 0.2], [0.22, 0.38], [0.14, 0.5], [0, 0.52]].map(p => new THREE.Vector2(...p)), 22), c.shirt, [0, 0.2, 0]],
    [torus(0.283, 0.03), c.trim, [0, 0.38, 0], [90, 0, 0]], [cyl(0.262, 0.23, 0.12, 22), c.pants, [0, 0.21, 0]],
    ...(id === 'hero' ? [[box(0.05, 0.36, 0.04, 0.015), c.trim, [0, 0.46, 0.255], [-14, 0, 0]], [torus(0.15, 0.045), '#d9634a', [0, 0.68, 0], [90, 0, 0]]] : [[ball(0.03, 8), c.trim, [0, 0.5, 0.25]]]),
    ...(c.kind === 'fox' ? [[ball(0.14, 12), c.fur, [0.05, 0.34, -0.36], [-35, 0, 0], [0.8, 0.8, 1.6]], [ball(0.09, 12), c.pale, [0.05, 0.47, -0.54]]] : []),
    ...(c.kind === 'dog' ? [[cap(0.045, 0.14), c.fur, [0, 0.4, -0.31], [-40, 0, 0]]] : []), ...(c.kind === 'mouse' ? [[torus(0.17, 0.022, 3.4), '#efb7b7', [0.05, 0.32, -0.33], [0, 90, 10]]] : []),
    ...(c.kind === 'cat' ? [[torus(0.2, 0.045, 3.4), c.fur, [0.12, 0.4, -0.3], [0, 90, 20]]] : []),
    ...(c.kind === 'bunny' ? [[ball(0.1, 10), '#fff', [0, 0.3, -0.29]]] : []),
    ...(c.kind === 'bear' ? [[ball(0.08, 10), c.fur, [0, 0.3, -0.29]]] : []),
    ...(c.kind === 'pig' ? [[torus(0.05, 0.02), c.fur, [0, 0.34, -0.31]]] : []),
  ]);
  root.add(body);

  // head
  const w = { frog: 1.16, pig: 1.06, bear: 1.08 }[c.kind] || 1, H = [
    [ball(0.4, 26), c.fur, [0, 0, 0], [0, 0, 0], [w, 0.92, 0.95]],
    [ball(0.055, 10), pink, [0.27 * w, -0.09, 0.265], [0, 40, 0], [1, 0.7, 0.35]], [ball(0.055, 10), pink, [-0.27 * w, -0.09, 0.265], [0, -40, 0], [1, 0.7, 0.35]]];
  const pair = (geo, col, [x, y, z], [rx, ry, rz] = [0, 0, 0], s) => { H.push([geo, col, [x, y, z], [rx, ry, rz], s], [geo, col, [-x, y, z], [rx, -ry, -rz], s]); };
  let eyeY = 0.04, eyeX = 0.155, eyeZ = 0.345, mouthY = -0.14, mouthZ = 0.37;
  if (c.kind === 'bear') { pair(ball(0.14, 14), c.fur, [0.3, 0.3, 0]); pair(ball(0.085, 12), c.pale, [0.31, 0.31, 0.08]); H.push([ball(0.17, 16), c.pale, [0, -0.1, 0.3], [0, 0, 0], [1.15, 0.85, 0.75]], [ball(0.055, 10), INK, [0, -0.03, 0.425], [0, 0, 0], [1.3, 0.9, 0.8]]); mouthY = -0.14; mouthZ = 0.425; }
  if (c.kind === 'cat') { pair(new THREE.ConeGeometry(0.15, 0.27, 4), c.fur, [0.24, 0.37, 0], [0, 45, -18]); pair(new THREE.ConeGeometry(0.08, 0.17, 4), pink, [0.235, 0.36, 0.065], [8, 45, -18]); H.push([ball(0.13, 14), c.pale, [0, -0.12, 0.3], [0, 0, 0], [1.25, 0.75, 0.7]], [ball(0.03, 8), pink, [0, -0.07, 0.395]], [box(0.05, 0.13, 0.03, 0.01), '#6d7186', [0, 0.27, 0.27], [-42, 0, 0]]); pair(box(0.04, 0.1, 0.03, 0.01), '#6d7186', [0.09, 0.26, 0.265], [-42, 0, -12]); mouthY = -0.145; mouthZ = 0.392; }
  if (c.kind === 'frog') { pair(ball(0.145, 16), c.fur, [0.2, 0.3, 0.13]); pair(ball(0.105, 16), '#fffdf2', [0.2, 0.32, 0.2]); H.push([ball(0.36, 20), c.pale, [0, -0.13, 0.06], [0, 0, 0], [1.05, 0.6, 0.9]]); eyeY = 0.325; eyeX = 0.2; eyeZ = 0.29; mouthY = -0.05; mouthZ = 0.38; }
  if (c.kind === 'bunny') { pair(cap(0.085, 0.36), c.fur, [0.14, 0.58, -0.02], [-6, 0, -8]); pair(cap(0.045, 0.28), pink, [0.145, 0.57, 0.055], [-6, 0, -8]); H.push([ball(0.12, 14), c.pale, [0, -0.11, 0.31], [0, 0, 0], [1.2, 0.75, 0.6]], [ball(0.032, 8), '#d9634a', [0, -0.06, 0.385]], [box(0.07, 0.07, 0.03, 0.01), '#fff', [0, -0.2, 0.36]]); mouthY = -0.13; mouthZ = 0.385; }
  if (c.kind === 'pig') { pair(new THREE.ConeGeometry(0.12, 0.2, 4), '#e58d84', [0.25, 0.34, 0.08], [38, 30, -14]); H.push([cyl(0.125, 0.135, 0.12, 20), '#e58d84', [0, -0.05, 0.4], [90, 0, 0], [1.15, 1, 0.85]]); pair(ball(0.025, 8), '#a3564f', [0.045, -0.05, 0.462], [0, 0, 0], [0.8, 1.3, 0.5]); mouthY = -0.2; mouthZ = 0.36; }
  if (c.kind === 'penguin') { pair(ball(0.2, 16), c.pale, [0.13, 0.0, 0.225], [0, 0, 0], [1, 1.25, 0.75]); H.push([ball(0.2, 16), c.pale, [0, -0.14, 0.22], [0, 0, 0], [1.2, 0.8, 0.7]], [new THREE.ConeGeometry(0.085, 0.2, 14), '#f0a02c', [0, -0.05, 0.45], [90, 0, 0], [1.2, 1, 0.7]], [cyl(0.2, 0.2, 0.05, 20), '#c94f3d', [0, 0.36, 0], [0, 0, 0]], [cyl(0.14, 0.15, 0.17, 20), '#c94f3d', [0, 0.45, 0]]); eyeZ = 0.37; mouthY = -0.17; mouthZ = 0.34; }
  if (c.kind === 'dog') { pair(cap(0.1, 0.2), '#b57f3f', [0.36, 0.08, 0.02], [0, 0, 14]); H.push([ball(0.17, 16), c.pale, [0, -0.11, 0.3], [0, 0, 0], [1.1, 0.85, 0.85]], [ball(0.055, 10), INK, [0, -0.03, 0.44], [0, 0, 0], [1.3, 0.9, 0.8]], [ball(0.12, 12), '#b57f3f', [0.16, 0.09, 0.27], [0, 0, 0], [1, 1.1, 0.7]]); mouthY = -0.15; mouthZ = 0.44; }
  if (c.kind === 'fox') { pair(new THREE.ConeGeometry(0.16, 0.36, 4), c.fur, [0.24, 0.4, 0], [0, 45, -14]); pair(new THREE.ConeGeometry(0.08, 0.2, 4), INK, [0.262, 0.48, 0.03], [4, 45, -14]); pair(ball(0.19, 14), c.pale, [0.17, -0.13, 0.2], [0, 0, 0], [1, 0.8, 0.8]); H.push([new THREE.ConeGeometry(0.13, 0.26, 14), c.pale, [0, -0.09, 0.42], [90, 0, 0], [1, 1, 0.75]], [ball(0.042, 10), INK, [0, -0.07, 0.55]]); mouthY = -0.17; mouthZ = 0.42; }
  if (c.kind === 'mouse') { pair(cyl(0.21, 0.21, 0.06, 22), c.fur, [0.32, 0.32, -0.04], [90, 0, 0]); pair(cyl(0.14, 0.14, 0.07, 22), '#efb7b7', [0.32, 0.32, -0.02], [90, 0, 0]); H.push([ball(0.12, 14), c.pale, [0, -0.11, 0.33], [0, 0, 0], [1, 0.8, 0.9]], [ball(0.04, 10), '#d9634a', [0, -0.07, 0.44]]); mouthY = -0.15; mouthZ = 0.42; }
  if (c.kind === 'elephant') { pair(cyl(0.29, 0.29, 0.05, 22), c.fur, [0.52, 0.04, -0.06], [90, 0, 14], [0.85, 1, 1]); pair(cyl(0.2, 0.2, 0.06, 22), '#e9b9b4', [0.52, 0.03, -0.045], [90, 0, 14], [0.85, 1, 1]); H.push([cap(0.09, 0.12), c.fur, [0, -0.12, 0.42], [28, 0, 0]], [cap(0.078, 0.12), c.fur, [0, -0.28, 0.48], [4, 0, 0]], [ball(0.08, 12), c.fur, [0, -0.38, 0.52]]); pair(new THREE.ConeGeometry(0.035, 0.15, 10), '#fffaf0', [0.13, -0.2, 0.36], [165, 0, 0]); eyeX = 0.19; mouthY = -0.27; mouthZ = 0.33; }
  if (c.kind === 'goat') {
    pair(cap(0.06, 0.15), c.fur, [0.42, 0.02, -0.02], [0, 0, 62]); pair(torus(0.15, 0.05, 2.5), '#a98b66', [0.17, 0.36, -0.1], [0, 90, 14]);
    H.push([ball(0.18, 16), c.pale, [0, -0.13, 0.28], [0, 0, 0], [1.05, 0.85, 0.85]], [ball(0.04, 8), '#c98577', [0, -0.07, 0.425], [0, 0, 0], [1.5, 0.8, 0.6]],
      [new THREE.ConeGeometry(0.12, 0.34, 12), '#ffffff', [0, -0.4, 0.24], [172, 0, 0], [1, 1, 0.7]], [ball(0.12, 12), '#fff', [0, 0.36, 0.14], [0, 0, 0], [1.4, 0.6, 1]]);
    pair(torus(0.105, 0.018), INK, [0.155, 0.045, 0.378]); H.push([box(0.09, 0.025, 0.02, 0.008), INK, [0, 0.055, 0.395]]);
    pair(box(0.14, 0.035, 0.04, 0.015), '#fff', [0.16, 0.2, 0.35], [0, 0, 10]); mouthY = -0.18; mouthZ = 0.425;
  }
  if (c.kind === 'tiger') { pair(ball(0.12, 14), c.fur, [0.29, 0.31, 0]); pair(ball(0.07, 12), c.pale, [0.3, 0.32, 0.07]); H.push([ball(0.17, 16), c.pale, [0, -0.11, 0.3], [0, 0, 0], [1.25, 0.8, 0.75]], [ball(0.045, 10), '#d9634a', [0, -0.04, 0.425], [0, 0, 0], [1.3, 0.8, 0.8]]); for (const [x, y, rz] of [[0, 0.29, 0], [0.11, 0.27, -16], [-0.11, 0.27, 16]]) H.push([box(0.05, 0.15, 0.03, 0.01), INK, [x, y, 0.25], [-42, 0, rz]]); for (const y of [0.02, -0.08]) pair(box(0.13, 0.04, 0.04, 0.01), INK, [0.36, y, 0.14], [0, 62, 0]); mouthY = -0.15; mouthZ = 0.42; }
  if (c.kind === 'panda') { pair(ball(0.14, 14), INK, [0.3, 0.3, 0]); pair(ball(0.125, 14), INK, [0.165, 0.02, 0.265], [0, 0, -24], [0.85, 1.15, 0.72]); H.push([ball(0.15, 16), '#fff', [0, -0.12, 0.31], [0, 0, 0], [1.1, 0.75, 0.75]], [ball(0.05, 10), INK, [0, -0.06, 0.42], [0, 0, 0], [1.3, 0.8, 0.8]]); eyeZ = 0.372; mouthY = -0.15; mouthZ = 0.42; }
  if (c.kind === 'raccoon') { pair(new THREE.ConeGeometry(0.13, 0.22, 5), c.fur, [0.26, 0.34, 0], [0, 40, -22]); pair(ball(0.15, 14), '#3d3a42', [0.18, 0.03, 0.245], [0, 0, 14], [1.25, 0.8, 0.72]); H.push([ball(0.16, 16), c.pale, [0, -0.12, 0.31], [0, 0, 0], [1.1, 0.75, 0.85]], [ball(0.05, 10), INK, [0, -0.06, 0.45], [0, 0, 0], [1.2, 0.85, 0.8]]); pair(ball(0.1, 12), c.pale, [0.17, 0.17, 0.29], [0, 0, 12], [1.2, 0.4, 0.5]); eyeZ = 0.36; mouthY = -0.16; mouthZ = 0.43; }
  if (c.kind === 'chick') { H.push([new THREE.ConeGeometry(0.085, 0.17, 12), '#f08a2c', [0, -0.06, 0.43], [90, 0, 0], [1.2, 1, 0.75]]); for (const [x, z] of [[0, 0], [0.08, -14], [-0.08, 14]]) H.push([cap(0.03, 0.12), c.fur, [x, 0.42, 0], [0, 0, z * 1.6]]); mouthY = -0.17; mouthZ = 0.35; }
  // hats, patches and other things that say who you are
  const A = c.acc;
  if (A === 'nightcap') H.push([new THREE.ConeGeometry(0.33, 0.55, 18), '#6f7fc0', [0.08, 0.5, -0.04], [0, 0, -24]], [torus(0.31, 0.06), '#fffaf0', [0.0, 0.28, -0.02], [84, 0, 0]], [ball(0.085, 12), '#fffaf0', [0.22, 0.76, -0.04]]);
  if (A === 'cap') H.push([ball(0.37, 18), '#d9634a', [0, 0.2, -0.05], [0, 0, 0], [1.05, 0.62, 1]], [box(0.42, 0.04, 0.26, 0.02), '#b94a35', [0, 0.17, -0.42], [-14, 0, 0]]);
  if (A === 'glasses') { pair(torus(0.12, 0.02), '#d9634a', [0.155, 0.03, 0.375]); H.push([box(0.08, 0.025, 0.02, 0.008), '#d9634a', [0, 0.04, 0.39]]); }
  if (A === 'headset') { H.push([torus(0.42, 0.03, Math.PI), INK, [0, 0.02, 0]], [cap(0.015, 0.2), INK, [0.3, -0.2, 0.27], [70, 0, 50]], [ball(0.035, 8), '#d9634a', [0.17, -0.24, 0.38]]); pair(cyl(0.09, 0.09, 0.07, 16), INK, [0.42, 0.0, 0.03], [0, 0, 90]); }
  if (A === 'patch') H.push([ball(0.1, 14), '#2f2730', [-0.155, 0.045, 0.335], [0, 0, 0], [1, 1.05, 0.55]], [torus(0.405, 0.016), '#2f2730', [0, 0.08, 0], [80, 16, 0]]);
  if (A === 'cold') H.push([ball(0.05, 10), '#ff5a48', [0, -0.03, 0.55]], [cyl(0.014, 0.014, 0.2, 8), '#ffffff', [0.13, -0.14, 0.42], [70, 0, -40]], [ball(0.022, 8), '#e5402f', [0.19, -0.12, 0.5]]);
  if (A === 'hearing') H.push([torus(0.06, 0.02, 4), '#fff3d6', [0.43, 0.1, 0.08], [0, 60, 0]], [ball(0.035, 10), '#5aa6cf', [0.4, 0.04, 0.13]]);
  if (A === 'boss') { pair(box(0.2, 0.12, 0.03, 0.03), '#1f1b26', [0.145, 0.045, 0.385]); H.push([box(0.12, 0.025, 0.02, 0.008), '#1f1b26', [0, 0.07, 0.39]]); }
  if (A === 'propeller') H.push([ball(0.3, 16), '#d9634a', [0, 0.24, 0], [0, 0, 0], [1, 0.5, 1]], [cyl(0.02, 0.02, 0.14, 8), INK, [0, 0.43, 0]], [box(0.46, 0.02, 0.09, 0.01), '#5aa6cf', [0, 0.5, 0], [0, 25, 0]]);
  if (A === 'bandana') H.push([ball(0.39, 18), '#d9634a', [0, 0.17, -0.03], [0, 0, 0], [1.05, 0.62, 1]], [ball(0.07, 10), '#d9634a', [0.1, 0.16, -0.43]], [cap(0.04, 0.12), '#d9634a', [0.16, 0.05, -0.45], [0, 0, 30]]);
  const head = new THREE.Group(); head.position.y = 1.0; head.add(bake(H));
  const eyes = new THREE.Group(); eyes.position.set(0, eyeY, eyeZ);
  const ink = [], hi = [];
  for (const s of [1, -1]) { ink.push([ball(0.055, 12), '#33241f', [eyeX * s, 0, 0], [0, 0, 0], [0.8, 1.25, 0.5]]); hi.push([ball(0.018, 8), '#fff', [eyeX * s + 0.014, 0.028, 0.025]]); }
  eyes.add(bake([...ink, ...hi])); head.add(eyes);
  const mouth = bake([[ball(0.05, 10), '#8c3a34', [0, 0, 0], [0, 0, 0], [1.1, 1, 0.4]]]); mouth.position.set(0, mouthY - 0.03, mouthZ); mouth.scale.set(1, 0.2, 1); head.add(mouth);
  root.add(head);

  const limb = (geo, col, foot, footCol) => { const p = new THREE.Group(); p.add(bake([[geo, col, [0, -0.11, 0]], foot && [foot, footCol, [0, -0.2, 0.03], [0, 0, 0], [1, 0.7, 1.3]]].filter(Boolean))); return p; };
  const shoe = c.kind === 'penguin' ? '#f0a02c' : '#5a4238';
  const legs = [1, -1].map(s => { const l = limb(cap(0.07, 0.1), c.pants, ball(0.09, 12), shoe); l.position.set(0.12 * s, 0.25, 0); root.add(l); return l; });
  const arms = [1, -1].map(s => { const a = limb(cap(0.062, 0.16), c.kind === 'penguin' ? c.fur : c.shirt, ball(0.075, 12), c.fur); a.position.set(0.23 * s, 0.6, 0); a.rotation.z = 0.35 * s; root.add(a); return a; });
  if (A === 'cast') arms[0].add(bake([[cap(0.09, 0.16), '#ffffff', [0, -0.12, 0]], [box(0.03, 0.06, 0.02, 0.005), '#d9634a', [0.02, -0.08, 0.09]]])), root.add(bake([[torus(0.24, 0.022, 4), '#5aa6cf', [0.02, 0.58, 0.05], [10, 20, 60]]]));
  if (A === 'cold') root.add(bake([[torus(0.2, 0.075), '#d9634a', [0, 0.69, 0], [90, 0, 0]], [box(0.13, 0.3, 0.06, 0.03), '#d9634a', [0.12, 0.52, 0.25], [-10, 0, 8]]]));
  if (A === 'bib') root.add(bake([[box(0.3, 0.3, 0.03, 0.05), '#ffffff', [0, 0.52, 0.255], [-16, 0, 0]], [ball(0.04, 8), '#d9634a', [0.05, 0.5, 0.275]]]));
  if (A === 'boss') root.add(bake([[box(0.09, 0.32, 0.03, 0.02), '#c9402f', [0, 0.47, 0.275], [-14, 0, 0]], [box(0.16, 0.05, 0.03, 0.01), '#f3c64b', [0.15, 0.6, 0.2]]]));
  if (A === 'lanyard' || A === 'propeller') root.add(bake([[box(0.18, 0.13, 0.02, 0.015), '#ffffff', [0, 0.44, 0.3], [-10, 0, 0]], [box(0.12, 0.03, 0.022, 0.005), '#d9634a', [0, 0.46, 0.302], [-10, 0, 0]], [torus(0.19, 0.014), '#d9634a', [0, 0.6, 0.06], [62, 0, 0]]]));
  if (A === 'bandana') { const mop = bake([[cyl(0.025, 0.025, 1.25, 8), '#c98f55', [0, 0.1, 0]], [cyl(0.05, 0.2, 0.22, 14), '#f4efe0', [0, -0.58, 0]]]); mop.position.set(0.42, 0.68, 0.2); mop.rotation.z = -0.12; root.add(mop); }
  let wheels = null;
  if (A === 'wheelchair') { legs.forEach(l => { l.rotation.x = -1.3; l.position.z = 0.12; }); wheels = [1, -1].map(k => { const w = bake([[torus(0.27, 0.035), INK, [0, 0, 0], [0, 90, 0]], [cyl(0.05, 0.05, 0.05, 10), '#f0bf4c', [0, 0, 0], [0, 0, 90]], ...[0, 60, 120].map(a => [box(0.02, 0.5, 0.02, 0.005), '#b8c4cc', [0, 0, 0], [a, 0, 0]])]); w.position.set(0.34 * k, 0.28, -0.02); g.add(w); return w; }); g.add(bake([[box(0.56, 0.07, 0.5, 0.03), '#c9503f', [0, 0.17, 0]], [box(0.56, 0.5, 0.07, 0.03), '#c9503f', [0, 0.46, -0.28]], [box(0.3, 0.04, 0.16, 0.02), INK, [0, 0.08, 0.42]]])); }
  const hold = new THREE.Group(); hold.position.set(0, 0.5, 0.42); root.add(hold);

  let t = Math.random() * 9, blink = 2, walk = 0;
  g.userData = { root, head, hold, arms, legs, talking: 0, mood: 'ok',
    tick(dt, speed = 0) {
      const u = g.userData; t += dt; blink -= dt; if (blink < -0.12) blink = 1.5 + Math.random() * 3.5;
      eyes.scale.y = blink < 0 ? 0.1 : 1;
      walk += dt * speed * 3.4; const k = Math.min(1, speed / 3), sw = Math.sin(walk) * k;
      if (wheels) wheels.forEach(w => { w.rotation.x += dt * speed * 3.6; }); else { legs[0].rotation.x = sw * 1.0; legs[1].rotation.x = -sw * 1.0; }
      const carry = hold.children.length > 0;
      arms.forEach((a, i) => { a.rotation.x = carry ? -1.15 : (i ? sw : -sw) * 1.0; });
      root.position.y = wheels ? 0.03 : Math.abs(Math.cos(walk)) * 0.07 * k; root.rotation.x = wheels ? 0 : 0.13 * k;
      head.rotation.z = Math.sin(t * 1.7) * 0.035 + sw * 0.04; body.scale.y = 1 + Math.sin(t * 2.4) * 0.012;
      if (u.talking > 0) { u.talking -= dt; mouth.scale.y = 0.35 + Math.abs(Math.sin(t * 17)) * 0.9; head.rotation.x = Math.sin(t * 9) * 0.05; } else { mouth.scale.y = 0.2; head.rotation.x = 0; }
      if (u.mood === 'panic') { arms.forEach((a, i) => { a.rotation.x = -2.6 + Math.sin(t * 16 + i * 2) * 0.35; }); root.position.y = Math.abs(Math.sin(t * 9)) * 0.09; head.rotation.y = Math.sin(t * 11) * 0.18; }
      else if (u.mood === 'happy') { root.position.y = Math.abs(Math.sin(t * 8)) * 0.16; arms.forEach(a => { a.rotation.x = -2.7; }); head.rotation.y = 0; }
      else if (u.mood === 'typing') { arms.forEach((a, i) => { a.rotation.x = -1.2 + Math.sin(t * 14 + i * 3) * 0.12; }); head.rotation.y = Math.sin(t * 0.6) * 0.1; }
      else if (u.mood === 'sleep') { head.rotation.x = 0.42 + Math.sin(t * 1.5) * 0.06; head.rotation.y = 0.2; eyes.scale.y = 0.1; }
      else if (u.mood === 'mop') { root.rotation.y = Math.sin(t * 3) * 0.35; arms.forEach(a => { a.rotation.x = -1.1; }); }
      else { head.rotation.y = 0; root.rotation.y = 0; }
    } };
  return g;
}

export function makeChip() {
  const g = new THREE.Group(), root = new THREE.Group(); g.add(root);
  root.add(bake([
    [box(0.5, 0.42, 0.42, 0.13), '#f7e7c4', [0, 0.42, 0]], [box(0.4, 0.27, 0.05, 0.05), '#37504f', [0, 0.45, 0.2]],
    [ball(0.035, 10), '#8ff0d8', [0.09, 0.47, 0.228], [0, 0, 0], [0.9, 1.4, 0.4]], [ball(0.035, 10), '#8ff0d8', [-0.09, 0.47, 0.228], [0, 0, 0], [0.9, 1.4, 0.4]],
    [cyl(0.015, 0.015, 0.2, 8), INK, [0, 0.72, 0]], [ball(0.055, 12), '#e5593f', [0, 0.84, 0]], [box(0.52, 0.06, 0.44, 0.03), '#4fb6a8', [0, 0.28, 0]],
  ]));
  const wheels = [1, -1].map(s => { const w = bake([[cyl(0.14, 0.14, 0.1, 18), INK, [0, 0, 0], [0, 0, 90]], [cyl(0.06, 0.06, 0.11, 10), '#f0bf4c', [0, 0, 0], [0, 0, 90]]]); w.position.set(0.24 * s, 0.14, 0); g.add(w); return w; });
  const hold = new THREE.Group(); hold.position.set(0, 0.62, 0.05); root.add(hold);
  let t = 0;
  g.userData = { hold, tick(dt, speed = 0) { t += dt; root.position.y = Math.abs(Math.sin(t * (speed ? 12 : 2))) * (speed ? 0.04 : 0.015); root.rotation.z = speed ? Math.sin(t * 12) * 0.04 : 0; wheels.forEach(w => { w.rotation.x += dt * speed * 6; }); } };
  return g;
}
