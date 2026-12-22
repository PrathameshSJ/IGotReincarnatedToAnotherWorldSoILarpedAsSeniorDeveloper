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
import { P, has, reset, refill, hud, bagHud, folder } from './skills.js';
import { BOND, QUIRK, TRIPS, PAGES, TITLE, SKILLS } from './lore.js';
import { M, darts, meeting, chai } from './missions.js';
import * as Ink from './ink.js';
import * as Poster from './poster.js';
import { openBuilder, validLayout, copy, check } from './builder.js';

$('stage').append(renderer.domElement);
const fit = () => { resize(); const v = window.visualViewport; document.documentElement.style.setProperty('--vh', (v ? v.height : innerHeight) + 'px'); rest(); };
const touch = () => document.body.classList.add('touch'); if (coarse) touch();
$('phoneIcon').innerHTML = icon('phone'); $('susEye').innerHTML = icon('eye');

/* ================= state ================= */
const SAVE = 'larp-save-1';
const G = { mode: 'title', L: null, original: null, props: [], grid: null, day: 0, quota: 2, made: 0, solved: 0, sus: 10, problems: [], mem: {}, phoneLog: [], spawn: 0, gossipT: 5, open: null, total: 0, offers: [], tpp: null, tripT: 6, quirkT: 5, blind: 0, slip: 0, slipT: 0, meet: 0 };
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
function save() { try { localStorage.setItem(SAVE, JSON.stringify({ day: G.day, sus: Math.round(G.sus), mem: G.mem, total: G.total, phone: G.phoneLog.slice(-80), P: { ...P } })); } catch {} }
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s && s.day > 0 && s.mem) return s; } catch {} return null; }

function loadOffice(L) {
  G.L = L; G.grid = buildGrid(L); G.props = buildOffice(L); actors.clear(); staff = []; $('marks').replaceChildren(); goals = [];
  const desks = L.items.filter(i => i.t === 'desk'), left = NAMES.filter(n => n !== 'Bhola' && !desks.some(d => d.who === n)), taken = new Set();
  desks.forEach(it => { const who = it.who && !taken.has(it.who) ? it.who : left.shift(); if (!who) return; taken.add(who);
    const g = makeAnimal(who), [cx, cz] = centre(it), a = -it.r * Math.PI / 2, x = cx - Math.sin(a) * 0.4, z = cz - Math.cos(a) * 0.4; g.userData.mood = 'typing'; g.position.set(x, 0.05, z); g.rotation.y = a; actors.add(g);
    staff.push({ name: who, desk: true, idle: 'typing', it, g, x, z, seat: { x, z, a }, face: a, out: null, path: null, state: 'sit', chat: null, problem: null, happy: 0, rest: 0 });
  });
  const cart = L.items.find(i => i.t === 'bucket'); if (cart) { const free = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => [cart.x + a, cart.z + b]).find(([x, z]) => G.grid[z]?.[x] === 0) || [cart.x, cart.z], g = makeAnimal('Bhola'), x = free[0] + 0.5, z = free[1] + 0.5; actors.add(g); staff.push({ name: 'Bhola', desk: false, idle: 'mop', it: cart, g, x, z, seat: { x, z, a: 0 }, face: 0, out: null, path: null, state: 'sit', chat: null, problem: null, happy: 0, rest: 0 }); }
  G.puddles = L.items.filter(i => i.t === 'puddle'); L.items.filter(i => i.t === 'page').forEach((it, i) => { if (P.pages.includes(i)) { const q = G.props.find(p => p.it === it); if (q) q.mesh.visible = false; } });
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
  if (!e.repeat && playing() && !G.open) { if (k === 'e' || k === ' ' || k === 'enter') { e.preventDefault(); act(); } else if (k === 'q') openPhone(); else if (k === 't') openFolder(); else if ('123'.includes(k)) { const id = Object.keys(P.bag).filter(x => P.bag[x] > 0)[k - 1]; if (id) useItem(id); } else if (k === 'escape' || k === 'p') pause(); }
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
$('act').addEventListener('touchstart', e => e.preventDefault(), { passive: false }); $('act').addEventListener('pointerdown', e => { e.preventDefault(); if (e.pointerType === 'touch') touch(); act(); }); $('phoneBtn').addEventListener('click', () => openPhone()); $('treeBtn').addEventListener('click', () => openFolder()); $('treeIcon').innerHTML = $('scoreIcon').innerHTML = icon('star'); $('pause').onclick = () => pause(); $('home').onclick = () => endDay();
$('cine').addEventListener('click', e => { unlock(); if (e.target.id === 'cineSkip') Cine.skip(); else Cine.advance(); });
addEventListener('resize', fit); window.visualViewport?.addEventListener('resize', fit); fit();

/* ================= suspicion ================= */
function award(n, why, sp = 0) { P.score += n; P.sp += sp; P.best = Math.max(P.best, P.score); hud(); if (G.tpp || M.scene) return toast(`+${n} ${why}`); const [x, y] = project(H.x, 1.9, H.z); floatText(`+${n} ${why}${sp ? `, ${sp} skill ${sp === 1 ? 'point' : 'points'}` : ''}`, Math.max(130, Math.min(innerWidth - 130, x)), Math.max(150, y)); }
function suspect(n, who) {
  if (!n) return; if (n > 0 && G.blind > 0) return; if (n > 0 && has('charm')) n *= 0.7; if (n < 0 && who && has('listen')) n *= 2; if (n >= 7 && has('mates') && !G.forgiven) { G.forgiven = true; toast('Your mates let that one slide'); return; } G.sus = Math.max(0, Math.min(100, G.sus + n)); if (n >= 3) { $('sus').classList.remove('hit'); void $('sus').offsetWidth; $('sus').classList.add('hit'); }
  if (who && n >= 8) keep(mem(who).notes, 'Gopal said something odd on day ' + G.day, 10); susBar(); if (G.sus >= 100 && playing()) { G.mode = 'caught'; setTimeout(caught, 1500); }
}
function susBar() { const b = $('sus'); b.querySelector('i').style.transform = `scaleX(${G.sus / 100})`; b.classList.toggle('mid', G.sus >= 45); b.classList.toggle('high', G.sus >= 75); const v = document.querySelector('#view .sus i'); if (v) { v.style.transform = `scaleX(${G.sus / 100})`; v.closest('.sus').classList.toggle('high', G.sus >= 75); } }

