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
  wall: { label: 'Low wall', w: 1, d: 1, make: () => bake([
    [box(0.34, 0.9, 1.0, 0.02), '#e9d3a8', [0, 0.45, 0]], [box(0.44, 0.1, 1.0, 0.03), WOOD, [0, 0.94, 0]], [box(0.4, 0.16, 1.0, 0.02), WOOD2, [0, 0.08, 0]],
  ]) },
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
  const hold = new THREE.Group(); hold.position.set(0, 0.5, 0.42); root.add(hold);

  let t = Math.random() * 9, blink = 2, walk = 0;
  g.userData = { root, head, hold, talking: 0, mood: 'ok',
    tick(dt, speed = 0) {
      const u = g.userData; t += dt; blink -= dt; if (blink < -0.12) blink = 1.5 + Math.random() * 3.5;
      eyes.scale.y = blink < 0 ? 0.1 : 1;
      walk += dt * speed * 3.4; const k = Math.min(1, speed / 3), sw = Math.sin(walk) * k;
      legs[0].rotation.x = sw * 1.0; legs[1].rotation.x = -sw * 1.0;
      const carry = hold.children.length > 0;
      arms.forEach((a, i) => { a.rotation.x = carry ? -1.15 : (i ? sw : -sw) * 1.0; });
      root.position.y = Math.abs(Math.cos(walk)) * 0.07 * k; root.rotation.x = 0.13 * k;
      head.rotation.z = Math.sin(t * 1.7) * 0.035 + sw * 0.04; body.scale.y = 1 + Math.sin(t * 2.4) * 0.012;
      if (u.talking > 0) { u.talking -= dt; mouth.scale.y = 0.35 + Math.abs(Math.sin(t * 17)) * 0.9; head.rotation.x = Math.sin(t * 9) * 0.05; } else { mouth.scale.y = 0.2; head.rotation.x = 0; }
      if (u.mood === 'panic') { arms.forEach((a, i) => { a.rotation.x = -2.6 + Math.sin(t * 16 + i * 2) * 0.35; }); root.position.y = Math.abs(Math.sin(t * 9)) * 0.09; head.rotation.y = Math.sin(t * 11) * 0.18; }
      else if (u.mood === 'happy') { root.position.y = Math.abs(Math.sin(t * 8)) * 0.16; arms.forEach(a => { a.rotation.x = -2.7; }); head.rotation.y = 0; }
      else if (u.mood === 'typing') { arms.forEach((a, i) => { a.rotation.x = -1.2 + Math.sin(t * 14 + i * 3) * 0.12; }); head.rotation.y = Math.sin(t * 0.6) * 0.1; }
      else head.rotation.y = 0;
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
