// Missions that change the camera: darts and meetings in first person, the chai run over the shoulder.
import * as THREE from 'three';
import { bake, box, ball, cyl, cap, torus, makeAnimal, PIECES, CAST } from './models.js';
import { pathTo, centre } from './world.js';
import { $, el, btn, floatText } from './ui.js';
import { sfx } from './audio.js';
import { MEETING, shuffle2 } from './lore.js';
import { head, word, INK } from './ink.js';
import { has } from './skills.js';

export const M = { scene: null, cam: new THREE.PerspectiveCamera(42, 1, 0.05, 60), step: null };
const lerp = (a, b, k) => a + (b - a) * k, frame = (cls, ...kids) => { const v = $('view'); v.className = 'mission ' + cls; v.replaceChildren(...kids); v.hidden = false; return v; };
function room(wall, floor) {
  const s = new THREE.Scene(); s.background = new THREE.Color('#5b4a52'); s.add(new THREE.HemisphereLight('#fff6e0', '#d8b48e', 1.9)); const d = new THREE.DirectionalLight('#ffe9c4', 1.9); d.position.set(-3, 6, 4); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); d.shadow.normalBias = 0.03; s.add(d);
  s.add(bake([[new THREE.BoxGeometry(14, 6, 0.2), wall, [0, 3, -4.2]], [new THREE.BoxGeometry(0.2, 6, 14), wall, [-4.4, 3, 0]], [new THREE.BoxGeometry(0.2, 6, 14), wall, [4.4, 3, 0]], [new THREE.BoxGeometry(14, 0.1, 14), floor, [0, -0.05, 0]], [new THREE.BoxGeometry(14, 0.9, 0.12), '#c98f55', [0, 0.45, -4.05]], [new THREE.BoxGeometry(14, 0.1, 0.2), '#a9713f', [0, 0.94, -4.02]]])); return s;
}
const put = (s, m, x, y, z, r = 0) => { m.position.set(x, y, z); m.rotation.y = r; s.add(m); return m; };
function close(cb, ...a) { M.scene = M.step = null; const v = $('view'); v.onpointermove = v.onpointerdown = v.onpointerup = null; v.hidden = true; v.replaceChildren(); cb(...a); }