/* ================= problems ================= */
function spawnProblem(force) {
  const free = staff.filter(s => s.desk && !s.problem && s.state === 'sit' && s.happy <= 0 && !s.chat); if (!free.length) return null;
  const s = Story.pick(free, 'who'), d = Story.rollDifficulty(G.day), def = force || (G.made > 0 && Math.random() < 0.13 ? Story.pick(Story.CHECKS, 'chk') : Story.writtenProblem(d));
  const p = { who: s.name, s, def, check: !!def.check, step: def, lines: [...def.code], state: 'open', clue: false, asked: false, log: [] }; s.problem = p; s.g.userData.mood = 'panic'; G.problems.push(p); G.made++; sfx.scan();
  p.mark = el('div', { className: 'mark new' }, el('div', { className: 'b', innerHTML: icon('bang') })); $('marks').append(p.mark);
  p.slip = el('div', { className: 'slip' }, el('img', { src: faces[s.name], alt: '' }), el('span', { className: 'do', innerHTML: icon('bang') }), el('b', { textContent: s.name })); $('slips').append(p.slip); return p;
}
function badge(p) { const ic = icon(p.def.errand); p.slip.querySelector('.do').innerHTML = ic; p.mark.querySelector('.b').innerHTML = ic; p.mark.classList.remove('new'); p.slip.classList.add('known'); }
function done(p) {
  p.state = 'done'; p.mark.remove(); p.slip.remove(); G.problems.splice(G.problems.indexOf(p), 1); p.s.problem = null; p.s.happy = 3; p.s.g.userData.mood = 'happy'; G.solved++; G.total++; award(Math.round((p.check ? 120 : p.def.d * 100) * (has('zen') ? 1.5 : 1)), p.check ? 'Passed the check' : 'Fixed', p.def.d === 3 ? 2 : 1); if (Math.random() < 0.6 || G.solved === 1) Ink.cutin(p.who, ['SAVED!', 'GENIUS GOAT!', 'IT WORKS?!', 'SUGOI!'][(Math.random() * 4) | 0], 'ok', ['#f3bd3f', '#ff8f6b', '#7cc4a4'][G.solved % 3]); suspect(-(p.check ? 8 : 6 + p.def.d * 3)); keep(mem(p.who).fixed, p.def.file, 4); mem(p.who).log.push({ t: p.def.thanks }); sfx.fixed(); bubble(p.s, p.def.thanks, 5); today(); G.spawn = 5;
  if (G.solved === 1 && !G.met) G.meet = 6;
  if (G.solved >= G.quota) { toast('That is everything for today'); $('home').hidden = false; }
}
function today() { $('today').textContent = G.solved >= G.quota ? (innerWidth < 600 ? 'All done!' : 'All done. Chat, or go home.') : `Fixed ${G.solved} of ${G.quota}`; const k = G.solved / G.quota; sun.color.set('#ffe9c4').lerp(new THREE.Color('#ff9f5c'), k * 0.75); sun.intensity = 2.1 - k * 0.5; hemi.intensity = 1.75 - k * 0.45; }

/* ================= views: desk, conversation, phone ================= */
function openView(cls, ...kids) {
  keys.clear(); lift(); const v = $('view'); v.className = cls; v.replaceChildren(...kids); v.hidden = false; $('hud').classList.add('away'); $('marks').classList.add('away');
  G.open = () => { v.hidden = true; v.replaceChildren(); $('hud').classList.remove('away'); $('marks').classList.remove('away'); view.focus = null; G.open = null; document.activeElement?.blur?.(); staff.forEach(s => { s.held = false; }); save(); }; return v;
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
  N = coworker(s, mem(s.name), p, { suspect, score: award, clue: () => { F.menu(); }, solved: async () => {
    side('npc'); p.state = 'typing'; const me = G.open; await I.fix(); const here = () => G.open === me && me;
    if (p.step.then) { p.step = p.step.then; Object.assign(p, { state: 'open', clue: false, asked: false, bluffed: false, doubted: false, opts: null }); I.redraw(); I.out('err', p.step.err); sfx.nope(); if (here()) { N.speak(p.step.say); N.menu(); F.menu(); } return; }
    I.out('ok', p.check ? 'Answer accepted. Bell stays quiet.' : 'Works!'); I.redraw();
    if (p.def.errand) { p.state = 'errand'; badge(p); if (here()) { N.speak(p.def.ask); F.menu(); N.menu(); N.root.querySelector('.chips').replaceChildren(el('button', { className: 'tell', textContent: Story.STATION[p.def.errand].todo, onclick: () => G.open?.() })); } }
    else { if (here()) { N.speak(p.def.thanks); mem(s.name).log.pop(); await new Promise(r => setTimeout(r, 2600)); if (here()) G.open(); } done(p); }
  } });
  F = champak(G.phoneLog, p, { next: advice, context, asked: () => N.menu(), tell: (t, ok) => { side('npc'); N.advise(t, ok); } });
  openView('desk', el('div', { className: 'left' }, I.root), el('div', { className: 'right' }, tabs, phoneFrame(F), el('div', { className: 'npc' }, avatar(faces[s.name], s.name), N.root)), el('div', { className: 'top' }, meter(), leave('Step back'))); side('phone');
}
function openTalk(s) {
  s.held = true; endChat(s); s.face = Math.atan2(H.x - s.x, H.z - s.z); H.face = Math.atan2(s.x - H.x, s.z - H.z); s.g.userData.mood = 'ok'; view.focus = { x: (s.x + H.x) / 2, z: (s.z + H.z) / 2 };
  const N = coworker(s, mem(s.name), null, { suspect, score: award }), F = champak(G.phoneLog, null, { next: advice, context: () => context() + ` The user is talking to ${s.name}. Latest line from ${s.name}: ${[...mem(s.name).log].reverse().find(h => !h.me)?.t || ''}` }), ph = phoneFrame(F); ph.hidden = true;
  openView('talk', ph, el('div', { className: 'npc' }, avatar(faces[s.name], s.name), N.root), el('div', { className: 'top' }, meter(), el('button', { className: 'leave', textContent: 'Phone', onclick: () => { ph.hidden = !ph.hidden; sfx.pop(); } }), leave('Goodbye')));
  const shut = G.open; G.open = () => { shut(); s.g.userData.mood = 'typing'; if (s.state === 'sit') s.face = s.seat.a; save(); };
}
function openPhone() { if (!playing() || G.open) return; const F = champak(G.phoneLog, null, { next: advice, context }); openView('solo', phoneFrame(F), el('div', { className: 'top' }, leave('Put away'))); sfx.pop(); }

