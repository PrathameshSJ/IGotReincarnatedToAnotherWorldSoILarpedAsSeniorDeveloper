// In-engine cutscenes: little 3D sets, slow cameras, one line of story at a time. Tap to continue, or skip.
import * as THREE from 'three';
import { MAT, bake, box, ball, cyl, cap, torus, makeAnimal, PIECES, NAMES } from './models.js';
import { word } from './ink.js';
import { $, el } from './ui.js';
import { sfx, startMusic, stopMusic } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), ease = t => t * t * (3 - 2 * t), clamp = t => Math.max(0, Math.min(1, t));
export const cine = { on: false, scene: null, cam: new THREE.PerspectiveCamera(32, 1, 0.1, 120), tick: null };
const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: o === 1, blending: o < 1 ? THREE.AdditiveBlending : THREE.NormalBlending });

function stage(bg, sky, ground, sunCol, sunPow, hemi = 1) {
  const s = new THREE.Scene(); s.background = new THREE.Color(bg); s.add(new THREE.HemisphereLight(sky, ground, hemi));
  const d = new THREE.DirectionalLight(sunCol, sunPow); d.position.set(-4, 8, 5); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); d.shadow.bias = -0.0008; d.shadow.normalBias = 0.03; s.add(d); s.sun = d; return s;
}
const plane = (s, c, w = 30, d = 30) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; s.add(m); return m; };
const put = (s, m, x, y, z, ry = 0, k = 1) => { m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(k); s.add(m); return m; };
const lamp = (s, c, i, x, y, z, r = 9) => { const l = new THREE.PointLight(c, i, r, 1.6); l.position.set(x, y, z); s.add(l); return l; };
function wisp(s) { const g = new THREE.Group(); g.add(new THREE.Mesh(ball(0.14), glow('#ffffff')), new THREE.Mesh(ball(0.26), glow('#9fe8ff', 0.45)), new THREE.Mesh(ball(0.46), glow('#6cc6ff', 0.18))); const l = new THREE.PointLight('#9fe0ff', 6, 6, 1.6); g.add(l); s.add(g); return g; }
function phoneMesh(k = 1) { const g = new THREE.Group(); g.add(bake([[box(0.34, 0.62, 0.05, 0.05), '#33241f', [0, 0, 0]]])); const f = new THREE.Mesh(box(0.28, 0.5, 0.02, 0.02), glow('#ffe58a')); f.position.z = 0.025; g.add(f); g.scale.setScalar(k); return g; }

/* ---------- sets ---------- */
// you, before all this: a person in bed with a phone
const SKIN = '#eab88f', HAIR = '#2b2230';
const hair = [[ball(0.4, 22), HAIR, [0, 0.07, -0.06]], ...[[-0.3, 0.2, 0.18, 40], [-0.14, 0.27, 0.29, 14], [0.04, 0.28, 0.31, -8], [0.21, 0.24, 0.26, -30], [0.35, 0.12, 0.1, -60]].map(([x, y, z, r]) => [new THREE.ConeGeometry(0.11, 0.24, 7), HAIR, [x, y, z], [180, 0, r]]), ...[-50, -20, 15, 50].map(r => [new THREE.ConeGeometry(0.1, 0.26, 7), HAIR, [-Math.sin(r / 57.3) * 0.42, 0.07 + Math.cos(r / 57.3) * 0.42, -0.05], [0, 0, r]])];
function face(mood) { const P = [[ball(0.37, 24), SKIN, [0, 0, 0.03]], [ball(0.07, 12), SKIN, [0.37, -0.03, 0.02]], [ball(0.07, 12), SKIN, [-0.37, -0.03, 0.02]], [ball(0.035, 10), '#d99a70', [0, -0.05, 0.4]], ...hair];
  for (const k of [1, -1]) { P.push([ball(0.06, 10), '#f09a86', [0.21 * k, -0.11, 0.3], [0, 0, 0], [1, 0.6, 0.4]]); if (mood === 'asleep') P.push([torus(0.065, 0.016, Math.PI), INK2, [0.14 * k, 0.03, 0.375], [180, 0, 0]]); else P.push([ball(0.075, 14), '#ffffff', [0.14 * k, 0.02, 0.335], [0, 0, 0], [1, 1.1, 0.6]], [ball(0.04, 12), INK2, [0.14 * k, 0.02, 0.378], [0, 0, 0], [1, 1.2, 0.5]]); }
  P.push(mood === 'awake' ? [box(0.1, 0.02, 0.02, 0.006), '#9c4a42', [0, -0.18, 0.365]] : [ball(0.07, 12), '#8c3038', [0.02, -0.18, 0.34], [0, 0, 0], [1, 0.85, 0.4]]); return bake(P); }