/* ---------- darts, first person ---------- */
export function darts(cb) {
  const s = room('#e9c98f', '#b98552'), Z = -3.4, C = document.createElement('canvas'); C.width = C.height = 512; const g = C.getContext('2d');
  [[250, '#2f2730'], [236, '#fff3d6'], [160, '#c9402f'], [82, '#fff3d6'], [30, '#4f9d7c']].forEach(([r, c]) => { g.fillStyle = c; g.beginPath(); g.arc(256, 256, r, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); });
  g.save(); g.translate(256, 262); g.scale(1.25, 1.25); g.globalAlpha = 0.9; head(g, 'Badshah', 'smug'); g.restore(); g.lineWidth = 7; g.strokeStyle = '#4f9d7c'; g.beginPath(); g.arc(256, 256, 30, 0, 7); g.stroke();
  const t = new THREE.CanvasTexture(C); t.colorSpace = THREE.SRGBColorSpace; const b = new THREE.Mesh(new THREE.CircleGeometry(0.72, 48), new THREE.MeshLambertMaterial({ map: t })); b.position.set(0, 1.62, Z); s.add(b, bake([[box(1.9, 1.9, 0.1, 0.05), '#7a4f36', [0, 1.62, Z - 0.09]]]));
  const crowd = [['Truffle', -1.75, 0.5], ['Laddoo', 1.75, -0.5], ['Kevin Jr', 2.7, -0.7], ['Bhola', -2.75, 0.6]].map(([n, x, r]) => put(s, makeAnimal(n), x, 0, Z + 0.9, r));
  const mk = () => bake([[cap(0.014, 0.16), '#b8c4cc', [0, 0, -0.1], [90, 0, 0]], [cyl(0.024, 0.024, 0.13, 10), '#d9634a', [0, 0, 0.04], [90, 0, 0]], [box(0.11, 0.006, 0.09, 0.002), '#5aa6cf', [0, 0, 0.14]], [box(0.006, 0.11, 0.09, 0.002), '#ffd23e', [0, 0, 0.14]]]);
  const hand = new THREE.Group(); hand.add(bake([[cap(0.075, 0.34), CAST.hero.shirt, [0.06, -0.16, 0.22], [58, 0, -14]], [ball(0.085, 14), CAST.hero.fur, [0, -0.03, 0.05]], [torus(0.08, 0.02), CAST.hero.trim, [0.03, -0.08, 0.12], [58, 0, -14]]])); const held = mk(); hand.add(held); s.add(hand);
  const aim = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 28), new THREE.MeshBasicMaterial({ color: '#fffaf0', depthTest: false, transparent: true })); aim.renderOrder = 9; s.add(aim);
  let ax = 0.3, ay = 1.4, T = 0, left = 3, sum = 0, fly = null; const pts = el('b', { textContent: '0' }), say = el('p', { textContent: 'Beat 45 and the canteen will talk about it for a week. Badshah posed for the board himself.' }), dots = el('span', { textContent: '3 darts' });
  const v = frame('darts', el('div', { className: 'mtop' }, el('h3', { textContent: 'Darts at lunch' }), pts, dots), el('div', { className: 'mlow' }, say, el('small', { textContent: 'Aim with your mouse or finger. Click, or lift your finger, to throw.' })));
  const at = e => { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), M.cam); const p = r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -Z), new THREE.Vector3()); if (p) { ax = p.x; ay = p.y + (e.pointerType === 'touch' ? 0.55 : 0); } };
  const go = () => { if (fly || left <= 0 || T < 0.5) return; left--; sfx.whoosh(); const d = mk(); d.position.copy(hand.position); s.add(d); held.visible = false; fly = { d, t: 0, from: d.position.clone(), to: aim.position.clone().setZ(Z + 0.12) }; };
  v.onpointermove = at; v.onpointerdown = e => { at(e); if (e.pointerType !== 'touch') go(); }; v.onpointerup = e => { if (e.pointerType === 'touch') { at(e); go(); } };
  M.scene = s; M.step = (dt, asp) => {
    T += dt; const c = M.cam; c.aspect = asp; c.fov = asp > 1 ? 40 : 60; c.updateProjectionMatrix(); c.position.set(ax * 0.06, 1.62 + Math.sin(T * 1.3) * 0.012, 0.15); c.lookAt(ax * 0.12, 1.62 + (ay - 1.62) * 0.1, Z);
    aim.position.set(ax + Math.sin(T * 1.9) * 0.15 + Math.sin(T * 4.3) * 0.03, ay + Math.cos(T * 2.5) * 0.13, Z + 0.06); hand.position.set(0.2 + aim.position.x * 0.12, 1.36 + (aim.position.y - 1.62) * 0.14, -0.62); hand.lookAt(hand.position.x * 2 - aim.position.x, hand.position.y * 2 - aim.position.y, hand.position.z * 2 - Z);
    crowd.forEach(a => a.userData.tick(dt));
    if (fly) { fly.t += dt * 3.6; const k = Math.min(1, fly.t); fly.d.position.lerpVectors(fly.from, fly.to, k); fly.d.position.y += Math.sin(k * Math.PI) * 0.12; if (k === 1) { const p = fly.to, d = Math.hypot(p.x, p.y - 1.62), n = d < 0.085 ? 50 : d < 0.23 ? 25 : d < 0.45 ? 15 : d < 0.7 ? 5 : 0; sum += n; pts.textContent = sum; dots.textContent = left ? `${left} ${left === 1 ? 'dart' : 'darts'}` : 'Done'; sfx.thunk(); if (n >= 25) sfx.fixed(); crowd.forEach(a => { a.userData.mood = n >= 25 ? 'happy' : n ? 'ok' : 'panic'; }); say.textContent = n === 50 ? 'BULLSEYE! Right on his nose!' : n === 25 ? 'In the face! Lovely.' : n === 15 ? 'His left whisker. It counts.' : n ? 'You parted his hair.' : 'You hit the wall. The wall says ow.'; fly = null; held.visible = true; if (!left) { held.visible = false; setTimeout(() => { if (M.scene !== s) return; v.lastChild.replaceChildren(el('p', { textContent: sum >= 45 ? `${sum}! Bhola wipes away a tear. "Just like old times."` : `${sum}. Truffle offers you a consolation toffee.` }), btn('Back to work', () => close(cb, sum >= 45, sum))); v.onpointermove = null; }, 900); } } }
  };
  return () => close(cb, null, 0);
}