/* ================= coworkers live their own lives ================= */
function bubble(s, t, sec = 3.4) { s.bub?.remove(); const b = s.bub = el('div', { className: 'chatter', textContent: t }); $('marks').append(b); s.bubT = sec; s.g.userData.talking = Math.min(2.4, t.length * 0.05); const near = Math.hypot(s.x - H.x, s.z - H.z); if (near < 6 && !G.open) [...t].slice(0, 14).forEach((c, i) => setTimeout(() => sfx.babble(c, CAST[s.name].pitch), i * 60)); }
function endChat(s) { const c = s.chat; if (!c) return; for (const x of [c.a, c.b]) { x.chat = null; x.rest = 12; if (x.state === 'chat') x.state = x.out ? 'back' : 'sit'; if (x.state === 'back') x.path = [...x.out].reverse(); if (x.state === 'sit') { x.face = x.seat.a; if (!x.problem) x.g.userData.mood = x.idle; } } }
function trip(s, to, say) {
  const it = to || Story.pick(G.L.items.filter(i => s.name === 'Bhola' ? i.t === 'puddle' : TRIPS[i.t]), 'to'); if (!it) return; const p = pathTo(G.L, G.grid, s.x, s.z, it); if (!p?.length) return;
  const e = p[p.length - 1]; p[p.length - 1] = [e[0] + (Math.random() - 0.5) * 0.4, e[1] + (Math.random() - 0.5) * 0.4]; s.path = p; s.out = [[s.seat.x, s.seat.z], ...p]; s.state = 'trip'; s.dwell = 1; s.g.userData.mood = 'ok'; s.say = say || (s.name === 'Bhola' ? Story.pick(['Still wet.', 'Since 2011.', 'Mind the floor.'], 'bh') : Story.pick(TRIPS[it.t], 'ts'));
}
function quirk(s) {
  bubble(s, Story.pick(QUIRK[s.name], 'q' + s.name)); if (s.name === 'Biscuit') { s.g.userData.mood = 'sleep'; setTimeout(() => { if (!s.problem && s.state === 'sit') s.g.userData.mood = s.idle; }, 6000); }
  if (s.name === 'Kevin Jr') staff.filter(o => o !== s && o.state === 'sit' && !o.problem && !o.chat && Math.hypot(o.x - s.x, o.z - s.z) < 5).forEach(o => { o.g.userData.mood = 'panic'; setTimeout(() => { if (!o.problem && o.state === 'sit') o.g.userData.mood = o.idle; }, 1500); });
}
async function startChat() {
  const free = staff.filter(s => s.state === 'sit' && !s.problem && !s.chat && !s.held && s.rest <= 0 && s.happy <= 0); if (free.length < 2 || staff.filter(s => s.chat).length >= 4) return;
  const a = Story.pick(free, 'ga'), b = free.filter(s => s !== a).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[(Math.random() * Math.min(3, free.length - 1)) | 0], c = { a, b, i: 0, t: 0, lines: null }; a.chat = b.chat = c;
  if (Math.hypot(a.x - b.x, a.z - b.z) > 2.6 || Math.random() < 0.5) { const p = pathTo(G.L, G.grid, a.x, a.z, b.it); if (p) { a.path = p; a.out = [[a.seat.x, a.seat.z], ...p]; a.state = 'go'; a.g.userData.mood = 'ok'; } }
  if (a.state === 'sit') a.state = b.state = 'chat'; else b.state = 'chat';
  let l = null; if (AI.online() && Math.random() < 0.5) l = await AI.gossip(a.name, b.name, mem(a.name), mem(b.name)).catch(() => null);
  if (!l) l = Story.pick(G.sus > 50 && Math.random() < 0.4 ? Story.GOSSIP.filter(g => /Gopal|signs|Kevin|bell/.test(g[0])) : Story.GOSSIP, 'gos'); c.lines = l.slice(1); c.topic = l[0];
}
function stepStaff(dt) {
  if (playing() && !G.open) {
    G.tripT -= dt; if (G.tripT <= 0) { G.tripT = 7 + Math.random() * 7; const f = staff.filter(s => s.state === 'sit' && !s.problem && !s.chat && !s.held && s.rest <= 0); if (f.length && staff.filter(s => s.state === 'trip').length < 4) trip(Math.random() < 0.35 && f.some(s => s.name === 'Bhola') ? f.find(s => s.name === 'Bhola') : Story.pick(f, 'tr')); }
    G.quirkT -= dt; if (G.quirkT <= 0) { G.quirkT = 5 + Math.random() * 6; const f = staff.filter(s => s.state === 'sit' && !s.problem && !s.chat && !s.held && !s.bub && Math.hypot(s.x - H.x, s.z - H.z) < 9); if (f.length) quirk(Story.pick(f, 'qk')); }
  }
  G.gossipT -= dt; if (G.gossipT <= 0) { G.gossipT = 9 + Math.random() * 7; startChat(); }
  for (const s of staff) {
    let sp = 0; s.rest -= dt; const u = s.g.userData;
    if (s.happy > 0 && (s.happy -= dt) <= 0 && !s.problem) u.mood = s.idle;
    if (s.path && !s.held) {
      if (s.path.length) { const [tx, tz] = s.path[0], dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz), v = 1.7 * dt; sp = 1.7; if (d <= v) { s.x = tx; s.z = tz; s.path.shift(); } else { s.x += dx / d * v; s.z += dz / d * v; s.face = Math.atan2(dx, dz); } }
      else { s.path = null; if (s.state === 'go') s.state = 'chat'; else if (s.state === 'trip') { s.dwell = 3 + Math.random() * 4; bubble(s, s.say); u.mood = s.name === 'Bhola' ? 'mop' : 'ok'; } else { s.state = 'sit'; s.out = null; s.face = s.seat.a; if (!s.problem) u.mood = s.idle; } }
    }
    if (s.state === 'trip' && !s.path && !s.held && (s.dwell -= dt) <= 0) { s.state = 'back'; s.path = [...s.out].reverse(); u.mood = 'ok'; }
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
  const out = [], near = t => G.L.items.find(i => i.t === t && rectDist(i, H.x, H.z) < 0.9);
  if (G.tpp) return rectDist(G.tpp.to.it, H.x, H.z) < 0.95 ? [{ s: G.tpp.to, d: 0, r: 0, verb: 'Serve the chai', ic: 'coffee', go: () => G.tpp.end(true) }] : [];
  const dt = near('darts'), cf = near('coffee'); if (dt) out.push({ it: dt, d: 0, r: G.offers.includes('darts') ? 0.4 : 5, verb: 'Play darts', ic: 'dart', go: playDarts }); if (cf && G.offers.includes('chai') && !held) out.push({ it: cf, d: 0, r: 0.6, verb: 'Take the boss his chai', ic: 'coffee', go: playChai });
  G.L.items.filter(i => i.t === 'page').forEach((it, i) => { if (!P.pages.includes(i) && rectDist(it, H.x, H.z) < 0.6) out.push({ it, d: 0, r: 0.55, verb: 'Read the page', ic: 'page', go: () => readPage(i, it) }); });
  for (const s of staff) {
    const home = s.state === 'sit' || !s.out, d = home ? rectDist(s.it, H.x, H.z) : Math.hypot(s.x - H.x, s.z - H.z) - 0.5; if (d > 0.95) continue; const p = s.problem;
    if (p?.state === 'errand' && Story.STATION[p.def.errand].carry && held === p.def.errand) out.push({ s, d, r: 0, verb: 'Hand it over', ic: 'give', go: () => { carry(null); done(p); } });
    else if (p && p.state !== 'done') out.push({ s, d, r: 1, verb: 'Look at screen', ic: 'screen', go: () => openDesk(s) });
    else out.push({ s, d, r: 3, verb: 'Talk', ic: 'talk', go: () => openTalk(s) });
  }
  for (const it of G.L.items) {
    const K = PIECES[it.t]; if (!K.station) continue; const d = rectDist(it, H.x, H.z); if (d > 0.8) continue; const want = G.problems.find(p => p.state === 'errand' && p.def.errand === K.station);
    if (K.mash) { if (want) out.push({ it, d, r: 0.5, verb: K.verb, ic: K.station, go: () => { want.hits = (want.hits || 0) + 1; sfx.whack(); squash(it); view.shake = 0.4; if (want.hits >= (has('whack') ? 1 : K.mash)) done(want); else { const [x, z] = centre(it), [px, py] = project(x, 1.8, z); floatText(K.station === 'printer' ? 'Bonk!' : 'Beep...', px, py); } } }); }
    else if (held !== K.station) out.push({ it, d, r: want ? 0.5 : 6, verb: K.verb, ic: K.station, go: () => { carry(K.station); sfx.grab(); squash(it); } });
  }
  return out.sort((a, b) => a.r - b.r || a.d - b.d);
}
function act() { if (!playing() || G.open) return; unlock(); if (target) target.go(); }