const INK2 = '#2a1c22', LYING = new THREE.Matrix4().makeBasis(V(0, 0.7, -0.714), V(-1, 0, 0), V(0, 0.714, 0.7));
function letter(t, size) { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); g.translate(80, 84); g.rotate(-0.12); g.font = '900 120px Zen, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#1d1520'; g.strokeText(t, 0, 0); g.fillStyle = '#fff'; g.fillText(t, 0, 0); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: x, transparent: true, depthTest: false })); s.scale.setScalar(size); s.renderOrder = 5; return s; }
function bedroom() {
  const s = stage('#141a33', '#8696d8', '#3a3350', '#a8bcff', 1.1, 1.35); plane(s, '#4a4166');
  const sign = document.createElement('canvas'); sign.width = 256; sign.height = 112; const g = sign.getContext('2d'); g.fillStyle = '#1a1218'; g.fillRect(0, 0, 256, 112); g.fillStyle = '#ff6a4a'; g.font = '900 92px Zen, sans-serif'; g.textAlign = 'center'; g.fillText('2:47', 128, 88); const st = new THREE.CanvasTexture(sign); st.colorSpace = THREE.SRGBColorSpace;
  put(s, bake([
    [box(9, 4.5, 0.2), '#4a5688', [0, 2.2, -1.7]], [box(1.6, 1.4, 0.1), '#1c2550', [1.5, 2.4, -1.57]], [ball(0.24), '#fffbe0', [1.85, 2.7, -1.5], [0, 0, 0], [1, 1, 0.3]], [box(0.07, 1.4, 0.12), '#c98f55', [1.5, 2.4, -1.52]], ...[1.68, 3.12].map(y => [box(1.8, 0.1, 0.2, 0.02), '#c98f55', [1.5, y, -1.5]]), ...[0.62, 2.38].map(x => [box(0.1, 1.5, 0.2, 0.02), '#c98f55', [x, 2.4, -1.5]]),
    [box(0.8, 1.05, 0.03, 0.01), '#f0a52c', [-1.5, 2.4, -1.57], [0, 0, -3]], [ball(0.24), '#fffaf0', [-1.5, 2.42, -1.55], [0, 0, 0], [1, 1, 0.12]], [box(0.5, 0.1, 0.02, 0.005), '#c9402f', [-1.5, 2.02, -1.54], [0, 0, -3]],
    [box(3.5, 0.4, 1.9, 0.1), '#9a6a48', [0.1, 0.28, 0]], [box(3.35, 0.3, 1.8, 0.12), '#f4efe6', [0.1, 0.58, 0]], [box(0.2, 1.45, 2.0, 0.09), '#9a6a48', [-1.68, 0.72, 0]], [box(0.8, 0.28, 1.35, 0.13), '#ffffff', [-1.12, 0.84, 0], [0, 0, 7]],
    [box(0.75, 0.62, 0.75, 0.06), '#9a6a48', [-2.25, 0.31, 0.35]], [box(0.62, 0.28, 0.2, 0.04), '#1a1218', [-2.25, 0.77, 0.3], [0, 18, 0]],
    [cyl(0.16, 0.12, 0.24), '#d9634a', [1.2, 0.13, 1.35]], [cyl(0.15, 0.15, 0.02), '#f6d98a', [1.2, 0.25, 1.35]], [cyl(0.16, 0.12, 0.24), '#f0f0e8', [1.65, 0.13, 1.5]], [box(0.4, 0.06, 0.5, 0.02), '#5a9e8f', [0.5, 0.04, 1.5], [0, 24, 0]], ...[-0.09, 0.13].map((z, i) => [ball(0.17), ['#e58a5c', '#e58a5c'][i], [2.35, 0.08, 1 + z * 2], [0, 0, 0], [1.5, 0.5, 0.8]]),
  ]), 0, 0, 0);
  const clock = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.22), new THREE.MeshBasicMaterial({ map: st })); clock.position.set(-2.216, 0.77, 0.4); clock.rotation.y = 18 / 57.3; s.add(clock);
  put(s, bake([[cap(0.27, 0.5), '#f2f2ee', [-0.42, 0.86, 0], [0, 0, 90], [1, 1, 1.25]], [box(0.02, 0.3, 0.3, 0.01), '#d9634a', [-0.4, 1.12, 0.05], [0, 0, 90]]]), 0, 0, 0); // T-shirt
  s.lump = put(s, bake([[cap(0.36, 1.0), '#6f7fc0', [0.55, 0.08, 0], [0, 0, 90], [1, 1, 1.5]], [box(1.95, 0.3, 1.86, 0.14), '#6f7fc0', [0.72, 0, 0]], [cap(0.17, 0.75), '#7c8ccd', [1.0, 0.33, 0.24], [0, 0, 92]], [cap(0.17, 0.7), '#7c8ccd', [1.0, 0.33, -0.24], [0, 0, 88]], [box(0.34, 0.32, 1.88, 0.14), '#dfe5fb', [-0.18, 0.12, 0]]]), 0, 0.76, 0);
  put(s, bake([-0.24, 0.24].flatMap(z => [[cap(0.1, 0.16), SKIN, [1.75, 0.95, z], [0, 0, 80]], [ball(0.13), SKIN, [1.9, 1.02, z], [0, 0, 0], [0.7, 1.35, 0.85]], ...[0, 1, 2].map(i => [ball(0.045, 8), SKIN, [1.9, 1.19, z - 0.07 + i * 0.07]])])), 0, 0, 0);
  s.sleeper = new THREE.Group(); s.sleeper.position.set(-1.05, 1.14, 0.05); s.sleeper.quaternion.setFromRotationMatrix(LYING); s.awake = face('awake'); s.asleep = face('asleep'); s.sleeper.add(s.awake, s.asleep); s.add(s.sleeper);
  const limb = (len, z) => { const a = new THREE.Group(); a.add(bake([[cap(0.085, len), SKIN, [0, len / 2, 0]], [cap(0.12, 0.12), '#f2f2ee', [0, 0.06, 0]], [ball(0.11, 12), SKIN, [0, len + 0.05, 0]]])); a.position.set(-0.6, 1.0, z); s.add(a); return a; };
  s.arm = limb(0.66, 0.5); s.arm.position.x = -0.38; s.arm.rotation.set(0.1, 0, 0.3); s.arm2 = limb(0.5, 0.5); s.arm2.rotation.set(1.35, 0, -0.7);
  s.phone = put(s, phoneMesh(0.85), -0.68, 1.86, 0.5); s.phone.rotation.set(1.15, 0, 0.5); s.glow = lamp(s, '#cfe4ff', 5, -0.95, 1.65, 0.75, 4);
  s.zs = [0, 1, 2].map(i => { const z = letter('Z', 0.3 + i * 0.1); z.visible = false; s.add(z); return z; });
  s.snot = new THREE.Mesh(ball(0.13, 18), new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.6 })); s.snot.visible = false; s.add(s.snot); return s;
}
// the same person, see-through
function soul(s) {
  const g = new THREE.Group(), m = MAT.clone(); Object.assign(m, { transparent: true, opacity: 0.8 }); m.emissive = new THREE.Color('#5fb4ff'); m.emissiveIntensity = 0.55;
  const f = face('shock'); f.position.y = 0.72; const b = bake([[cap(0.2, 0.26), '#ffffff', [0, 0.22, 0]], [new THREE.ConeGeometry(0.24, 0.7, 14), '#dff3ff', [0.04, -0.22, 0], [180, 0, 8]], [cap(0.06, 0.24), SKIN, [0.32, 0.36, 0.08], [0, 0, -120]], [cap(0.06, 0.24), SKIN, [-0.32, 0.36, 0.08], [0, 0, 120]]]); for (const x of [f, b]) { x.material = m; x.castShadow = false; x.renderOrder = 2; const d = new THREE.Mesh(x.geometry, new THREE.MeshBasicMaterial({ colorWrite: false })); d.position.copy(x.position); d.renderOrder = 1; d.material.transparent = true; g.add(d, x); }
  const halo = new THREE.Mesh(torus(0.24, 0.03), glow('#ffe58a')); halo.position.y = 1.32; halo.rotation.x = 1.35; g.add(halo); const l = new THREE.PointLight('#9fe0ff', 5, 5, 1.6); l.position.y = 0.5; g.add(l); s.add(g); return g;
}
const snore = (s, t) => { s.zs.forEach((z, i) => { const k = ((t * 0.34 + i / 3) % 1); z.visible = true; z.position.set(-1.0 + k * 0.9 + Math.sin(k * 7) * 0.08, 1.75 + k * 1.05, 0.5); z.material.opacity = Math.min(1, k * 5, (1 - k) * 4); }); };
function voidSet() {
  const s = stage('#0d1030', '#6f7fd0', '#2b1f55', '#ffffff', 0.4, 0.8); s.rings = [];
  for (let i = 0; i < 16; i++) { const r = new THREE.Mesh(torus(2.4 + (i % 3) * 0.5, 0.03), glow(['#6cc6ff', '#c79bff', '#ffd28a'][i % 3], 0.5)); r.position.y = -i * 3.4; r.rotation.x = Math.PI / 2 + (i % 2 ? 0.2 : -0.2); s.add(r); s.rings.push(r); }
  const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = i * 2.4, r = 2.5 + (i * 37 % 100) / 9; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = 6 - (i / n) * 66; p[i * 3 + 2] = Math.sin(a) * r; }
  s.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)), new THREE.PointsMaterial({ color: '#fff3c9', size: 0.09 })));
  const junk = [PIECES.printer.make(), PIECES.plant.make(), PIECES.ducks.make()]; junk.forEach((j, i) => { put(s, j, [-1.7, 1.6, -1.1][i], -7 - i * 8, [-0.6, -0.4, 0.2][i]); }); s.junk = junk; s.w = wisp(s); return s;
}
function officeSet(night) {
  const s = night ? stage('#1b2140', '#6070b0', '#2b2436', '#9db2ff', 0.7, 0.75) : stage('#f3dfb0', '#fff6e0', '#d8b48e', '#ffe9c4', 2.1, 1.7);
  plane(s, night ? '#6d5a5c' : '#dcae72'); put(s, bake([[box(24, 5, 0.2), night ? '#4b5279' : '#f5e2b8', [0, 2.5, -3]], [box(24, 0.6, 0.12), night ? '#5a4a58' : '#c98f55', [0, 0.3, -2.86]], ...[-4, 0, 4].flatMap(x => [[box(1.8, 1.3, 0.1), night ? '#2c376a' : '#bfe6ee', [x, 2.4, -2.88]], [box(0.08, 1.3, 0.14), night ? '#5a4a58' : '#fff6e0', [x, 2.4, -2.86]]])]), 0, 0, 0);
  put(s, PIECES.desk.make(), 0, 0, 0); put(s, PIECES.plant.make(), -2.6, 0, -1.8); put(s, PIECES.books.make(), 3.2, 0, -2.4); return s;
}
function posterSet() {
  const s = stage('#5b4a52', '#fff6e4', '#a8886e', '#ffeccb', 1.7, 1.9), c = document.createElement('canvas'); c.width = 768; c.height = 960; const g = c.getContext('2d');
  g.fillStyle = '#fbf0d5'; g.fillRect(0, 0, 768, 960); g.fillStyle = '#c9402f'; g.fillRect(0, 0, 768, 210); g.fillStyle = '#fff6dc'; g.textAlign = 'center'; g.font = '900 74px Zen, sans-serif'; g.fillText('IS YOUR FRIEND', 384, 92); g.fillText('STILL YOUR FRIEND?', 384, 172, 700);
  g.fillStyle = '#5b4538'; g.textAlign = 'left'; g.font = '700 43px Zen, sans-serif'; ['Forgets how to do their job', 'Asks what year it is', 'Says "nice hooves"', 'Smells of elsewhere'].forEach((t, i) => { g.strokeStyle = '#5b4538'; g.lineWidth = 6; g.strokeRect(70, 460 + i * 78, 40, 40); if (i < 2) { g.strokeStyle = '#c9402f'; g.beginPath(); g.moveTo(74, 480 + i * 78); g.lineTo(90, 500 + i * 78); g.lineTo(124, 452 + i * 78); g.stroke(); } g.fillText(t, 140, 496 + i * 78); });
  g.fillStyle = '#5b4538'; g.beginPath(); g.ellipse(384, 330, 92, 80, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(300, 290); g.lineTo(290, 225); g.lineTo(350, 262); g.moveTo(468, 290); g.lineTo(478, 225); g.lineTo(418, 262); g.fill(); g.fillStyle = '#ffd23e'; for (const x of [350, 418]) { g.beginPath(); g.ellipse(x, 325, 17, 23, 0, 0, 7); g.fill(); }
  g.fillStyle = '#c9402f'; g.textAlign = 'center'; g.font = '900 62px Zen, sans-serif'; g.fillText('RING THE BIG BELL', 384, 868);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3), new THREE.MeshLambertMaterial({ map: t })); m.position.set(0, 2, 0.08); m.rotation.z = -0.03; s.add(m);
  put(s, bake([[box(12, 6, 0.1), '#b98552', [0, 2, -0.05]], ...[-1.1, 1.1].map(x => [ball(0.07), '#5a9e8f', [x, 3.38, 0.14]]), [box(1, 0.8, 0.02, 0.01), '#cfe7d6', [2.2, 2.7, 0.05], [0, 0, 5]], [box(0.9, 1.1, 0.02, 0.01), '#f6d98a', [-2.3, 1.7, 0.05], [0, 0, -6]]]), 0, 0, 0); return s;
}
function potSet(cooked) {
  const s = stage('#2a1c2b', '#ffb37a', '#3a2230', '#ff9a5a', 0.8, 0.75); plane(s, '#5b4049'); s.fire = lamp(s, '#ff8a3c', 26, 0, 0.6, 1.3, 12);
  put(s, bake([[new THREE.SphereGeometry(1.2, 28, 18, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58), '#3c3a45', [0, 1.35, 0]], [torus(1.16, 0.09), '#565362', [0, 1.62, 0], [90, 0, 0]], [cyl(1.1, 1.1, 0.05, 30), '#d98a3a', [0, 1.5, 0]], ...[0, 72, 144, 216, 288].map(a => [cyl(0.1, 0.12, 1.1, 10), '#7a4f36', [Math.sin(a / 57.3) * 0.7, 0.14, Math.cos(a / 57.3) * 0.7], [90, a, 0]]),
    ...[[0.5, 0.4, '#f7f0e0'], [-0.55, 0.45, '#e58d3a'], [0.15, -0.6, '#8fb35c']].map(([x, z, c]) => [ball(0.15), c, [x, 1.56, z]]), ...(cooked ? [] : [[cyl(0.24, 0.24, 0.05, 20), '#33241f', [-0.05, 1.6, 0.15], [8, 0, 6]], [cyl(0.16, 0.17, 0.2, 20), '#33241f', [-0.05, 1.71, 0.15], [8, 0, 6]]])]), 0, 0, 0);
  s.flames = [0, 1, 2, 3, 4, 5].map(i => { const f = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 8), glow(i % 2 ? '#ffd23e' : '#ff7a2c', 0.8)); f.position.set(Math.sin(i) * 0.8, 0.35, 0.65 + Math.cos(i * 2) * 0.3); s.add(f); return f; });
  s.steam = [...Array(9)].map((_, i) => { const b = new THREE.Mesh(ball(0.22, 10), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.22, depthWrite: false })); b.userData.o = i / 9; s.add(b); return b; });
  s.crowd = ['Gaju', 'Miso', 'Biscuit', 'Dot', 'Jalebi', 'Chutney'].map((n, i) => { const a = -1.25 + i * 0.5, g = makeAnimal(n); put(s, g, Math.sin(a) * 3.1, 0, -Math.cos(a) * 2.5 + 0.2, -a); return g; });
  const chef = makeAnimal('Pogo'); put(s, chef, 1.95, 0, 0.7, -1.2); const hat = bake([[cyl(0.24, 0.22, 0.22, 20), '#fff', [0, 0.5, -0.02]], [ball(0.28), '#fff', [0, 0.68, -0.02], [0, 0, 0], [1.1, 0.7, 1.1]]]); chef.userData.head.add(hat); s.crowd.push(chef);
  if (cooked) { const h = makeAnimal('hero'); put(s, h, 0, 0.95, 0.1); h.userData.mood = 'panic'; s.crowd.push(h); }
  s.anim = (t, dt) => { s.fire.intensity = 24 + Math.sin(t * 13) * 4 + Math.sin(t * 7.3) * 4; s.flames.forEach((f, i) => { f.scale.set(1, 0.8 + Math.sin(t * 11 + i * 2) * 0.35, 1); }); s.steam.forEach((b, i) => { const k = (t * 0.28 + b.userData.o) % 1; b.position.set(Math.sin(i * 9 + t * 0.6) * 0.6, 1.8 + k * 2.6, Math.cos(i * 5) * 0.4); b.scale.setScalar(0.7 + k * 1.8); b.material.opacity = 0.24 * (1 - k); }); s.crowd.forEach(c => c.userData.tick(dt)); }; return s;
}
function godSet() {
  const s = stage('#2b2352', '#ffe9c8', '#7a5fa8', '#ffe6b0', 1.1, 1.0); s.add(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 3.4, 12, 28, 1, true), Object.assign(glow('#ffcf6a', 0.1), { side: THREE.DoubleSide }))); lamp(s, '#ffd86a', 7, 0, 5, 3.5, 14); lamp(s, '#ff9ad0', 12, -3, 1, 2, 9);
  put(s, bake([...Array(16)].map((_, i) => [ball(0.7 + (i % 4) * 0.2, 14), i % 2 ? '#f3dfff' : '#d9c8f7', [Math.sin(i * 2.4) * (1.2 + i * 0.22), -0.55 - (i % 3) * 0.12, Math.cos(i * 2.4) * (0.8 + i * 0.14)], [0, 0, 0], [1.4, 0.6, 1]])), 0, 0, 0);
  // the flower god: a champak blossom with a sleepy face, too many sleeves and a halo of petals
  const god = new THREE.Group(), petals = [...Array(12)].map((_, i) => { const a = i / 12 * Math.PI * 2, r = i % 2 ? 0.78 : 0.62; return [ball(0.3, 12), i % 2 ? '#ffc23a' : '#ffe07a', [Math.sin(a) * r, 1.5 + Math.cos(a) * r, i % 2 ? -0.1 : 0], [0, 0, -a * 57.3], [0.55, 1.45, 0.3]]; });
  const spin = bake(petals); god.add(spin, bake([[ball(0.55), '#fff1c4', [0, 1.5, 0.12], [0, 0, 0], [1, 0.95, 0.75]], ...[1, -1].flatMap(k => [[torus(0.1, 0.02, 3.1), '#6b4a2a', [0.2 * k, 1.52, 0.52], [0, 0, 180]], [ball(0.08, 10), '#ff9d8a', [0.34 * k, 1.38, 0.44], [0, 0, 0], [1, 0.6, 0.4]], [cap(0.12, 0.42), '#ff8f6b', [0.5 * k, 0.75, 0.1], [0, 0, 58 * k]], [cap(0.11, 0.36), '#ffb05c', [0.48 * k, 0.45, 0.06], [0, 0, 98 * k]], [ball(0.1), '#fff1c4', [0.78 * k, 0.94, 0.14]], [ball(0.095), '#fff1c4', [0.76 * k, 0.42, 0.1]]]),
    [torus(0.09, 0.02, 3.1), '#a04a3a', [0, 1.36, 0.53], [0, 0, 180]], [ball(0.035, 8), '#d9634a', [0, 1.72, 0.53]], [new THREE.LatheGeometry([[0, 1.05], [0.26, 0.98], [0.42, 0.5], [0.72, 0.05], [0.5, -0.12], [0, -0.16]].map(p => new THREE.Vector2(...p)), 26), '#ff7f66', [0, 0, 0]], [torus(0.56, 0.05), '#ffd23e', [0, 0.28, 0], [90, 0, 0]]])); spin.position.z = 0;
  s.god = god; s.spin = spin; put(s, god, 0, 1.4, 0, 0, 1.15); s.goat = put(s, makeAnimal('hero'), 0.15, -0.28, 2.3, Math.PI); s.phone = put(s, phoneMesh(0.9), 0, 2.4, 1); s.phone.visible = false; return s;
}