/* ---------- the emergency meeting, from Gopal's chair ---------- */
export function meeting(cb) {
  const s = room('#cfdbe4', '#7f93ad'); s.add(bake([[box(1.7, 0.12, 4.4, 0.08), '#7a4f36', [0, 0.72, -0.9]], [box(0.5, 0.7, 3, 0.05), '#5d3b28', [0, 0.35, -0.9]], ...[[-0.35, 0.3], [0.4, -0.6], [-0.4, -1.6], [0.35, 0.75]].map(([x, z], i) => [box(0.3, 0.012, 0.4, 0.004), '#fffaf0', [x, 0.79, z], [0, i * 17, 0]]), [cyl(0.08, 0.07, 0.15), '#fffaf0', [0.5, 0.86, 0.5]], [cyl(0.09, 0.11, 0.2), '#8fd0e6', [-0.1, 0.88, -1.1]]])); put(s, PIECES.board.make(), 0, 0.35, -3.7);
  const crowd = ['Gaju', 'Miso', 'Dot', 'Pogo', 'Chutney', 'Jalebi'].map((n, i) => put(s, makeAnimal(n), i % 2 ? 1.45 : -1.45, 0.05, 0.35 - (i >> 1) * 1.15, i % 2 ? -Math.PI / 2 : Math.PI / 2)), boss = put(s, makeAnimal('Badshah'), 0.75, 0, -3.1, 0), intern = put(s, makeAnimal('Kevin Jr'), -2.9, 0, -2.6, 0.9);
  const qs = shuffle2(MEETING).slice(0, 3); let i = 0, good = 0, T = 0, lx = 0, ly = 0; const q = el('p'), who = el('b', { textContent: 'Badshah' }), opts = el('div', { className: 'chips' }), num = el('span');
  const v = frame('meeting', el('div', { className: 'mtop' }, el('h3', { textContent: 'Emergency meeting' }), num), el('div', { className: 'mlow npc' }, who, q, opts)); v.onpointermove = e => { lx = e.clientX / innerWidth - 0.5; ly = e.clientY / innerHeight - 0.5; };
  const ask = () => { num.textContent = `Question ${i + 1} of 3`; who.textContent = 'Badshah'; q.textContent = qs[i].q; boss.userData.talking = 2; [...qs[i].q].slice(0, 22).forEach((c, k) => setTimeout(() => sfx.babble(c, 0.55), k * 45)); opts.replaceChildren(...shuffle2(qs[i].a).map(a => el('button', { className: 'tell', textContent: a, onclick: () => answer(a) }))); };
  const answer = a => { const ok = a === qs[i].a[0]; good += ok; sfx[ok ? 'fixed' : 'nope'](); who.textContent = `You said: "${a}"`; q.textContent = qs[i][ok ? 'ok' : 'no']; crowd.forEach(c => { c.userData.mood = ok ? 'happy' : 'ok'; c.rotation.y = ok ? c.rotation.y : c.position.x < 0 ? 0.75 : -0.75; }); if (!ok) intern.userData.mood = 'panic'; opts.replaceChildren(btn(i < 2 ? 'Next' : 'Leave the room', () => { crowd.forEach((c, k) => { c.userData.mood = 'ok'; c.rotation.y = k % 2 ? -Math.PI / 2 : Math.PI / 2; }); intern.userData.mood = 'ok'; if (++i < 3) ask(); else close(cb, good >= 2, good); })); };
  M.scene = s; M.step = (dt, asp) => { T += dt; const c = M.cam; c.aspect = asp; c.fov = asp > 1 ? 48 : 68; c.updateProjectionMatrix(); c.position.set(Math.sin(T * 0.7) * 0.02, 1.5 + Math.sin(T * 1.6) * 0.012, 2.6); c.lookAt(lx * 1.6, (asp > 1 ? 0.95 : 0.6) - ly * 0.5, -2.4); [...crowd, boss, intern].forEach(a => a.userData.tick(dt)); };
  ask(); return () => close(cb, null, 0);
}

