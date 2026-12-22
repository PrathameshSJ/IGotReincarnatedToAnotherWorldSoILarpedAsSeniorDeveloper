// Senior Moment: the office, the days, and who suspects you.
import * as THREE from 'three';
import { renderer, scene, camera, view, resize, moveCamera, buildOffice, buildGrid, pathTo, centre, size, project, coarse, hemi, sun } from './world.js';
import { PIECES, ITEMS, NAMES, CAST, makeAnimal, makeChip } from './models.js';
import * as Story from './story.js';
import * as AI from './ai.js';
import * as Cine from './cutscene.js';
import { unlock, sfx, sound, mute, startMusic, stopMusic } from './audio.js';
import { $, el, icon, toast, floatText, panel, closePanel, btn } from './ui.js';
import { coworker, champak, ide, avatar, newMemory, keep } from './desk.js';
import { openBuilder, validLayout, copy, check } from './builder.js';

$('stage').append(renderer.domElement);
const fit = () => { resize(); const v = window.visualViewport; document.documentElement.style.setProperty('--vh', (v ? v.height : innerHeight) + 'px'); rest(); };
const touch = () => document.body.classList.add('touch'); if (coarse) touch();
$('phoneIcon').innerHTML = icon('phone'); $('susEye').innerHTML = icon('eye');

/* ================= state ================= */
const SAVE = 'senior-moment-save-2';
const G = { mode: 'title', L: null, original: null, props: [], grid: null, day: 0, quota: 2, made: 0, solved: 0, sus: 10, problems: [], mem: {}, phoneLog: [], spawn: 0, gossipT: 5, open: null, total: 0 };
const actors = new THREE.Group(); scene.add(actors);
const hero = makeAnimal('hero'), H = { x: 5, z: 6, vx: 0, vz: 0, face: 0 };
const chip = makeChip(), C = { x: 0, z: 0, path: null, wait: 3, face: 0 };
let staff = [], held = null, target = null, lastTarget;
const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: '#fffaf0' })); ring.rotation.x = Math.PI / 2; scene.add(ring);
const thumbs = {}, faces = {};

function snapshot(obj, w, h, look, dist) { // portraits and builder thumbnails use the real models
  const s = new THREE.Scene(); s.add(new THREE.HemisphereLight('#fff6e0', '#d8b48e', 2.3)); const d = new THREE.DirectionalLight('#fff', 1.7); d.position.set(-2, 4, 5); s.add(d, obj);
  const c = new THREE.PerspectiveCamera(24, w / h, 0.1, 50); c.position.set(look[0] + dist * look[3], look[1] + dist * look[4], look[2] + dist); c.lookAt(look[0], look[1], look[2]);
  const pr = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setClearColor(0, 0); renderer.render(s, c); const u = renderer.domElement.toDataURL(); renderer.setPixelRatio(pr); s.remove(obj); return u;
}
for (const n of NAMES) faces[n] = snapshot(makeAnimal(n), 150, 130, [0, 1.06, 0, 0.12, 0.08], 3.2);
for (const t in PIECES) { const p = PIECES[t]; thumbs[t] = snapshot(p.make(), 116, 100, [0, 0.45, 0, 0.45, 0.65], 3 + Math.max(p.w, p.d) * 1.5); }

const mem = n => (G.mem[n] ||= newMemory());
function save() { try { localStorage.setItem(SAVE, JSON.stringify({ day: G.day, sus: Math.round(G.sus), mem: G.mem, total: G.total })); } catch {} }
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s && s.day > 0 && s.mem) return s; } catch {} return null; }

function loadOffice(L) {
  G.L = L; G.grid = buildGrid(L); G.props = buildOffice(L); actors.clear(); staff = []; $('marks').replaceChildren(); goals = [];
  L.items.filter(i => i.t === 'desk').slice(0, NAMES.length).forEach((it, i) => {
    const g = makeAnimal(NAMES[i]), [cx, cz] = centre(it), a = -it.r * Math.PI / 2, x = cx - Math.sin(a) * 0.4, z = cz - Math.cos(a) * 0.4; g.userData.mood = 'typing'; g.position.set(x, 0.05, z); g.rotation.y = a; actors.add(g);
    staff.push({ name: NAMES[i], it, g, x, z, seat: { x, z, a }, face: a, out: null, path: null, state: 'sit', chat: null, problem: null, happy: 0, rest: 0 });
  });
  actors.add(hero, chip);
  const s = L.items.find(i => i.t === 'start') || { x: L.w / 2 | 0, z: L.d / 2 | 0 }, k = L.items.find(i => i.t === 'dock') || s; Object.assign(H, { x: s.x + 0.5, z: s.z + 0.5, vx: 0, vz: 0, face: 0 }); Object.assign(C, { x: k.x + 0.5, z: k.z + 0.5, path: null, wait: 4 }); carry(null);
}
function carry(kind) { held = kind; const h = hero.userData.hold; h.clear(); if (kind) h.add(ITEMS[kind]()); }