/* ---------- player ---------- */
let done, shots, at, t, cur, texting;
function show(i) {
  at = i; if (i >= shots.length) return finish(); const s = shots[i]; t = 0; cine.scene = typeof s.set === 'function' ? s.set() : (s.set ?? cine.scene); cine.tick = s.tick; s.enter?.(cine.scene);
  cur = s; const f = $('fade'); f.style.transition = 'none'; f.style.opacity = s.keep ? 0 : 1; void f.offsetWidth; f.style.transition = 'opacity .7s'; f.style.opacity = 0;
  const p = $('cineText'); $('cineWho').textContent = s.who || ''; p.textContent = ''; const id = texting = {}; let k = 0; const type = () => { if (texting !== id) return; if (k < s.text.length) { p.textContent += s.text[k++]; if (s.who && k % 2) sfx.babble(s.text[k - 1], s.pitch || 1); setTimeout(type, 26); } }; setTimeout(type, s.keep ? 60 : 550);
}
export function advance() { if (!cine.on || t < 0.35) return; if ($('cineText').textContent.length < cur.text.length) { texting = null; $('cineText').textContent = cur.text; return; } show(at + 1); }
function finish() { cine.on = false; texting = null; $('cine').hidden = true; stopMusic(); const f = $('fade'); f.style.transition = 'none'; f.style.opacity = 1; void f.offsetWidth; f.style.transition = 'opacity .8s'; f.style.opacity = 0; const d = done; done = null; d?.(); }
export const skip = finish;
export function update(dt, aspect) {
  t += dt; const s = cur, k = ease(clamp(t / (s.dur || 7))), a = s.from, b = s.to || a, wide = aspect > 1 ? 1 : 1.75, look = V(...a.slice(3)).lerp(V(...b.slice(3)), k), pos = V(...a.slice(0, 3)).lerp(V(...b.slice(0, 3)), k).sub(look).multiplyScalar(wide).add(look);
  cine.cam.aspect = aspect; cine.cam.updateProjectionMatrix(); cine.cam.position.copy(pos); cine.cam.lookAt(look); cine.scene.anim?.(t, dt); s.tick?.(cine.scene, t, dt);
}
function play(list, cb) { shots = list; done = cb; cine.on = true; $('cine').hidden = false; startMusic(true); show(0); }

