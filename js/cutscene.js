// In-engine cutscenes: little 3D sets, slow cameras, one line of story at a time. Tap to continue, or skip.
import * as THREE from 'three';
import { bake, box, ball, cyl, cap, torus, makeAnimal, PIECES, NAMES } from './models.js';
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
function bedroom() {
  const s = stage('#141a33', '#5a6ea8', '#1d1a2e', '#8fa8ff', 0.55, 0.75); plane(s, '#3a3350');
  put(s, bake([
    [box(9, 4.5, 0.2), '#39426b', [0, 2.2, -1.7]], [box(1.5, 1.3, 0.1), '#c9d6ff', [1.6, 2.3, -1.56]], [ball(0.2), '#fffbe0', [1.85, 2.55, -1.5], [0, 0, 0], [1, 1, 0.3]], [box(0.07, 1.3, 0.12), '#5a4a63', [1.6, 2.3, -1.52]], [box(1.6, 0.08, 0.2), '#5a4a63', [1.6, 1.63, -1.5]],
    [box(3.2, 0.4, 1.7, 0.1), '#7a5a4e', [0, 0.3, 0]], [box(3.05, 0.28, 1.6, 0.12), '#e8e2f2', [0, 0.58, 0]], [box(0.18, 1.1, 1.75, 0.08), '#7a5a4e', [-1.6, 0.7, 0]], [box(0.65, 0.22, 1.05, 0.1), '#ffffff', [-1.15, 0.8, 0], [0, 0, 8]],
    [box(0.7, 0.6, 0.6, 0.06), '#7a5a4e', [-2.3, 0.3, 0.1]], [cyl(0.1, 0.08, 0.2), '#d9634a', [-2.35, 0.7, 0.1]], [box(0.3, 0.05, 0.4, 0.02), '#5a9e8f', [-2.15, 0.63, 0.15], [0, 20, 0]],
    ...[[2.3, 0.9], [2.7, 0.3], [2.4, -0.2]].map(([x, z], i) => [box(0.34, 0.1, 0.34, 0.03), ['#e0a458', '#d9634a', '#8fb35c'][i], [x, 0.05 + i * 0.01, z], [0, i * 25, 0]]),
  ]), 0, 0, 0);
  s.lump = put(s, bake([[ball(0.62), '#6f7fc0', [0.25, 0, 0], [0, 0, 0], [2.0, 0.62, 1.05]], [ball(0.36), '#6f7fc0', [-0.8, 0.02, 0], [0, 0, 0], [1.1, 0.75, 1]]]), 0, 0.72, 0);
  s.phone = put(s, phoneMesh(0.8), -0.95, 1.18, 0.28, -0.9); s.phone.rotation.x = -0.5; s.glow = lamp(s, '#bcd8ff', 7, -0.8, 1.4, 0.4, 5); return s;
}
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
    { set: bedroom, dur: 9, from: [3.4, 2.9, 5.6, 0, 1, 0], to: [0.6, 2, 3.6, -0.6, 0.95, 0], text: '2:47 in the morning. "One more video," you said, forty videos ago.', tick: (s, t) => { s.glow.intensity = 6 + Math.sin(t * 5) * 1.4 + (Math.sin(t * 1.7) > 0.9 ? 4 : 0); s.lump.scale.y = 1 + Math.sin(t * 1.6) * 0.04; } },
    { keep: true, dur: 6, from: [0.6, 2, 3.6, -0.6, 0.95, 0], to: [0.8, 2.3, 4.4, -0.4, 1.8, 0], text: 'Then you felt very light. A bit too light.', enter: s => { s.w = wisp(s); s.w.position.set(-0.5, 0.8, 0.1); sfx.whoosh(); }, tick: (s, t) => { s.w.position.set(-0.5 + Math.sin(t * 1.3) * 0.25, 0.8 + ease(clamp(t / 5)) * 1.9, 0.2); s.lump.scale.set(1, 1 - 0.6 * ease(clamp(t / 3)), 1); s.glow.intensity = Math.max(0.4, 6 - t * 1.6); } },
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