/* ================= input ================= */
const keys = new Set(), stick = { id: null, x: 0, y: 0, dx: 0, dz: 0 }, playing = () => G.mode === 'play';
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); if (Cine.cine.on) { if (k === 'escape') Cine.skip(); else if (!e.repeat && [' ', 'enter', 'e'].includes(k)) { e.preventDefault(); Cine.advance(); } return; }
  if (k === 'escape' && G.open) { G.open(); return; } if (e.target.matches?.('input')) return;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (!e.repeat && playing() && !G.open) { if (k === 'e' || k === ' ' || k === 'enter') { e.preventDefault(); act(); } else if (k === 'q') openPhone(); else if (k === 'escape' || k === 'p') pause(); }
  keys.add(k);
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); lift(); });
const cv = renderer.domElement; cv.addEventListener('contextmenu', e => e.preventDefault());
function rest() { const s = $('stick'); if (stick.id === null) { s.style.left = '88px'; s.style.top = innerHeight - 92 + 'px'; s.classList.remove('on'); s.firstElementChild.style.transform = ''; } }
function lift(e) { if (e && e.pointerId !== stick.id) return; stick.id = null; stick.dx = stick.dz = 0; rest(); }
cv.addEventListener('pointerdown', e => {
  unlock(); if (!playing() || G.open) return; if (e.pointerType === 'mouse') { act(); return; } touch();
  if (stick.id !== null) return; stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; if (Math.hypot(e.clientX - 88, e.clientY - innerHeight + 92) < 70) { stick.x = 88; stick.y = innerHeight - 92; move(e); }
  try { cv.setPointerCapture(e.pointerId); } catch {} $('stick').style.left = stick.x + 'px'; $('stick').style.top = stick.y + 'px'; $('stick').classList.add('on');
});
function move(e) { if (e.pointerId !== stick.id) return; let x = (e.clientX - stick.x) / 46, y = (e.clientY - stick.y) / 46; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } const dead = m < 0.18; stick.dx = dead ? 0 : x; stick.dz = dead ? 0 : y; $('stick').firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; }
cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
$('act').addEventListener('touchstart', e => e.preventDefault(), { passive: false }); $('act').addEventListener('pointerdown', e => { e.preventDefault(); if (e.pointerType === 'touch') touch(); act(); }); $('phoneBtn').addEventListener('click', () => openPhone()); $('pause').onclick = () => pause(); $('home').onclick = () => endDay();
$('cine').addEventListener('click', e => { unlock(); if (e.target.id === 'cineSkip') Cine.skip(); else Cine.advance(); });
addEventListener('resize', fit); window.visualViewport?.addEventListener('resize', fit); fit();

/* ================= suspicion ================= */
function suspect(n, who) {
  if (!n) return; G.sus = Math.max(0, Math.min(100, G.sus + n)); if (n >= 3) { $('sus').classList.remove('hit'); void $('sus').offsetWidth; $('sus').classList.add('hit'); }
  if (who && n >= 8) keep(mem(who).notes, 'Gopal said something odd on day ' + G.day, 10); susBar(); if (G.sus >= 100 && playing()) { G.mode = 'caught'; setTimeout(caught, 1500); }
}
function susBar() { const b = $('sus'); b.querySelector('i').style.transform = `scaleX(${G.sus / 100})`; b.classList.toggle('mid', G.sus >= 45); b.classList.toggle('high', G.sus >= 75); const v = document.querySelector('#view .sus i'); if (v) { v.style.transform = `scaleX(${G.sus / 100})`; v.closest('.sus').classList.toggle('high', G.sus >= 75); } }