export function intro(cb) {
  play([
    { set: bedroom, dur: 8, from: [1.5, 3.5, 6.6, 0, 1.15, 0], to: [0.5, 2.9, 5.2, -0.25, 1.15, 0], text: '2:47 in the morning. You are in bed with your phone. "One more video," you say. It is video number forty.', enter: s => { s.asleep.visible = false; }, tick: (s, t) => { s.glow.intensity = 5 + Math.sin(t * 5) * 1.2; s.lump.scale.y = 1 + Math.sin(t * 1.6) * 0.03; s.phone.position.y = 1.86 + Math.sin(t * 2.2) * 0.012; } },
    { keep: true, dur: 8, from: [-0.5, 2.9, 3.6, -0.85, 1.35, 0.1], to: [-0.6, 2.7, 3.0, -0.9, 1.35, 0.1], text: 'You fall asleep. Your hand falls asleep too. The phone does not.', enter: s => { s.awake.visible = false; s.asleep.visible = true; },
      tick: (s, t) => { snore(s, t); s.lump.scale.y = 1 + Math.sin(t * 1.6) * 0.05; const b = (t * 0.5) % 1; s.snot.visible = t < 4.4; { const q = 0.3 + Math.sin(b * Math.PI) * 0.75; s.snot.scale.setScalar(q); s.snot.position.set(-0.98, 1.43 + q * 0.09, 0.33 + q * 0.09); }
        const k = clamp((t - 4.4) / 0.28), w = t < 4.4 ? Math.sin(t * 9) * 0.05 * clamp(t - 1.5) : 0; s.phone.position.set(-0.68 - 0.36 * k, 1.86 - 0.38 * k * k, 0.5 - 0.16 * k); s.phone.rotation.set(1.15 - 1.9 * k, 0, 0.5 + w + 0.95 * k); s.arm.rotation.set(0.1 + 1.3 * clamp((t - 4.5) / 0.8), 0, 0.3 + w); s.glow.intensity = t < 4.4 ? 5 : 2.5; if (k === 1 && !s.bonk) { s.bonk = letter('BONK!', 0.01); const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); word(g, 'BONK!', 256, 128, 130, -0.12, '#ffe14d', '#c9281f'); s.bonk.material.map = new THREE.CanvasTexture(c); s.bonk.material.map.colorSpace = THREE.SRGBColorSpace; s.bonk.position.set(-0.45, 1.98, 0.7); s.add(s.bonk); s.hitAt = t; sfx.whack(); } if (s.bonk) { const q = clamp((t - s.hitAt) / 0.15); const z = (cine.cam.aspect < 1 ? 0.95 : 1.5) * (1.7 - 0.7 * q); s.bonk.scale.set(z, z / 2, 1); if (cine.cam.aspect < 1) s.bonk.position.set(-0.72, 1.95, 0.7); s.sleeper.position.y = 1.14 - 0.06 * Math.exp(-(t - s.hitAt) * 6); } } },
    { keep: true, dur: 8, from: [0.3, 2.6, 5.0, -0.7, 1.4, 0], to: [0.7, 2.6, 6.2, -0.4, 1.75, 0], text: 'And that was that. Your spirit got up and left. You are looking at yourself. You look terrible.', enter: s => { if (s.bonk) s.bonk.visible = false; s.snot.visible = false; s.zs.forEach(z => { z.visible = false; }); s.phone.position.set(-1.04, 1.48, 0.34); s.phone.rotation.set(-0.75, 0, 1.45); s.arm.rotation.set(1.4, 0, 0.3); s.soul = soul(s); s.w = wisp(s); s.w.visible = false; sfx.holy(); },
      tick: (s, t) => { const k = ease(clamp(t / 3.4)), p = clamp((t - 6.2) / 0.5); s.soul.position.set(-0.8 + k * 0.75, 1.0 + k * 0.7 + Math.sin(t * 2) * 0.05, 0.25); s.soul.rotation.set(-1.2 * (1 - k), -0.35 * k, 1.2 * (1 - k) + Math.sin(t * 1.6) * 0.06); s.soul.scale.setScalar(Math.max(0.001, 1 - p)); if (p > 0) { if (!s.w.visible) sfx.whoosh(); s.w.visible = true; s.w.scale.setScalar(p); s.w.position.set(-0.05, 2.1 + Math.max(0, t - 6.7) * 1.6, 0.25); } s.glow.intensity = Math.max(0.6, 2.5 - t * 0.4); } },
    { set: voidSet, dur: 7, from: [0, 3, 7, 0, 0, 0], text: 'You fell for a long time. Nobody asked where you wanted to land.', enter: () => sfx.whoosh(), tick: (s, t) => { const y = -t * 4.2; s.w.position.set(Math.sin(t * 2) * 0.5, y % 44, Math.cos(t * 2) * 0.3); cine.cam.position.y += s.w.position.y; cine.cam.lookAt(0, s.w.position.y - 0.4, 0); s.rings.forEach((r, i) => { r.rotation.z += 0.004 * (i % 2 ? 1 : -1); }); s.junk.forEach((j, i) => { j.rotation.x = t * 0.7 + i; j.rotation.z = t * 0.5; }); } },
    { set: () => { const s = officeSet(true); s.goat = put(s, makeAnimal('hero'), 0, 0.05, -0.42); s.w = wisp(s); s.moon = lamp(s, '#cfe0ff', 5, 0, 3, 2); s.sun.intensity = 1.0; return s; }, dur: 7.5, from: [2.6, 2.7, 5.2, 0, 0.9, 0], to: [0.9, 1.8, 3.5, 0, 1, -0.2], text: 'You landed in Gopal. Senior developer. Night shift. Goat.',
      tick: (s, t, dt) => { const k = ease(clamp(t / 3)), g = s.goat.userData; s.w.visible = t < 3; s.w.position.set(2.4 * (1 - k), 3.6 - 2.5 * k, 1.2 * (1 - k) - 0.3 * k); g.tick(dt); if (t < 3) { g.root.rotation.x = 0.75; g.head.rotation.z = 0.35; } else { if (!s.hit) { s.hit = true; sfx.thunder(); } g.root.rotation.x = -0.12 * Math.exp(-(t - 3) * 2); g.mood = t < 6 ? 'panic' : 'ok'; } s.moon.intensity = 5 + 60 * Math.exp(-Math.abs(t - 3) * 5); } },
    { set: posterSet, dur: 8, from: [1.6, 2.6, 5.4, 0, 2.2, 0], to: [0.2, 2, 4.2, 0, 1.9, 0], text: 'It happens in this town. Spirits slip into workers, and everybody knows the signs.' },
    { set: () => potSet(false), dur: 8, from: [3.6, 2.9, 7.2, 0, 1.5, 0], to: [1.2, 2.5, 5.6, 0, 1.6, 0], text: 'When they found out about Kevin from accounts, they cooked him. With onions.' },
    { set: godSet, dur: 7, from: [2.2, 1, 7.6, 0, 2, 0], to: [0.7, 1.4, 6.6, 0, 2.3, 0], who: 'A flower god', pitch: 0.75, text: 'Oh dear. Wrong body. That one is on me. I cannot put you back today.', enter: () => sfx.holy(), tick: (s, t, dt) => { s.god.position.y = 1.4 + (1 - ease(clamp(t / 2.5))) * 4 + Math.sin(t * 1.4) * 0.1; s.spin.rotation.z = 0; s.goat.userData.tick(dt); s.goat.userData.head.rotation.x = -0.4; } },
    { keep: true, dur: 6, from: [0.7, 1.4, 6.6, 0, 2.3, 0], to: [1.1, 1.5, 5.2, 0, 1.5, 1.2], who: 'A flower god', pitch: 0.75, text: 'Take this. ChampakGPT. It knows code, and it knows Gopal. Mostly.', enter: s => { s.phone.visible = true; sfx.holy(); }, tick: (s, t, dt) => { const k = ease(clamp(t / 3.5)); s.god.position.y = 1.4 + Math.sin(t * 1.4) * 0.1; s.phone.position.set(0.05, 2.5 - 1.2 * k, 0.9 + 0.75 * k); s.phone.rotation.y = t * 2.2 * (1 - k) ; s.goat.userData.tick(dt); s.goat.userData.head.rotation.x = -0.35; } },
    { set: () => { const s = officeSet(false); s.goat = put(s, makeAnimal('hero'), 0, 0.05, -0.42); s.crowd = [['Biscuit', -1.7, 1.7, 2.5], ['Miso', 1.75, 1.6, -2.4], ['Dot', -2.5, 0.6, 2.0], ['Gaju', 2.7, 0.5, -1.9], ['Truffle', -0.75, 2.4, 2.9], ['Laddoo', 0.8, 2.45, -2.9]].map(([n, x, z, r]) => put(s, makeAnimal(n), x, 0, z, r)); return s; }, dur: 7, from: [2.4, 3.2, 7.4, 0, 0.9, 0.6], to: [0.4, 2.3, 6.2, 0, 1, 0], who: 'Biscuit', pitch: 0.6, text: 'Morning, Gopal! My computer is doing the thing again. You will fix it, yes?', enter: () => sfx.bell(), tick: (s, t, dt) => { s.goat.userData.tick(dt); s.crowd.forEach((c, i) => { c.userData.tick(dt); if (i === 0) c.userData.talking = t < 4 ? 0.2 : 0; }); } },
    { keep: true, dur: 6, from: [0.4, 2.3, 6.2, 0, 1, 0], to: [0, 1.5, 3.1, 0, 1.1, -0.4], text: 'So be Gopal. Fix what he fixes. Talk how he talks. Live one more day.', tick: (s, t, dt) => { s.goat.userData.tick(dt); s.goat.userData.head.rotation.y = Math.sin(t * 1.8) * 0.5; s.crowd.forEach(c => c.userData.tick(dt)); } },
  ], cb);
}
export function cooked(cb) {
  play([
    { set: posterSet, dur: 5, from: [0.2, 2, 4.2, 0, 1.9, 0], to: [0, 1.1, 2.9, 0, 1.05, 0], text: 'Somebody rang the big bell.', enter: () => { sfx.bell(); setTimeout(sfx.bell, 700); } },
    { set: () => potSet(true), dur: 9, from: [3.2, 2.8, 7, 0, 1.6, 0], to: [0.6, 2.7, 4.9, 0, 1.9, 0], who: 'Chutney', pitch: 1.7, text: 'He put milk in first. Gopal never puts milk in first. Two onions, to be exact.' },
  ], cb);
}