let goals = [];
function marks() {
  const W = innerWidth, Hh = innerHeight;
  const put = (m, x, y, z) => { const [a, b] = project(x, y, z), cx = Math.max(38, Math.min(W - 38, a)); let cy = Math.max(Hh < 480 ? 96 : 150, Math.min(Hh - 50, b)); if (cx > W - 190) cy = Math.min(Hh - 170, cy); m.classList.toggle('off', cx !== a || Math.abs(cy - b) > 30); m.style.transform = `translate(${cx}px,${cy}px)`; };
  for (const p of G.problems) put(p.mark, p.s.x, 1.85, p.s.z);
  const need = new Set(G.problems.filter(p => p.state === 'errand' && held !== p.def.errand).map(p => p.def.errand)), offer = i => !G.tpp && ((i.t === 'darts' && G.offers.includes('darts')) || (i.t === 'coffee' && G.offers.includes('chai'))), want = G.tpp ? [G.tpp.to.it] : G.L.items.filter(i => need.has(PIECES[i.t].station) || offer(i));
  goals = goals.filter(g => { if (want.includes(g.it)) return true; g.m.remove(); return false; });
  for (const it of want) if (!goals.some(g => g.it === it)) { const m = el('div', { className: 'mark goal' + (offer(it) ? ' quest' : '') }, el('div', { className: 'b', innerHTML: icon(offer(it) ? (it.t === 'darts' ? 'dart' : 'coffee') : 'walk') })); $('marks').append(m); goals.push({ it, m }); }
  for (const g of goals) { const [x, z] = centre(g.it); put(g.m, x, 1.9, z); }
  if (target?.verb !== lastTarget) { lastTarget = target?.verb; $('act').classList.toggle('idle', !target); $('actText').textContent = target ? target.verb : 'Walk'; $('actIcon').innerHTML = icon(target ? target.ic : 'walk'); }
}