/* ================= problems ================= */
function spawnProblem(force) {
  const free = staff.filter(s => !s.problem && s.state === 'sit' && s.happy <= 0 && !s.chat); if (!free.length) return null;
  const s = Story.pick(free, 'who'), d = Story.rollDifficulty(G.day), def = force || (G.made > 0 && Math.random() < 0.13 ? Story.pick(Story.CHECKS, 'chk') : Story.writtenProblem(d));
  const p = { who: s.name, s, def, check: !!def.check, step: def, lines: [...def.code], state: 'open', clue: false, asked: false, log: [] }; s.problem = p; s.g.userData.mood = 'panic'; G.problems.push(p); G.made++; sfx.scan();
  p.mark = el('div', { className: 'mark new' }, el('div', { className: 'b', innerHTML: icon('bang') })); $('marks').append(p.mark);
  p.slip = el('div', { className: 'slip' }, el('img', { src: faces[s.name], alt: '' }), el('span', { className: 'do', innerHTML: icon('bang') }), el('b', { textContent: s.name })); $('slips').append(p.slip); return p;
}
function badge(p) { const ic = icon(p.def.errand); p.slip.querySelector('.do').innerHTML = ic; p.mark.querySelector('.b').innerHTML = ic; p.mark.classList.remove('new'); p.slip.classList.add('known'); }
function done(p) {
  p.state = 'done'; p.mark.remove(); p.slip.remove(); G.problems.splice(G.problems.indexOf(p), 1); p.s.problem = null; p.s.happy = 3; p.s.g.userData.mood = 'happy'; G.solved++; G.total++; suspect(-(p.check ? 8 : 6 + p.def.d * 3)); keep(mem(p.who).fixed, p.def.file, 4); mem(p.who).log.push({ t: p.def.thanks }); sfx.fixed(); bubble(p.s, p.def.thanks, 5); today(); G.spawn = 5;
  if (G.solved >= G.quota) { toast('That is everything for today'); $('home').hidden = false; }
}
function today() { $('today').textContent = G.solved >= G.quota ? (innerWidth < 600 ? 'All done!' : 'All done. Chat, or go home.') : `Fixed ${G.solved} of ${G.quota}`; const k = G.solved / G.quota; sun.color.set('#ffe9c4').lerp(new THREE.Color('#ff9f5c'), k * 0.75); sun.intensity = 2.1 - k * 0.5; hemi.intensity = 1.75 - k * 0.45; }

/* ================= views: desk, conversation, phone ================= */
function openView(cls, ...kids) {
  keys.clear(); lift(); const v = $('view'); v.className = cls; v.replaceChildren(...kids); v.hidden = false; $('hud').classList.add('away'); $('marks').classList.add('away');
  G.open = () => { v.hidden = true; v.replaceChildren(); $('hud').classList.remove('away'); $('marks').classList.remove('away'); view.focus = null; G.open = null; document.activeElement?.blur?.(); staff.forEach(s => { s.held = false; }); }; return v;
}
const leave = t => el('button', { className: 'leave', textContent: t, onclick: () => { sfx.pop(); G.open?.(); } });
const meter = () => el('div', { className: 'sus' + (G.sus >= 75 ? ' high' : '') }, el('span', { innerHTML: icon('eye') }), el('u', {}, el('i', { style: `transform:scaleX(${G.sus / 100})` })));
const phoneFrame = P => el('div', { className: 'phone' }, el('header', {}, el('span', { innerHTML: icon('phone') }), el('b', { textContent: 'ChampakGPT' }), el('small', { textContent: AI.online() ? 'online' : 'offline' })), P.root);
const context = () => `It is day ${G.day}. Suspicion is ${Math.round(G.sus)} of 100. Open problems: ${G.problems.map(p => p.who).join(', ') || 'none'}.`;
const advice = () => { const e = G.problems.find(p => p.state === 'errand'), o = G.problems.find(p => p.state === 'open'); return e ? `${Story.STATION[e.def.errand].todo}${Story.STATION[e.def.errand].carry ? ' to ' + e.who : ''}. Follow the green arrow.` : o ? `${o.who} is stuck. Go and look at the screen.` : G.solved >= G.quota ? 'Nothing left. Go home while you still look like Gopal.' : 'It is quiet. Chat with someone. Gopal always did.'; };