/* ---------- the chai run: over the shoulder, through the real office ---------- */
export function chai(x, to, cb) { // x = game context
  const { G, H, view, scene, staff } = x, dots = new THREE.Group(), geo = new THREE.ConeGeometry(0.13, 0.3, 3), mat = new THREE.MeshBasicMaterial({ color: '#4f9d7c' }); scene.add(dots);
  const bar = el('div', { id: 'tea' }, el('b', { textContent: 'Chai' }), el('u', {}, el('i'))), S = { tea: 100, yaw: H.face, pt: 0, vx: 0, vz: 0, to }; $('hud').append(bar);
  view.custom = (dt, c) => { const sp = Math.hypot(H.vx, H.vz); if (sp > 0.8 && !x.back()) { let d = H.face - S.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); S.yaw += d * (1 - Math.exp(-2.1 * dt)); } const f = [Math.sin(S.yaw), Math.cos(S.yaw)], r = [-f[1], f[0]], tall = c.aspect < 1; c.fov = tall ? 66 : 50; c.near = 0.08; c.updateProjectionMatrix();
    const k = S.p ? 1 - Math.exp(-9 * dt) : 1, P = [H.x - f[0] * (tall ? 2.9 : 2.3) + r[0] * (tall ? 0.25 : 0.62), 1.95, H.z - f[1] * (tall ? 2.9 : 2.3) + r[1] * (tall ? 0.25 : 0.62)]; S.p ||= P; S.p = S.p.map((v, i) => lerp(v, P[i], k)); S.p[0] = Math.max(0.35, Math.min(G.L.w - 0.35, S.p[0])); S.p[2] = Math.max(0.5, Math.min(G.L.d - 0.3, S.p[2])); c.position.set(...S.p); staff.forEach(s => { s.g.visible = Math.hypot(s.x - S.p[0], s.z - S.p[2]) > 1.7 || s === to; }); c.lookAt(S.p[0] + f[0] * 4, 1.12, S.p[2] + f[1] * 4);
    const Q = x.sun; Q.position.set(H.x - 7, 15, H.z + 7); Q.target.position.set(H.x, 0, H.z); };
  S.step = dt => {
    const dv = Math.hypot(H.vx - S.vx, H.vz - S.vz); S.vx = H.vx; S.vz = H.vz; S.tea = Math.max(0, S.tea - Math.max(0, dv - dt * 5) * (has('grip') ? 0.35 : 0.6)); bar.querySelector('i').style.transform = `scaleX(${S.tea / 100})`; bar.classList.toggle('low', S.tea < 45);
    if ((S.pt -= dt) <= 0) { S.pt = 0.35; dots.clear(); const p = pathTo(G.L, G.grid, H.x, H.z, to.it) || []; for (let i = 1; i < Math.min(p.length, 9); i++) { const a = p[i - 1], b = p[i], m = new THREE.Mesh(geo, mat); m.scale.set(1, 1, 0.2); m.rotation.set(Math.PI / 2, 0, Math.atan2(-(b[0] - a[0]), b[1] - a[1]) , 'YXZ'); m.rotation.set(0, 0, 0); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize()); m.scale.set(1, 1, 1); m.position.set(b[0], 0.06, b[1]); dots.add(m); } }
    if (S.tea <= 0) S.end(false);
  };
  S.slip = () => { S.tea = Math.max(0, S.tea - 22); };
  S.end = ok => { view.custom = null; staff.forEach(s => { s.g.visible = true; }); scene.remove(dots); bar.remove(); G.tpp = null; cb(ok, Math.round(S.tea)); }; G.tpp = S; return S;
}