/* ================= loop ================= */
function turnTo(o, a, dt) { let d = a - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * (1 - Math.exp(-9 * dt)); }
let stepT = 0;
function stepHero(dt) {
  let x = stick.dx, z = stick.dz; const on = (...k) => k.some(v => keys.has(v)); if (playing() && !G.open) { x += on('d', 'arrowright') - on('a', 'arrowleft'); z += on('s', 'arrowdown') - on('w', 'arrowup'); } else x = z = 0;
  if (G.tpp) { const f = [Math.sin(G.tpp.yaw), Math.cos(G.tpp.yaw)], a = -z, b = x; x = f[0] * a - f[1] * b; z = f[1] * a + f[0] * b; G.back = a < -0.3; }
  const top = (has('hooves') ? 4.9 : 3.9) * (G.tpp ? 0.72 : 1), m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; } if (G.slip > 0) { G.slip -= dt; x = H.vx / top; z = H.vz / top; hero.rotation.y += dt * 16; } G.slipT -= dt;
  if (playing() && !has('grip') && G.slipT <= 0 && Math.hypot(H.vx, H.vz) > 2.2 && G.puddles?.some(p => Math.hypot(p.x + 0.5 - H.x, p.z + 0.5 - H.z) < 0.42)) { G.slip = 0.55; G.slipT = 6; H.vx *= 1.5; H.vz *= 1.5; sfx.slip(); G.tpp?.slip(); Ink.cutin('hero', 'WET SINCE 2011!', 'shock', '#8ecad0'); }
  const k = 1 - Math.exp(-10 * dt); H.vx += (x * top - H.vx) * k; H.vz += (z * top - H.vz) * k; H.x += H.vx * dt; H.z += H.vz * dt;
  const R = 0.3, L = G.L; H.x = Math.max(R, Math.min(L.w - R, H.x)); H.z = Math.max(R, Math.min(L.d - R, H.z));
  for (let i = 0; i < 2; i++) for (let cz = Math.floor(H.z - R); cz <= Math.floor(H.z + R); cz++) for (let cx = Math.floor(H.x - R); cx <= Math.floor(H.x + R); cx++) {
    if (!G.grid[cz]?.[cx]) continue; const nx = Math.max(cx, Math.min(cx + 1, H.x)), nz = Math.max(cz, Math.min(cz + 1, H.z)), dx = H.x - nx, dz = H.z - nz, d = Math.hypot(dx, dz);
    if (d > 0 && d < R) { H.x = nx + dx / d * R; H.z = nz + dz / d * R; } else if (d === 0) { const e = [[H.x - cx, -1, 0], [cx + 1 - H.x, 1, 0], [H.z - cz, 0, -1], [cz + 1 - H.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; H.x += e[1] * (e[0] + R); H.z += e[2] * (e[0] + R); }
  }
  const sp = Math.hypot(H.vx, H.vz); if (m > 0.1) H.face = Math.atan2(x, z); if (sp > 1.5) { stepT += dt * sp; if (stepT > 1.4) { stepT = 0; sfx.step(); } }
  hero.position.set(H.x, 0, H.z); if (G.slip <= 0) turnTo(hero, H.face, dt); hero.userData.tick(dt, sp);
}
let then = performance.now();
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, Math.max(0, (now - then) / 1000)); then = now; if (Cine.cine.on) { Cine.update(dt, innerWidth / innerHeight); renderer.render(Cine.cine.scene, Cine.cine.cam); return; } if (G.mode === 'title') { Poster.step(dt, innerWidth / innerHeight); renderer.render(Poster.scene, Poster.cam); return; } if (M.scene) { M.step(dt, innerWidth / innerHeight); if (M.scene) renderer.render(M.scene, M.cam); return; } tick(dt); renderer.render(scene, camera); }
function tick(dt) {
  if (!G.L) return; const run = playing();
  if (!['edit', 'pause'].includes(G.mode)) {
    stepHero(dt); stepStaff(dt);
    if (run) {
      if (!G.open) { G.blind = Math.max(0, G.blind - dt); G.tpp?.step(dt); if (G.meet > 0 && !G.tpp && !Ink.busy() && !held && (G.meet -= dt) <= 0) callMeeting(); if (!G.tpp) G.spawn -= dt; if (G.spawn <= 0 && G.made < G.quota && G.problems.length < 2) { spawnProblem(); G.spawn = 14; } if (G.problems.some(p => p.state === 'open') && G.sus < 55) { G.sus = Math.min(55, G.sus + dt * 0.08); susBar(); } }
      target = options()[0] || null; marks();
    } else target = null;
    ring.visible = run && !!target && !G.open; if (target) { const home = target.it || (target.s.state === 'sit' || !target.s.out ? target.s.it : null), [x, z] = home ? centre(home) : [target.s.x, target.s.z], [w, d] = home ? size(home) : [1, 1], q = 1 + Math.sin(performance.now() / 300) * 0.03; ring.position.set(x, 0.05, z); ring.scale.set(w * 0.68 * q, d * 0.68 * q + 0.12, 1); }
    for (const [m, t] of squashes) { const n = t - dt; if (n <= 0) { m.scale.set(1, 1, 1); squashes.delete(m); } else { squashes.set(m, n); const q = Math.sin(n * 25) * 0.16 * n * 4; m.scale.set(1 + q, 1 - q, 1 + q); } }
  }
  view.title = G.mode === 'title'; if (view.title) moveCamera(dt, 13, 9, G.L); else moveCamera(dt, H.x, H.z, G.L);
}