function openDesk(s) {
  const p = s.problem; s.held = true; s.g.userData.mood = 'typing'; view.focus = { x: s.x, z: s.z };
  const I = ide(p); let N, F; const shut = () => G.open;
  const tabs = el('div', { className: 'swap' }, ...[['phone', 'ChampakGPT'], ['npc', s.name]].map(([k, t]) => el('button', { textContent: t, onclick: () => side(k) })));
  const side = k => { $('view').dataset.side = k; [...tabs.children].forEach((b, i) => b.classList.toggle('on', (k === 'phone') === (i === 0))); };
  const mine = shut;
  N = coworker(s, mem(s.name), p, { suspect, clue: () => { F.menu(); }, solved: async () => {
    side('npc'); p.state = 'typing'; const me = G.open; await I.fix(); const here = () => G.open === me && me;
    if (p.step.then) { p.step = p.step.then; Object.assign(p, { state: 'open', clue: false, asked: false, bluffed: false, doubted: false, opts: null }); I.redraw(); I.out('err', p.step.err); sfx.nope(); if (here()) { N.speak(p.step.say); N.menu(); F.menu(); } return; }
    I.out('ok', p.check ? 'Answer accepted. Bell stays quiet.' : 'Works!'); I.redraw();
    if (p.def.errand) { p.state = 'errand'; badge(p); if (here()) { N.speak(p.def.ask); F.menu(); N.menu(); N.root.querySelector('.chips').replaceChildren(el('button', { className: 'tell', textContent: Story.STATION[p.def.errand].todo, onclick: () => G.open?.() })); } }
    else { if (here()) { N.speak(p.def.thanks); mem(s.name).log.pop(); await new Promise(r => setTimeout(r, 2600)); if (here()) G.open(); } done(p); }
  } });
  F = champak(p.log, p, { next: advice, context, asked: () => N.menu(), tell: (t, ok) => { side('npc'); N.advise(t, ok); } });
  openView('desk', el('div', { className: 'left' }, I.root), el('div', { className: 'right' }, tabs, phoneFrame(F), el('div', { className: 'npc' }, avatar(faces[s.name], s.name), N.root)), el('div', { className: 'top' }, meter(), leave('Step back'))); side('phone');
}
function openTalk(s) {
  s.held = true; endChat(s); s.face = Math.atan2(H.x - s.x, H.z - s.z); H.face = Math.atan2(s.x - H.x, s.z - H.z); s.g.userData.mood = 'ok'; view.focus = { x: (s.x + H.x) / 2, z: (s.z + H.z) / 2 };
  const N = coworker(s, mem(s.name), null, { suspect }), F = champak(G.phoneLog, null, { next: advice, context: () => context() + ` The user is talking to ${s.name}. Latest line from ${s.name}: ${[...mem(s.name).log].reverse().find(h => !h.me)?.t || ''}` }), ph = phoneFrame(F); ph.hidden = true;
  openView('talk', ph, el('div', { className: 'npc' }, avatar(faces[s.name], s.name), N.root), el('div', { className: 'top' }, meter(), el('button', { className: 'leave', textContent: 'Phone', onclick: () => { ph.hidden = !ph.hidden; sfx.pop(); } }), leave('Goodbye')));
  const shut = G.open; G.open = () => { shut(); s.g.userData.mood = 'typing'; if (s.state === 'sit') s.face = s.seat.a; save(); };
}
function openPhone() { if (!playing() || G.open) return; const F = champak(G.phoneLog, null, { next: advice, context }); openView('solo', phoneFrame(F), el('div', { className: 'top' }, leave('Put away'))); sfx.pop(); }

/* ================= coworkers live their own lives ================= */
function bubble(s, t, sec = 3.4) { s.bub?.remove(); const b = s.bub = el('div', { className: 'chatter', textContent: t }); $('marks').append(b); s.bubT = sec; s.g.userData.talking = Math.min(2.4, t.length * 0.05); const near = Math.hypot(s.x - H.x, s.z - H.z); if (near < 6 && !G.open) [...t].slice(0, 14).forEach((c, i) => setTimeout(() => sfx.babble(c, CAST[s.name].pitch), i * 60)); }
function endChat(s) { const c = s.chat; if (!c) return; for (const x of [c.a, c.b]) { x.chat = null; x.rest = 12; if (x.state === 'chat') x.state = x.out ? 'back' : 'sit'; if (x.state === 'back') x.path = [...x.out].reverse(); if (x.state === 'sit') { x.face = x.seat.a; if (!x.problem) x.g.userData.mood = 'typing'; } } }
async function startChat() {
  const free = staff.filter(s => s.state === 'sit' && !s.problem && !s.chat && !s.held && s.rest <= 0 && s.happy <= 0); if (free.length < 2 || staff.filter(s => s.chat).length >= 4) return;
  const a = Story.pick(free, 'ga'), b = free.filter(s => s !== a).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[(Math.random() * Math.min(3, free.length - 1)) | 0], c = { a, b, i: 0, t: 0, lines: null }; a.chat = b.chat = c;
  if (Math.hypot(a.x - b.x, a.z - b.z) > 2.6 || Math.random() < 0.5) { const p = pathTo(G.L, G.grid, a.x, a.z, b.it); if (p) { a.path = p; a.out = [[a.seat.x, a.seat.z], ...p]; a.state = 'go'; a.g.userData.mood = 'ok'; } }
  if (a.state === 'sit') a.state = b.state = 'chat'; else b.state = 'chat';
  let l = null; if (AI.online() && Math.random() < 0.5) l = await AI.gossip(a.name, b.name, mem(a.name), mem(b.name)).catch(() => null);
  if (!l) l = Story.pick(G.sus > 50 && Math.random() < 0.4 ? Story.GOSSIP.filter(g => /Gopal|signs|Kevin|bell/.test(g[0])) : Story.GOSSIP, 'gos'); c.lines = l.slice(1); c.topic = l[0];
}
function stepStaff(dt) {
  G.gossipT -= dt; if (G.gossipT <= 0) { G.gossipT = 9 + Math.random() * 7; startChat(); }
  for (const s of staff) {
    let sp = 0; s.rest -= dt; const u = s.g.userData;
    if (s.happy > 0 && (s.happy -= dt) <= 0 && !s.problem) u.mood = 'typing';
    if (s.path && !s.held) {
      if (s.path.length) { const [tx, tz] = s.path[0], dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz), v = 1.7 * dt; sp = 1.7; if (d <= v) { s.x = tx; s.z = tz; s.path.shift(); } else { s.x += dx / d * v; s.z += dz / d * v; s.face = Math.atan2(dx, dz); } }
      else { s.path = null; if (s.state === 'go') s.state = 'chat'; else { s.state = 'sit'; s.out = null; s.face = s.seat.a; if (!s.problem) u.mood = 'typing'; } }
    }
    const c = s.chat; if (c && c.a === s && s.state === 'chat' && c.lines && !s.held && !c.b.held) {
      const o = c.b; s.face = Math.atan2(o.x - s.x, o.z - s.z); o.face = Math.atan2(s.x - o.x, s.z - o.z); s.g.userData.mood = o.g.userData.mood = 'ok'; c.t -= dt;
      if (c.t <= 0) { if (c.i < c.lines.length) { const t = c.lines[c.i], w = c.i % 2 ? o : s, sec = 2.2 + t.length * 0.045; bubble(w, t, sec); c.t = sec + 0.25; c.i++; } else { keep(mem(s.name).gossip, `${o.name} and I were just talking about ${c.topic}.`, 3); keep(mem(o.name).gossip, `${s.name} came over to talk about ${c.topic}.`, 3); endChat(s); } }
    }
    s.g.position.set(s.x, s.state === 'sit' || (s.state === 'chat' && !s.out) ? 0.05 : 0, s.z); turnTo(s.g, s.face, dt); u.tick(dt, sp);
    if (s.bub) { s.bubT -= dt; if (s.bubT <= 0) { s.bub.remove(); s.bub = null; } else { const [x, y] = project(s.x, 1.75, s.z), W = innerWidth; s.bub.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; s.bub.style.visibility = x > 20 && x < W - 20 && y > 90 && y < innerHeight + 40 ? '' : 'hidden'; } }
  }
  let sp = 0; if (C.wait > 0) C.wait -= dt; else if (C.path?.length) { const [tx, tz] = C.path[0], dx = tx - C.x, dz = tz - C.z, d = Math.hypot(dx, dz), v = 1.3 * dt; sp = 1.3; if (d <= v) { C.x = tx; C.z = tz; C.path.shift(); if (!C.path.length) C.wait = 3 + Math.random() * 5; } else { C.x += dx / d * v; C.z += dz / d * v; C.face = Math.atan2(dx, dz); } } else C.path = pathTo(G.L, G.grid, C.x, C.z, Story.pick(G.L.items, 'robot')) || [];
  if (!C.path?.length && C.wait <= 0) C.wait = 2; chip.position.set(C.x, 0, C.z); turnTo(chip, C.face, dt); chip.userData.tick(dt, sp);
}

/* ================= reach and act ================= */
const rectDist = (it, x, z) => { const [w, d] = size(it); return Math.hypot(Math.max(it.x - x, 0, x - it.x - w), Math.max(it.z - z, 0, z - it.z - d)); };
const squashes = new Map(), squash = it => { const p = G.props.find(p => p.it === it); if (p) squashes.set(p.mesh, 0.25); };
function options() {
  const out = [];
  for (const s of staff) {
    const home = s.state === 'sit' || !s.out, d = home ? rectDist(s.it, H.x, H.z) : Math.hypot(s.x - H.x, s.z - H.z) - 0.5; if (d > 0.95) continue; const p = s.problem;
    if (p?.state === 'errand' && Story.STATION[p.def.errand].carry && held === p.def.errand) out.push({ s, d, r: 0, verb: 'Hand it over', ic: 'give', go: () => { carry(null); done(p); } });
    else if (p && p.state !== 'done') out.push({ s, d, r: 1, verb: 'Look at screen', ic: 'screen', go: () => openDesk(s) });
    else out.push({ s, d, r: 3, verb: 'Talk', ic: 'talk', go: () => openTalk(s) });
  }
  for (const it of G.L.items) {
    const P = PIECES[it.t]; if (!P.station) continue; const d = rectDist(it, H.x, H.z); if (d > 0.8) continue; const want = G.problems.find(p => p.state === 'errand' && p.def.errand === P.station);
    if (P.mash) { if (want) out.push({ it, d, r: 0.5, verb: P.verb, ic: P.station, go: () => { want.hits = (want.hits || 0) + 1; sfx.whack(); squash(it); view.shake = 0.4; if (want.hits >= P.mash) done(want); else { const [x, z] = centre(it), [px, py] = project(x, 1.8, z); floatText(P.station === 'printer' ? 'Bonk!' : 'Beep...', px, py); } } }); }
    else if (held !== P.station) out.push({ it, d, r: want ? 0.5 : 6, verb: P.verb, ic: P.station, go: () => { carry(P.station); sfx.grab(); squash(it); } });
  }
  return out.sort((a, b) => a.r - b.r || a.d - b.d);
}
function act() { if (!playing() || G.open) return; unlock(); if (target) target.go(); }