/* ================= screens ================= */
function quiet() { G.tpp?.end(null); G.open?.(); $('hud').hidden = true; stopMusic(); for (const p of [...G.problems]) { p.mark.remove(); p.slip.remove(); } G.problems = []; }
function title() {
  G.mode = 'title'; document.body.classList.add('attitle'); quiet(); loadOffice(G.L); today(); const s = loadSave();
  panel(el('div', { className: 'posterpage' }, el('i', { id: 'jp', textContent: '転生したらヤギのシニアエンジニアだった件' }), el('div', { id: 'title' }, el('h1', { ariaLabel: TITLE, innerHTML: '<small>That time I got</small>Reincarnated<small>into another world so I</small><em>LARPed</em> <span>as a</span> Senior Developer<small>and helped all my mates</small>' }), btn(s ? 'Play from the start' : 'Play', () => { unlock(); brainThen(() => { closePanel(); G.mode = 'cine'; Cine.intro(() => { reset(); Object.assign(G, { day: 0, sus: 10, mem: {}, total: 0, phoneLog: G.fresh ? [G.fresh] : [] }); nextDay(); }); }); }),
    s ? btn(`Continue from day ${s.day}`, () => { unlock(); Object.assign(G, { day: s.day - 1, sus: s.sus, mem: s.mem, total: s.total || 0, phoneLog: s.phone || [] }); Object.assign(P, s.P || {}); brainThen(() => nextDay()); }, 'alt') : null, el('div', { className: 'row' }, btn('ChampakGPT', () => { unlock(); keyScreen(title); }, 'alt'), btn('Build office', () => { unlock(); build(); }, 'alt')))), false);
}
const probe = async () => { if (!/^(localhost|127\.|10\.|192\.168\.|172\.)/.test(location.hostname)) return {}; const get = u => fetch(u, { signal: AbortSignal.timeout(2000) }).then(r => (r.ok ? r : null)).catch(() => null), [g, o] = await Promise.all([get('gemini'), get('ollama/api/tags')]); let models = []; try { models = (await o.json()).models.map(m => m.name); } catch {} return { gemini: !!g, models }; };
const brainThen = go => (AI.brain.provider ? go() : keyScreen(go));
function keyScreen(go) {
  G.mode = 'card'; G.noKey = false; const F = (label, input) => el('label', { className: 'field' }, el('span', { textContent: label }), input);
  const server = el('select', {}, ...['gemini', 'claude', 'openrouter', 'custom'].map(p => el('option', { value: p, textContent: AI.PROVIDERS[p].label }))), url = el('input', { placeholder: 'http://localhost:11434', autocomplete: 'off', spellcheck: false }), key = el('input', { type: 'password', placeholder: 'Paste your API key', autocomplete: 'off', spellcheck: false }), model = el('input', { value: AI.PROVIDERS.gemini.model, autocomplete: 'off', spellcheck: false }), msg = el('p', { className: 'note' }), urlRow = F('Address', url);
  const own = () => server.value === 'custom', hint = () => { msg.className = 'note'; msg.textContent = own() ? 'Any server that speaks the OpenAI format, like Ollama or LM Studio. It must allow requests from this page.' : 'The key goes straight to the server you pick and is never saved. Playing uses your credit.'; };
  const pickServer = () => { urlRow.hidden = !own(); key.placeholder = own() ? 'API key, if it needs one' : 'Paste your API key'; model.value = AI.PROVIDERS[server.value].model; model.placeholder = own() ? 'Model name' : ''; hint(); };
  server.onchange = pickServer; key.oninput = () => { const p = AI.detect(key.value); if (p && !own() && p !== server.value) { server.value = p; pickServer(); } }; pickServer();
  const lock = v => document.querySelectorAll('.card .btn').forEach(b => { b.disabled = v; }), bad = t => { msg.className = 'err'; msg.textContent = t; };
  const tryIt = async (p, k, m, u) => { lock(true); msg.className = 'note'; msg.textContent = 'Waking ChampakGPT...'; AI.connect(p, k, m, u); try { const r = await AI.testBrain(); if (!msg.isConnected) return; G.fresh = { t: AI.clean(r.say, 120) || 'Hello.' }; go(); } catch { if (!msg.isConnected) return; bad((AI.brain.lastError || 'No answer.') + ' Try again, or play without AI.'); AI.connect(null); lock(false); } };
  const local = el('div');
  panel(el('div', { className: 'card' }, el('h2', { textContent: 'Wake ChampakGPT' }), el('p', { textContent: 'The flower god forgot to pay for it. Pick an AI server and give it a key, and everyone can answer anything you type. Without one, the story still works.' }), F('Server', server), urlRow, F('API key', key), F('Model', model), msg,
    btn('Wake it up', () => { if (own() ? !url.value.trim() : !key.value.trim()) return bad(own() ? 'Type the address of your server first.' : 'Paste a key first, or play without AI.'); tryIt(server.value, key.value, model.value, own() ? url.value : ''); }), local, btn('Play without AI', () => { AI.connect(null); G.noKey = true; go(); }, 'alt')));
  found.then(p => { if (p.gemini) local.append(btn('Use the dev server key', () => tryIt('dev', '', ''), 'alt')); (p.models || []).slice(0, 1).forEach(m => local.append(btn(`Use local ${m} (slow)`, () => tryIt('ollama', '', m), 'alt'))); });
}
function nextDay() {
  document.body.classList.remove('attitle'); refill(); G.forgiven = false; G.blind = G.slip = 0; G.meet = 0; G.met = false;
  G.day++; G.offers = G.day === 1 ? ['darts'] : G.day === 2 ? ['chai'] : ['darts', 'chai']; G.quota = G.day === 1 ? 2 : G.day < 4 ? 3 : 4; quiet(); loadOffice(G.L); Object.assign(G, { mode: 'card', made: 0, solved: 0 }); save(); const [n, txt] = Story.DAYS[Math.min(G.day, Story.DAYS.length) - 1], touchy = document.body.classList.contains('touch');
  panel(el('div', { className: 'card' }, el('h2', { textContent: n === 'Another day' ? `Day ${G.day}` : n }), el('p', { textContent: txt }), G.day > 1 ? el('p', { className: 'note', textContent: 'Days since the last printer incident: 0. Days since the floor was dry: 4,983.' }) : null, G.day === 1 ? el('p', { textContent: `When someone is stuck, look at their screen, ask ChampakGPT, and pass the advice on. Wrong advice and strange talk raise suspicion. Take your time. ${touchy ? 'Left thumb walks, right thumb acts.' : 'WASD walks, E or click acts, Q opens your phone.'}` }) : null, btn(G.day === 1 ? 'Be Gopal' : 'Go to work', () => { closePanel(); Object.assign(G, { mode: 'play', spawn: 1.5, gossipT: 3 }); $('hud').hidden = false; $('home').hidden = true; hud(); bagHud(useItem); lastTarget = 0; susBar(); today(); startMusic(); sfx.bell(); })));
}
function endDay() {
  G.mode = 'end'; quiet(); sfx.bell(); G.sus = Math.max(5, G.sus - 12); save(); endCard();
}
function endCard() {
  panel(el('div', { className: 'card' }, el('div', { className: 'stamp', textContent: 'Not cooked' }), el('h2', { textContent: `Day ${G.day} survived` }), el('p', { textContent: G.sus < 30 ? 'They waved goodbye to Gopal. You waved back.' : G.sus < 60 ? 'Somebody watched you all the way to the gate.' : 'You could hear them sharpening the ladle.' }),
    el('div', { className: 'stats' }, ...[['Score', P.score.toLocaleString('en-IN')], ['Fixed today', G.solved], ['Fixed in total', G.total], ['Suspicion', Math.round(G.sus) + '%']].flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })])), btn('Sleep', () => nextDay()), btn(P.sp ? `Skill tree (${P.sp} to spend)` : 'Skill tree', () => { const back = endCard; panel(el('div', { className: 'stackd' }, folder(faces, () => save()), btn('Back', back))); }, 'alt'), btn('Title screen', () => { G.day++; save(); title(); }, 'alt')));
}
function caught() {
  quiet(); G.mode = 'cine'; Cine.cooked(() => { G.mode = 'end'; panel(el('div', { className: 'card' }, el('div', { className: 'stamp', textContent: 'Cooked' }), el('h2', { textContent: 'They found out.' }), el('p', { textContent: `You were Gopal for ${G.day} ${G.day === 1 ? 'day' : 'days'} fixed ${G.total} ${G.total === 1 ? 'thing' : 'things'} and scored ${P.score.toLocaleString('en-IN')}. The flower god says you may try this morning again.` }), btn('Wake up again', () => { G.day--; G.sus = 25; nextDay(); }), btn('Title screen', title, 'alt'))); });
}
function pause() {
  if (!playing() || G.open) return; G.mode = 'pause'; stopMusic(); keys.clear(); lift(); const back = () => { closePanel(); G.open = null; G.mode = 'play'; startMusic(); }; G.open = back;
  const m = btn(sound.muted ? 'Sound on' : 'Sound off', () => { mute(!sound.muted); m.textContent = sound.muted ? 'Sound on' : 'Sound off'; }, 'alt'); panel(el('div', { className: 'card' }, el('h2', { textContent: 'Tea break' }), el('p', { textContent: 'Three sugars, remember.' }), btn('Back to it', back), m, btn('Title screen', () => { G.open = null; title(); }, 'alt')));
}
/* ================= folder, items, missions ================= */
function openFolder(tab) { if (!playing() || G.open || G.tpp) return; keys.clear(); lift(); sfx.pop(); const shut = () => { closePanel(); G.open = null; hud(); bagHud(useItem); save(); }; panel(el('div', { className: 'stackd' }, folder(faces, () => { hud(); save(); }, tab), btn('Back to the office', shut))); G.open = shut; }
function useItem(id) {
  if (!playing() || G.open || !(P.bag[id] > 0)) return; const near = staff.filter(s => Math.hypot(s.x - H.x, s.z - H.z) < (id === 'samosa' ? 2.6 : 5.5)).sort((a, b) => Math.hypot(a.x - H.x, a.z - H.z) - Math.hypot(b.x - H.x, b.z - H.z));
  if (id === 'samosa') { const s = near[0]; if (!s) return toast('Get closer to somebody'); suspect(-18, null); bubble(s, s.name === 'Badshah' ? 'A samosa? For ME? Synergy!' : 'A samosa! You ARE Gopal.'); if (!s.problem) { s.g.userData.mood = 'happy'; s.happy = 3; } Ink.cutin(s.name, 'SAMOSA!', 'cry', '#e0a04a'); }
  if (id === 'incense') { suspect(-25, null); near.forEach(s => { if (!s.problem && s.state === 'sit') { s.g.userData.mood = 'sleep'; s.happy = 7; } }); Ink.cutin('hero', 'SO CALM...', 'smug', '#b7a3d9'); }
  if (id === 'cake') { const t = G.L.items.filter(i => i.t === 'lunch'); if (!t.length) return; G.blind = 25; staff.forEach(s => { if (s.chat) endChat(s); if (!s.problem && ['sit', 'back'].includes(s.state)) { s.bub?.remove(); s.bub = null; trip(s, t[(Math.random() * t.length) | 0], Story.pick(['Where is the cake?', 'There is no cake.', 'I was promised cake.'], 'ck')); bubble(s, 'CAKE?!'); } }); Ink.cutin('Truffle', 'FREE CAKE?!', 'shock', '#ff9ab0'); }
  P.bag[id]--; sfx.level(); bagHud(useItem); save();
}
function readPage(i, it) { P.pages.push(i); const q = G.props.find(p => p.it === it); if (q) q.mesh.visible = false; award(75, 'Diary page', 1); sfx.holy(); const shut = () => { closePanel(); G.open = null; save(); }; keys.clear(); lift(); panel(el('div', { className: 'card paper' }, el('h2', { textContent: PAGES[i][0] }), el('p', { textContent: PAGES[i][1] }), btn('Fold it away', shut))); G.open = shut; }
function enter() { keys.clear(); lift(); $('hud').classList.add('away'); $('marks').classList.add('away'); }
function leaveMission() { $('hud').classList.remove('away'); $('marks').classList.remove('away'); G.open = null; hud(); save(); }
function result(k, ok, n, good, bad) { leaveMission(); if (ok === null) return; G.offers = G.offers.filter(o => o !== k); if (ok) { suspect(-10, null); award(good, 'Mission', 1); sfx.level(); } else { award(bad, k === 'chai' ? 'No chai left, only regret' : 'Nice try'); if (k !== 'darts') suspect(9, null); } }
function playDarts() { const paid = G.offers.includes('darts'); enter(); G.open = darts((ok, n) => { if (!paid) return leaveMission(); result('darts', ok, n, 100 + n, n); }); }
function callMeeting() { if (G.met) return; G.met = true; enter(); G.open = () => {}; stopMusic(); Ink.alert('EMERGENCY MEETING!', 'Everybody in the meeting room. Bring your real face.', ['Badshah', 'Dot', 'Pogo', 'Kevin Jr', 'Waddles'], '#e8402f', () => { if (G.mode !== 'play') return; startMusic(); G.open = meeting((ok, n) => result('meeting', ok, n, 80 + n * 40, n * 30)); }); }
function playChai() { const to = staff.find(s => s.name === 'Badshah'); if (!to) return; if (to.state !== 'sit') { to.path = null; to.chat && endChat(to); Object.assign(to, { x: to.seat.x, z: to.seat.z, state: 'sit', out: null, path: null }); } to.rest = 999; enter(); G.open = () => {}; Ink.alert('THE BOSS WANTS CHAI!', 'Turn gently. Mind the wet floor.', ['hero', 'Badshah', 'Bhola'], '#f0a52c', () => { if (G.mode !== 'play') return; leaveMission(); carry('coffee'); const c = G.L.items.find(i => i.t === 'coffee'); if (c && G.grid[c.z + 2]?.[c.x + 2] === 0) { H.x = c.x + 2.5; H.z = c.z + 2.9; } H.face = Math.atan2(0, 1); hero.rotation.y = H.face; H.vx = H.vz = 0; $('hud').classList.add('tpp'); chai({ G, H, view, scene, sun, staff, back: () => G.back }, to, (ok, tea) => { $('hud').classList.remove('tpp'); carry(null); to.rest = 0; if (ok === null) return; if (ok) bubble(to, tea > 60 ? 'Hot, and full? Who ARE you?' : tea > 25 ? 'Half a cup. As usual.' : 'This is a wet cup, Gopal.'); result('chai', ok && tea > 25, tea, 100 + tea, 20); }); }); }

function build() { G.mode = 'edit'; closePanel(); actors.visible = ring.visible = false; openBuilder(G.L, G.original, thumbs, L => { actors.visible = true; if (L) G.L = L; title(); }); }

/* ================= boot ================= */
const found = probe();
G.original = await (await fetch('data/office.json')).json();
let mineL = null; try { mineL = JSON.parse(localStorage.getItem('larp-office-1')); } catch {}
G.L = mineL && validLayout(mineL) && !check(mineL) ? copy(mineL) : copy(G.original);
title(); view.title = true; moveCamera(9, 13, 9, G.L); requestAnimationFrame(frame);
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.DEV = { P, M, Ink, award, useItem, openFolder, playDarts, playChai, callMeeting, trip, quirk, view, G, H, C, Cine, AI, Story, act, tick, options, spawnProblem, suspect, openDesk, openTalk, startChat, renderer, get staff() { return staff; }, get target() { return target; }, get held() { return held; } };