let goals = [];
function marks() {
  const W = innerWidth, Hh = innerHeight;
  const put = (m, x, y, z) => { const [a, b] = project(x, y, z), cx = Math.max(38, Math.min(W - 38, a)); let cy = Math.max(Hh < 480 ? 96 : 150, Math.min(Hh - 50, b)); if (cx > W - 190) cy = Math.min(Hh - 170, cy); m.classList.toggle('off', cx !== a || Math.abs(cy - b) > 30); m.style.transform = `translate(${cx}px,${cy}px)`; };
  for (const p of G.problems) put(p.mark, p.s.x, 1.85, p.s.z);
  const need = new Set(G.problems.filter(p => p.state === 'errand' && held !== p.def.errand).map(p => p.def.errand)), want = G.L.items.filter(i => need.has(PIECES[i.t].station));
  goals = goals.filter(g => { if (want.includes(g.it)) return true; g.m.remove(); return false; });
  for (const it of want) if (!goals.some(g => g.it === it)) { const m = el('div', { className: 'mark goal' }, el('div', { className: 'b', innerHTML: icon('walk') })); $('marks').append(m); goals.push({ it, m }); }
  for (const g of goals) { const [x, z] = centre(g.it); put(g.m, x, 1.9, z); }
  if (target?.verb !== lastTarget) { lastTarget = target?.verb; $('act').classList.toggle('idle', !target); $('actText').textContent = target ? target.verb : 'Walk'; $('actIcon').innerHTML = icon(target ? target.ic : 'walk'); }
}

/* ================= loop ================= */
function turnTo(o, a, dt) { let d = a - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * (1 - Math.exp(-9 * dt)); }
let stepT = 0;
function stepHero(dt) {
  let x = stick.dx, z = stick.dz; const on = (...k) => k.some(v => keys.has(v)); if (playing() && !G.open) { x += on('d', 'arrowright') - on('a', 'arrowleft'); z += on('s', 'arrowdown') - on('w', 'arrowup'); } else x = z = 0;
  const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; } const k = 1 - Math.exp(-10 * dt); H.vx += (x * 3.9 - H.vx) * k; H.vz += (z * 3.9 - H.vz) * k; H.x += H.vx * dt; H.z += H.vz * dt;
  const R = 0.3, L = G.L; H.x = Math.max(R, Math.min(L.w - R, H.x)); H.z = Math.max(R, Math.min(L.d - R, H.z));
  for (let i = 0; i < 2; i++) for (let cz = Math.floor(H.z - R); cz <= Math.floor(H.z + R); cz++) for (let cx = Math.floor(H.x - R); cx <= Math.floor(H.x + R); cx++) {
    if (!G.grid[cz]?.[cx]) continue; const nx = Math.max(cx, Math.min(cx + 1, H.x)), nz = Math.max(cz, Math.min(cz + 1, H.z)), dx = H.x - nx, dz = H.z - nz, d = Math.hypot(dx, dz);
    if (d > 0 && d < R) { H.x = nx + dx / d * R; H.z = nz + dz / d * R; } else if (d === 0) { const e = [[H.x - cx, -1, 0], [cx + 1 - H.x, 1, 0], [H.z - cz, 0, -1], [cz + 1 - H.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; H.x += e[1] * (e[0] + R); H.z += e[2] * (e[0] + R); }
  }
  const sp = Math.hypot(H.vx, H.vz); if (m > 0.1) H.face = Math.atan2(x, z); if (sp > 1.5) { stepT += dt * sp; if (stepT > 1.4) { stepT = 0; sfx.step(); } }
  hero.position.set(H.x, 0, H.z); turnTo(hero, H.face, dt); hero.userData.tick(dt, sp);
}
let then = performance.now();
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, Math.max(0, (now - then) / 1000)); then = now; if (Cine.cine.on) { Cine.update(dt, innerWidth / innerHeight); renderer.render(Cine.cine.scene, Cine.cine.cam); return; } tick(dt); renderer.render(scene, camera); }
function tick(dt) {
  if (!G.L) return; const run = playing();
  if (!['edit', 'pause'].includes(G.mode)) {
    stepHero(dt); stepStaff(dt);
    if (run) {
      if (!G.open) { G.spawn -= dt; if (G.spawn <= 0 && G.made < G.quota && G.problems.length < 2) { spawnProblem(); G.spawn = 14; } if (G.problems.some(p => p.state === 'open') && G.sus < 55) { G.sus = Math.min(55, G.sus + dt * 0.08); susBar(); } }
      target = options()[0] || null; marks();
    } else target = null;
    ring.visible = run && !!target && !G.open; if (target) { const home = target.it || (target.s.state === 'sit' || !target.s.out ? target.s.it : null), [x, z] = home ? centre(home) : [target.s.x, target.s.z], [w, d] = home ? size(home) : [1, 1], q = 1 + Math.sin(performance.now() / 300) * 0.03; ring.position.set(x, 0.05, z); ring.scale.set(w * 0.68 * q, d * 0.68 * q + 0.12, 1); }
    for (const [m, t] of squashes) { const n = t - dt; if (n <= 0) { m.scale.set(1, 1, 1); squashes.delete(m); } else { squashes.set(m, n); const q = Math.sin(n * 25) * 0.16 * n * 4; m.scale.set(1 + q, 1 - q, 1 + q); } }
  }
  view.title = G.mode === 'title'; if (view.title) moveCamera(dt, 9, G.L.d * 0.5, G.L); else moveCamera(dt, H.x, H.z, G.L);
}

/* ================= screens ================= */
function quiet() { G.open?.(); $('hud').hidden = true; stopMusic(); for (const p of [...G.problems]) { p.mark.remove(); p.slip.remove(); } G.problems = []; }
function title() {
  G.mode = 'title'; quiet(); loadOffice(G.L); today(); const s = loadSave();
  panel(el('div', { id: 'title' }, el('h1', { innerHTML: 'Senior<br>Moment' }), el('p', { className: 'sub', textContent: 'You woke up in a goat. The goat has a job. Do not let them find out.' }), btn(s ? 'Play from the start' : 'Play', () => { unlock(); closePanel(); G.mode = 'cine'; Cine.intro(() => brainThen(() => { Object.assign(G, { day: 0, sus: 10, mem: {}, total: 0, phoneLog: [] }); nextDay(); })); }),
    s ? btn(`Continue from day ${s.day}`, () => { unlock(); Object.assign(G, { day: s.day - 1, sus: s.sus, mem: s.mem, total: s.total || 0, phoneLog: [] }); brainThen(() => nextDay()); }, 'alt') : null, el('div', { className: 'row' }, btn('ChampakGPT', () => { unlock(); keyScreen(title); }, 'alt'), btn('Build office', () => { unlock(); build(); }, 'alt'))), false);
}
const probe = async () => { if (/itch\.(io|zone)$/.test(location.hostname)) return {}; const get = u => fetch(u, { signal: AbortSignal.timeout(2000) }).then(r => (r.ok ? r : null)).catch(() => null), [g, o] = await Promise.all([get('gemini'), get('ollama/api/tags')]); let models = []; try { models = (await o.json()).models.map(m => m.name); } catch {} return { gemini: !!g, models }; };
async function brainThen(go) { if (AI.brain.provider || G.noKey) return go(); const p = await found; if (p.gemini) { AI.connect('dev'); return go(); } keyScreen(go); }
function keyScreen(go) {
  G.mode = 'card'; const key = el('input', { type: 'password', placeholder: 'Paste an API key', autocomplete: 'off', spellcheck: false }), model = el('input', { placeholder: 'Model' }), hint = 'Works with Gemini, Claude and OpenRouter keys. It goes straight to them, is never saved, and playing uses your credit.', msg = el('p', { className: 'note', textContent: hint });
  key.oninput = () => { const p = AI.detect(key.value); model.value = p ? AI.PROVIDERS[p].model : ''; msg.className = 'note'; msg.textContent = p ? `That is a ${AI.PROVIDERS[p].label} key.` : key.value ? 'Not a key I recognise yet.' : hint; };
  const lock = v => document.querySelectorAll('.card .btn').forEach(b => { b.disabled = v; });
  const tryIt = async (p, k, m) => { lock(true); msg.className = 'note'; msg.textContent = 'Waking ChampakGPT...'; AI.connect(p, k, m); try { const r = await AI.testBrain(); if (!msg.isConnected) return; G.phoneLog = [{ t: AI.clean(r.say, 120) || 'Hello.' }]; go(); } catch { if (!msg.isConnected) return; msg.className = 'err'; msg.textContent = AI.brain.lastError + ' Try again, or play without a key.'; AI.connect(null); lock(false); } };
  const local = el('div');
  panel(el('div', { className: 'card' }, el('h2', { textContent: 'ChampakGPT setup' }), el('p', { textContent: 'The flower god forgot to pay for it. With a key, everyone can answer anything you type and remembers it. Without one, the story still works with written lines.' }), key, model, msg,
    btn('Wake it up', () => { const p = AI.detect(key.value); if (!p) { msg.className = 'err'; msg.textContent = 'Paste a key first, or play without one.'; return; } tryIt(p, key.value, model.value); }), local, btn('Play without a key', () => { AI.connect(null); G.noKey = true; go(); }, 'alt')));
  found.then(p => { if (p.gemini) local.append(btn('Use the dev server key', () => tryIt('dev', '', ''), 'alt')); (p.models || []).slice(0, 2).forEach(m => local.append(btn(`Use local ${m} (slow)`, () => tryIt('ollama', '', m), 'alt'))); });
}
function nextDay() {
  G.day++; G.quota = G.day === 1 ? 2 : G.day < 4 ? 3 : 4; quiet(); loadOffice(G.L); Object.assign(G, { mode: 'card', made: 0, solved: 0 }); save(); const [n, txt] = Story.DAYS[Math.min(G.day, Story.DAYS.length) - 1], touchy = document.body.classList.contains('touch');
  panel(el('div', { className: 'card' }, el('h2', { textContent: n === 'Another day' ? `Day ${G.day}` : n }), el('p', { textContent: txt }), G.day === 1 ? el('p', { textContent: `When someone is stuck, look at their screen, ask ChampakGPT, and pass the advice on. Wrong advice and strange talk raise suspicion. Take your time. ${touchy ? 'Left thumb walks, right thumb acts.' : 'WASD walks, E or click acts, Q opens your phone.'}` }) : null, btn(G.day === 1 ? 'Be Gopal' : 'Go to work', () => { closePanel(); Object.assign(G, { mode: 'play', spawn: 1.5, gossipT: 3 }); $('hud').hidden = false; $('home').hidden = true; lastTarget = 0; susBar(); today(); startMusic(); sfx.bell(); })));
}
function endDay() {
  G.mode = 'end'; quiet(); sfx.bell(); G.sus = Math.max(5, G.sus - 12); save();
  panel(el('div', { className: 'card' }, el('div', { className: 'stamp', textContent: 'Not cooked' }), el('h2', { textContent: `Day ${G.day} survived` }), el('p', { textContent: G.sus < 30 ? 'They waved goodbye to Gopal. You waved back.' : G.sus < 60 ? 'Somebody watched you all the way to the gate.' : 'You could hear them sharpening the ladle.' }),
    el('div', { className: 'stats' }, ...[['Fixed today', G.solved], ['Fixed in total', G.total], ['Suspicion', Math.round(G.sus) + '%']].flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })])), btn('Sleep', () => nextDay()), btn('Title screen', () => { G.day++; save(); title(); }, 'alt')));
}
function caught() {
  quiet(); G.mode = 'cine'; Cine.cooked(() => { G.mode = 'end'; panel(el('div', { className: 'card' }, el('div', { className: 'stamp', textContent: 'Cooked' }), el('h2', { textContent: 'They found out.' }), el('p', { textContent: `You were Gopal for ${G.day} ${G.day === 1 ? 'day' : 'days'} and fixed ${G.total} ${G.total === 1 ? 'thing' : 'things'}. The flower god says you may try this morning again.` }), btn('Wake up again', () => { G.day--; G.sus = 25; nextDay(); }), btn('Title screen', title, 'alt'))); });
}
function pause() {
  if (!playing() || G.open) return; G.mode = 'pause'; stopMusic(); keys.clear(); lift(); const back = () => { closePanel(); G.open = null; G.mode = 'play'; startMusic(); }; G.open = back;
  const m = btn(sound.muted ? 'Sound on' : 'Sound off', () => { mute(!sound.muted); m.textContent = sound.muted ? 'Sound on' : 'Sound off'; }, 'alt'); panel(el('div', { className: 'card' }, el('h2', { textContent: 'Tea break' }), el('p', { textContent: 'Three sugars, remember.' }), btn('Back to it', back), m, btn('Title screen', () => { G.open = null; title(); }, 'alt')));
}
function build() { G.mode = 'edit'; closePanel(); actors.visible = ring.visible = false; openBuilder(G.L, G.original, thumbs, L => { actors.visible = true; if (L) G.L = L; title(); }); }

/* ================= boot ================= */
const found = probe();
G.original = await (await fetch('data/office.json')).json();
let mineL = null; try { mineL = JSON.parse(localStorage.getItem('senior-moment-office')); } catch {}
G.L = mineL && validLayout(mineL) && !check(mineL) ? copy(mineL) : copy(G.original);
title(); view.title = true; moveCamera(9, 9, G.L.d * 0.5, G.L); requestAnimationFrame(frame);
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.DEV = { G, H, C, Cine, AI, Story, act, tick, options, spawnProblem, suspect, openDesk, openTalk, startChat, renderer, get staff() { return staff; }, get target() { return target; }, get held() { return held; } };
