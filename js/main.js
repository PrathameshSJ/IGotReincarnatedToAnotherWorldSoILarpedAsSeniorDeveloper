// Senior Moment: game loop, input, tickets, Chip.
import * as THREE from 'three';
import { renderer, scene, camera, view, resize, moveCamera, buildOffice, buildGrid, pathTo, centre, size, project, coarse, office } from './world.js';
import { PIECES, ITEMS, CAST, NAMES, makeAnimal, makeChip } from './models.js';
import { KINDS, DAYS, scriptedReply } from './script.js';
import * as AI from './ai.js';
import { unlock, sfx, sound, mute, startMusic, stopMusic } from './audio.js';
import { $, el, icon, say, hush, phone, closePhone, toast, floatText, panel, closePanel, btn } from './ui.js';
import { openBuilder, validLayout, copy, check } from './builder.js';

$('stage').append(renderer.domElement);
addEventListener('resize', resize); resize();
$('chipFace').innerHTML = icon('chip');

/* ================= state ================= */
const G = { mode: 'title', L: null, original: null, props: [], grid: null, day: 0, t: 0, len: 85, morale: 5, streak: 0, best: 0, fixed: 0, missed: 0, total: 0, fast: 99, spawn: 0, slow: 1, tickets: [], tut: true, seenChip: false };
const actors = new THREE.Group(); scene.add(actors);
const hero = makeAnimal('hero'); hero.userData.pos = { x: 5, z: 6, vx: 0, vz: 0, face: 0 };
const chip = makeChip(); const C = { x: 0, z: 0, path: null, queue: [], job: null, phase: 'home', cool: 0, wait: 0, face: 0 };
let staff = [], held = null, target = null, lastTarget = null;
const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: '#fffaf0' })); ring.rotation.x = Math.PI / 2; scene.add(ring);
const thumbs = {}, faces = {};

function snapshot(obj, w, h, look, dist, fov = 24) { // portraits and builder thumbnails use the real models
  const s = new THREE.Scene(); s.add(new THREE.HemisphereLight('#fff6e0', '#d8b48e', 2.3)); const d = new THREE.DirectionalLight('#fff', 1.7); d.position.set(-2, 4, 5); s.add(d, obj);
  const c = new THREE.PerspectiveCamera(fov, w / h, 0.1, 50); c.position.set(look[0] + dist * look[3], look[1] + dist * look[4], look[2] + dist); c.lookAt(look[0], look[1], look[2]);
  const pr = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setClearColor(0, 0); renderer.render(s, c); const u = renderer.domElement.toDataURL(); renderer.setPixelRatio(pr); s.remove(obj); return u;
}
for (const n of NAMES) faces[n] = snapshot(makeAnimal(n), 150, 130, [0, 1.06, 0, 0.12, 0.08], 3.1);
for (const t in PIECES) { const p = PIECES[t], m = p.make(); thumbs[t] = snapshot(m, 116, 100, [0, 0.45, 0, 0.45, 0.65], 3 + Math.max(p.w, p.d) * 1.5); }
resize();

function loadOffice(L) {
  G.L = L; G.grid = buildGrid(L); G.props = buildOffice(L); actors.clear(); staff = []; G.tickets = [];
  L.items.filter(i => i.t === 'desk').slice(0, NAMES.length).forEach((it, i) => {
    const g = makeAnimal(NAMES[i]), [cx, cz] = centre(it), a = -it.r * Math.PI / 2; g.position.set(cx - Math.sin(a) * 0.4, 0.05, cz - Math.cos(a) * 0.4); g.rotation.y = a; g.userData.mood = 'typing'; actors.add(g);
    staff.push({ name: NAMES[i], it, g, ticket: null, bonus: 0, happy: 0, chatted: false });
  });
  actors.add(hero, chip); place();
}
function place() {
  const s = G.L.items.find(i => i.t === 'start') || { x: G.L.w / 2 | 0, z: G.L.d / 2 | 0 }, k = G.L.items.find(i => i.t === 'dock') || s, p = hero.userData.pos;
  p.x = s.x + 0.5; p.z = s.z + 0.5; p.vx = p.vz = 0; C.x = k.x + 0.5; C.z = k.z + 0.5; C.path = C.job = null; C.queue = []; C.phase = 'home'; C.cool = 0; carry(null); chip.userData.hold.clear();
}
function carry(kind) { held = kind; const h = hero.userData.hold; h.clear(); if (kind) h.add(ITEMS[kind]()); }

/* ================= input ================= */
const keys = new Set(), stick = { id: null, x: 0, y: 0, dx: 0, dz: 0 };
const playing = () => G.mode === 'play';
addEventListener('keydown', e => {
  if (e.target.matches?.('input')) { if (e.key === 'Escape' && G.sub) G.sub(); return; }
  const k = e.key.toLowerCase(); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if (!e.repeat) {
    if (k === 'escape' && G.sub) { G.sub(); return; }
    if (playing() && !G.sub) { if (k === 'e' || k === ' ' || k === 'enter') { e.preventDefault(); act(); } else if (k === 'q') openChip(); else if (k === 'escape' || k === 'p') pause(); else if ('123'.includes(k)) document.querySelectorAll('.opt')[k - 1]?.click(); }
  }
  keys.add(k);
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); lift(); });
const cv = renderer.domElement; cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  unlock(); if (!playing() || G.sub) return;
  if (e.pointerType === 'mouse') { act(); return; }
  if (stick.id !== null) return; stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; cv.setPointerCapture(e.pointerId);
  $('stick').style.left = e.clientX + 'px'; $('stick').style.top = e.clientY + 'px'; $('stick').classList.add('on');
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== stick.id) return; let x = (e.clientX - stick.x) / 46, y = (e.clientY - stick.y) / 46; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
  const dead = m < 0.18; stick.dx = dead ? 0 : x; stick.dz = dead ? 0 : y; $('stick').firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)`;
});
function lift(e) { if (e && e.pointerId !== stick.id) return; stick.id = null; stick.dx = stick.dz = 0; $('stick').classList.remove('on'); $('stick').firstElementChild.style.transform = ''; }
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
$('act').addEventListener('pointerdown', e => { e.preventDefault(); unlock(); act(); $('act').classList.add('down'); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) $('act').addEventListener(n, () => $('act').classList.remove('down'));
$('chipBtn').addEventListener('pointerdown', e => { e.preventDefault(); openChip(); }); $('pause').onclick = () => pause();
document.addEventListener('visibilitychange', () => { if (document.hidden && playing() && !G.sub) pause(); });

/* ================= interaction ================= */
const rectDist = (it, x, z) => { const [w, d] = size(it); return Math.hypot(Math.max(it.x - x, 0, x - it.x - w), Math.max(it.z - z, 0, z - it.z - d)); };
function options() { // everything in reach, best first
  const p = hero.userData.pos, out = [];
  for (const s of staff) {
    const d = rectDist(s.it, p.x, p.z); if (d > 0.95) continue; const t = s.ticket;
    if (t && t.state === 'new') out.push({ s, d, r: 0, verb: 'Scan it', ic: 'talk', go: () => scan(s) });
    else if (t && t.state === 'known' && KINDS[t.kind].need && held === KINDS[t.kind].need) out.push({ s, d, r: 0, verb: 'Hand it over', ic: 'give', go: () => { carry(null); finish(t, 'you'); } });
    else if (t && t.state === 'known' && t.kind === 'question') out.push({ s, d, r: 1, verb: 'Answer', ic: 'question', go: () => quiz(t) });
    else if (!t) out.push({ s, d, r: 5, verb: 'Chat', ic: 'talk', go: () => openChat(s) });
  }
  for (const it of G.L.items) {
    const P = PIECES[it.t]; if (!P.station) continue; const d = rectDist(it, p.x, p.z); if (d > 0.8) continue;
    const want = G.tickets.filter(t => t.state === 'known' && KINDS[t.kind].station === P.station && t.by !== 'chip');
    if (P.mash) { if (want.length) out.push({ it, d, r: 1, verb: P.verb, ic: P.station, go: () => mash(it, want[0]) }); }
    else if (held !== P.station) out.push({ it, d, r: want.length ? 1 : 6, verb: P.verb, ic: P.station, go: () => { carry(P.station); sfx.grab(); squash(it); } });
  }
  return out.sort((a, b) => a.r - b.r || a.d - b.d);
}
function act() { if (!playing() || G.sub) return; unlock(); if (target) target.go(); else sfx.tick(); }
const squashes = new Map(); const squash = it => { const p = G.props.find(p => p.it === it); if (p) squashes.set(p.mesh, 0.25); };

function scan(s) {
  const t = s.ticket; t.state = 'scan'; s.g.userData.talking = 1.8; sfx.scan(); say(s.name, t.problem, 2.6);
  phone([el('div', { textContent: `Listening to ${s.name}...` }), el('div', { className: 'bar', style: '--t:.75s' }, el('i'))]);
  t.scan = 0.75;
}
function reveal(t) {
  t.state = 'known'; sfx.pop(); const K = KINDS[t.kind];
  if (t.kind === 'question') return quiz(t);
  phone([el('div', { textContent: t.diagnosis }), el('div', { className: 'go' }, el('span', { innerHTML: icon(K.station) }), K.todo)], coarse ? 3 : 5);
}
function quiz(t) {
  phone([el('div', { textContent: t.problem }), ...t.options.map(o => { const b = el('button', { className: 'opt' + (o.ok ? ' best' : ''), textContent: o.t }); if (o.ok) b.append(el('small', { textContent: '97% sure' })); b.onclick = () => { if (!G.tickets.includes(t)) return; if (o.ok) { closePhone(); finish(t, 'you'); } else { b.classList.add('bad'); t.left -= 4; sfx.nope(); } }; return b; })]);
}
function mash(it, t) {
  t.hits = (t.hits || 0) + 1; sfx.whack(); squash(it); view.shake = 0.6; const [x, z] = centre(it), [px, py] = project(x, 1.8, z), left = PIECES[it.t].mash - t.hits;
  if (left <= 0) finish(t, 'you'); else floatText(it.t === 'printer' ? ['BONK!', 'THWACK!'][t.hits % 2] : `${left} more!`, px, py);
}

/* ================= tickets ================= */
const PAT = d => Math.max(22, 44 - d * 4);
function kindsToday() { return G.day === 1 ? ['coffee', 'manual', 'server', 'question', 'cable'] : Object.keys(KINDS); }
function spawnTicket(force) {
  const free = staff.filter(s => !s.ticket && s.happy <= 0); if (!free.length) return;
  const s = free[(Math.random() * free.length) | 0], t = AI.nextTicket(s.name, force ? [force] : kindsToday());
  Object.assign(t, { who: s.name, s, state: 'new', max: PAT(G.day) + s.bonus, by: null }); t.left = t.max; s.bonus = 0; s.ticket = t; G.tickets.push(t); sfx.alarm(); s.g.userData.mood = 'panic';
  t.mark = el('div', { className: 'mark new' }, el('div', { innerHTML: '<svg viewBox="0 0 66 66" class="ring"><circle cx="33" cy="33" r="30" pathLength="100" stroke-dasharray="100"/></svg>' }).firstChild, el('div', { className: 'b', innerHTML: icon('bang') })); $('marks').append(t.mark);
  t.slip = el('div', { className: 'slip' }, el('img', { src: faces[s.name], alt: '' }), el('span', { className: 'do', innerHTML: icon('bang') }), el('b', { textContent: s.name }), el('u', {}, el('i'))); $('slips').append(t.slip);
  t.arc = t.mark.querySelector('circle'); t.fill = t.slip.querySelector('i');
}
function close(t) { t.mark.remove(); t.slip.remove(); t.s.ticket = null; G.tickets.splice(G.tickets.indexOf(t), 1); if (C.job === t) { C.job = null; C.phase = 'think'; C.wait = 0.2; chip.userData.hold.clear(); } C.queue = C.queue.filter(q => q !== t); }
function finish(t, by) {
  const took = t.max - t.left; close(t); G.fixed++; G.total++; t.s.happy = 1.6; t.s.g.userData.mood = 'happy';
  if (by === 'you') { G.streak++; G.best = Math.max(G.best, G.streak); if (!G.tut) G.fast = Math.min(G.fast, took); $('streak').classList.remove('hit'); void $('streak').offsetWidth; $('streak').classList.add('hit'); }
  sfx.fixed(); say(t.s.name, t.thanks, 1.8); t.s.g.userData.talking = 1; const [x, y] = project(t.s.g.position.x, 2.1, t.s.g.position.z); floatText(by === 'chip' ? 'Chip did it!' : took < 10 ? 'Lightning fast!' : 'Fixed!', x, y);
  if (G.tut) { G.tut = false; toast('Keep going!'); G.spawn = 1.2; }
  G.spawn = Math.min(G.spawn, 2.4); AI.refill(staff.map(s => s.name)); hudStatic();
}
function miss(t) {
  close(t); G.missed++; G.morale--; G.streak = 0; sfx.miss(); view.shake = 1.2; t.s.happy = 1; t.s.g.userData.mood = 'typing'; closePhone(); say(t.s.name, 'Never mind. I asked the toaster instead.', 2); hudStatic();
  if (G.morale <= 0) endDay(true);
}

/* ================= Chip ================= */
const chipBusy = () => C.phase !== 'home' || C.cool > 0;
const chipJobs = () => G.tickets.filter(t => t.state === 'known' && t.kind !== 'question' && t.by !== 'chip');
function sendChip(names, line) {
  C.queue = names.map(n => G.tickets.find(t => t.who === n && t.state === 'known')).filter(Boolean); if (!C.queue.length) { say('Chip', 'Too late, that one is gone!', 1.5); return; }
  C.queue.forEach(t => { t.by = 'chip'; t.slip.classList.add('chip'); }); C.phase = 'think'; C.wait = 0.25; say('Chip', line, 1.8); sfx.scan(); hudStatic();
}
function openChip() {
  if (!playing() || G.sub) return; if (chipBusy()) { say('Chip', C.cool > 0 ? `Charging! ${Math.ceil(C.cool)} more seconds!` : 'Beep! Wheels are full!', 1.2); return; }
  const jobs = chipJobs(), line = el('input', { placeholder: 'or type an order, like "help Dot first"', maxLength: 90, enterKeyHint: 'send' }), out = el('p', { className: 'note' });
  const give = async text => { if (!text.trim()) return; line.disabled = true; out.textContent = 'Chip is thinking...'; const r = await AI.order(text, chipJobs().map(t => t)); if (G.sub !== shut) return; if (!r.jobs.length) { out.textContent = r.say; line.disabled = false; return; } shut(); sendChip(r.jobs, r.say); };
  const card = el('div', { className: 'card' }, el('h2', { textContent: 'Send Chip' }), el('p', { textContent: jobs.length ? 'Chip can handle one of these while you run.' : 'Chip only takes jobs you have scanned. Go scan someone!' }),
    el('div', { className: 'chips' }, ...jobs.map(t => el('button', { onclick: () => { shut(); sendChip([t.who], 'Beep! On it!'); } }, el('img', { src: faces[t.who], alt: '' }), `${KINDS[t.kind].todo} (${t.who})`))),
    jobs.length ? el('form', { onsubmit: e => { e.preventDefault(); give(line.value); } }, line) : null, out, btn('Back', () => shut(), 'alt'));
  const shut = sub(card);
}
function sub(card) { // slow-motion overlay while you type
  G.slow = 0.12; keys.clear(); lift(); panel(card); $('panel').onpointerdown = e => { if (e.target === $('panel')) shut(); };
  const shut = () => { G.sub = null; G.slow = 1; $('panel').onpointerdown = null; closePanel(); }; G.sub = shut; return shut;
}
function stepChip(dt) {
  let sp = 0; C.cool = Math.max(0, C.cool - dt); if (C.cool === 0 && C.wasCool) { sfx.scan(); $('chipBtn').classList.add('ready'); setTimeout(() => $('chipBtn').classList.remove('ready'), 2500); } C.wasCool = C.cool > 0;
  const goto = it => { C.path = pathTo(G.L, G.grid, C.x, C.z, it) || []; };
  const nearest = t => G.L.items.filter(i => PIECES[i.t].station === t).map(i => ({ i, p: pathTo(G.L, G.grid, C.x, C.z, i) })).filter(o => o.p).sort((a, b) => a.p.length - b.p.length)[0]?.i;
  if (C.wait > 0) { C.wait -= dt; }
  else if (C.path?.length) {
    const [tx, tz] = C.path[0], dx = tx - C.x, dz = tz - C.z, d = Math.hypot(dx, dz), v = 3.3 * dt; sp = 3; if (d <= v) { C.x = tx; C.z = tz; C.path.shift(); } else { C.x += dx / d * v; C.z += dz / d * v; C.face = Math.atan2(dx, dz); }
  } else if (C.phase === 'think') {
    C.job = C.queue.shift() || null;
    if (C.job) { const st = nearest(KINDS[C.job.kind].station); if (!st) { C.job.by = null; C.job = null; return; } C.at = st; goto(st); C.phase = 'fetch'; }
    else { const dock = G.L.items.find(i => i.t === 'dock'); if (dock) goto(dock); C.phase = 'back'; }
  } else if (C.phase === 'fetch') {
    squash(C.at); const K = KINDS[C.job.kind];
    if (K.at) { sfx.whack(); C.wait = 0.6; C.phase = 'work'; } else { chip.userData.hold.add(ITEMS[K.need]()); sfx.grab(); goto(C.job.s.it); C.phase = 'bring'; }
  } else if (C.phase === 'work' || C.phase === 'bring') { const t = C.job; C.job = null; chip.userData.hold.clear(); C.phase = 'think'; C.wait = 0.2; if (t) finish(t, 'chip'); }
  else if (C.phase === 'back') { C.phase = 'home'; C.cool = 9; C.face = 0; hudStatic(); }
  chip.position.set(C.x, 0, C.z); turnTo(chip, C.face, dt); chip.userData.tick(dt, sp);
}

/* ================= chatting ================= */
function openChat(s) {
  const log = el('div', { className: 'log' }), chips = el('div', { className: 'chips' }), inp = el('input', { placeholder: `Say something to ${s.name}`, maxLength: 140, enterKeyHint: 'send' }), hist = []; let busy = false;
  const add = (t, me) => { const d = el('div', { className: me ? 'me' : '', textContent: t }); log.append(d); log.scrollTop = 1e5; return d; };
  const opts = r => chips.replaceChildren(...r.map(x => el('button', { textContent: x, onclick: () => send(x) })));
  const answer = async () => { busy = true; const d = add('...'), r = await AI.chat(s.name, hist.slice(-8)); busy = false; if (G.sub !== shut) return; d.textContent = r.say; hist.push({ t: r.say }); log.scrollTop = 1e5; opts(r.replies); s.g.userData.talking = 1.2; [...r.say].slice(0, 26).forEach((c, i) => setTimeout(() => sfx.babble(c, CAST[s.name].pitch), i * 42)); };
  const send = t => { t = t.trim(); if (!t || busy) return; add(t, true); hist.push({ me: true, t }); inp.value = ''; chips.replaceChildren(); if (!s.chatted) { s.chatted = true; s.bonus = 10; bonus.textContent = `${s.name} feels better and will wait 10 seconds longer next time.`; } answer(); };
  const bonus = el('p', { className: 'note', textContent: 'A kind word buys you extra time later.' });
  const shut = sub(el('div', { className: 'card' }, el('h2', { textContent: s.name }), log, chips, el('form', { onsubmit: e => { e.preventDefault(); send(inp.value); } }, inp), bonus, btn('Back to work', () => shut(), 'alt')));
  const hi = scriptedReply(s.name); add(hi.say); hist.push({ t: hi.say }); opts(hi.replies); s.g.userData.talking = 1.2; [...hi.say].slice(0, 26).forEach((c, i) => setTimeout(() => sfx.babble(c, CAST[s.name].pitch), i * 42));
}

/* ================= HUD ================= */
function hudStatic() {
  $('morale').innerHTML = Array.from({ length: 5 }, (_, i) => icon('heart').replace('<svg', `<svg class="${i < G.morale ? '' : 'gone'}"`)).join('');
  $('streak').textContent = G.streak > 1 ? `${G.streak} in a row!` : ''; $('chipBtn').classList.toggle('busy', chipBusy());
}
function hud() {
  const k = Math.min(1, G.t / G.len), a = k * Math.PI * 2, m = 540 + Math.floor(k * 480 / 10) * 10, h = Math.floor(m / 60);
  $('clockText').textContent = `${(h + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')}`; $('clockHand').setAttribute('transform', `rotate(${k * 360} 30 30)`);
  $('clockPie').setAttribute('d', k > 0.003 ? `M30 30V5A25 25 0 ${k > 0.5 ? 1 : 0} 1 ${30 + Math.sin(a) * 24.9} ${30 - Math.cos(a) * 24.9}Z` : ''); $('clock').classList.toggle('end', G.len - G.t < 12);
  const b = $('act'); if (target?.verb !== lastTarget) { lastTarget = target?.verb; b.classList.toggle('idle', !target); $('actText').textContent = target ? target.verb : 'Run!'; $('actIcon').innerHTML = icon(target ? target.ic : 'walk'); }
}
let goals = [];
function marks() {
  const W = innerWidth, H = innerHeight;
  const put = (m, x, y, z) => { const [a, b] = project(x, y, z), cx = Math.max(38, Math.min(W - 38, a)); let cy = Math.max(H < 480 ? 96 : 134, Math.min(H - 50, b)); if (cx > W - 190) cy = Math.max(H < 480 ? 130 : 178, Math.min(H - 170, cy)); m.classList.toggle('off', cx !== a || Math.abs(cy - b) > 30); m.style.transform = `translate(${cx}px,${cy}px)`; };
  for (const t of G.tickets) {
    const f = Math.max(0, t.left / t.max), K = KINDS[t.kind], p = t.s.g.position; put(t.mark, p.x, 1.85, p.z);
    t.arc.setAttribute('stroke-dasharray', `${f * 100} 100`); t.fill.style.transform = `scaleX(${f})`;
    for (const e of [t.mark, t.slip]) { e.classList.toggle('late', f < 0.25); e.classList.toggle('hurry', f >= 0.25 && f < 0.5); }
    if (t.shown !== t.state) { t.shown = t.state; t.mark.classList.toggle('new', t.state === 'new'); if (t.state === 'known') { t.slip.classList.add('known'); const ic = icon(t.kind === 'question' ? 'question' : K.station); t.slip.querySelector('.do').innerHTML = ic; t.mark.querySelector('.b').innerHTML = ic; } }
  }
  // green pointer over the station you need next
  const need = new Set(G.tickets.filter(t => t.state === 'known' && t.by !== 'chip' && KINDS[t.kind].station && held !== KINDS[t.kind].station).map(t => KINDS[t.kind].station));
  const want = G.L.items.filter(i => need.has(PIECES[i.t].station));
  goals = goals.filter(g => { if (want.includes(g.it)) return true; g.m.remove(); return false; });
  for (const it of want) if (!goals.some(g => g.it === it)) { const m = el('div', { className: 'mark goal' }, el('div', { className: 'b', innerHTML: icon('walk') })); $('marks').append(m); goals.push({ it, m }); }
  for (const g of goals) { const [x, z] = centre(g.it); put(g.m, x, 1.9, z); }
}
const clearMarks = () => { for (const t of [...G.tickets]) close(t); goals.forEach(g => g.m.remove()); goals = []; $('marks').replaceChildren(); };

/* ================= loop ================= */
function turnTo(o, a, dt) { let d = a - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * (1 - Math.exp(-16 * dt)); }
let stepT = 0;
function stepHero(dt) {
  const p = hero.userData.pos; let x = stick.dx, z = stick.dz; const on = (...k) => k.some(v => keys.has(v));
  if (playing() && !G.sub) { x += on('d', 'arrowright') - on('a', 'arrowleft'); z += on('s', 'arrowdown') - on('w', 'arrowup'); } else x = z = 0;
  const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; } const top = 5.4 * (1 + Math.min(0.3, G.streak * 0.04)), k = 1 - Math.exp(-14 * dt);
  p.vx += (x * top - p.vx) * k; p.vz += (z * top - p.vz) * k; p.x += p.vx * dt; p.z += p.vz * dt;
  const R = 0.3, L = G.L; p.x = Math.max(R, Math.min(L.w - R, p.x)); p.z = Math.max(R, Math.min(L.d - R, p.z));
  for (let i = 0; i < 2; i++) for (let cz = Math.floor(p.z - R); cz <= Math.floor(p.z + R); cz++) for (let cx = Math.floor(p.x - R); cx <= Math.floor(p.x + R); cx++) {
    if (!G.grid[cz]?.[cx]) continue; const nx = Math.max(cx, Math.min(cx + 1, p.x)), nz = Math.max(cz, Math.min(cz + 1, p.z)), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
    if (d > 0 && d < R) { p.x = nx + dx / d * R; p.z = nz + dz / d * R; } else if (d === 0) { const e = [[p.x - cx, -1, 0], [cx + 1 - p.x, 1, 0], [p.z - cz, 0, -1], [cz + 1 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; p.x += e[1] * (e[0] + R); p.z += e[2] * (e[0] + R); }
  }
  const sp = Math.hypot(p.vx, p.vz); if (m > 0.1) p.face = Math.atan2(x, z); else if (target?.s) p.face = Math.atan2(target.s.g.position.x - p.x, target.s.g.position.z - p.z);
  if (sp > 2) { stepT += dt * sp; if (stepT > 1.5) { stepT = 0; sfx.step(); } }
  hero.position.set(p.x, 0, p.z); turnTo(hero, p.face, dt); hero.userData.tick(dt, sp);
}
let then = performance.now();
function frame(now) {
  requestAnimationFrame(frame); tick(Math.min(0.05, (now - then) / 1000)); then = now; renderer.render(scene, camera);
}
function tick(real) {
  const dt = real * G.slow, run = playing(); if (!G.L) return;
  if (G.mode !== 'edit' && G.mode !== 'pause') {
    stepHero(real * (G.sub ? 0.12 : 1));
    for (const s of staff) { s.g.userData.tick(dt); if (s.happy > 0) { s.happy -= dt; if (s.happy <= 0 && !s.ticket) s.g.userData.mood = 'typing'; } }
    if (run) {
      if (!G.tut) { G.t += dt; G.spawn -= dt; const cap = Math.min(staff.length, 1 + Math.ceil(G.day * 0.8)); if (G.spawn <= 0 && G.len - G.t > 9) { if (G.tickets.length < cap) spawnTicket(); G.spawn = Math.max(3.2, 7.5 - G.day * 0.8); } }
      for (const t of [...G.tickets]) { if (t.state === 'scan' && (t.scan -= dt) <= 0) reveal(t); if (!G.tut && !(C.job === t)) t.left -= dt; if (t.left <= 0) { miss(t); if (!playing()) return; } }
      const low = G.tickets.reduce((a, t) => Math.min(a, t.left), 99); sound.panic += ((low < 9 || G.len - G.t < 12 ? 1 : Math.min(0.5, G.tickets.length * 0.12)) - sound.panic) * real;
      stepChip(dt); target = options()[0] || null; hud(); marks(); if (G.t >= G.len) endDay(false);
    } else { chip.position.set(C.x, 0, C.z); chip.userData.tick(real); target = null; }
    ring.visible = run && !!target; if (target) { const it = target.it || target.s.it, [x, z] = centre(it), [w, d] = size(it), pulse = 1 + Math.sin(performance.now() / 130) * 0.04; ring.position.set(x, 0.05, z); ring.scale.set(w * 0.68 * pulse, d * 0.68 * pulse + 0.12, 1); }
    for (const [m, t] of squashes) { const n = t - dt; if (n <= 0) { m.scale.set(1, 1, 1); squashes.delete(m); } else { squashes.set(m, n); const q = Math.sin(n * 25) * 0.16 * n * 4; m.scale.set(1 + q, 1 - q, 1 + q); } }
  }
  const p = hero.userData.pos; view.title = G.mode === 'title'; if (view.title) moveCamera(real, camera.aspect > 1 ? 2 : 9, G.L.d * 0.5, G.L); else moveCamera(real, p.x, p.z, G.L);
}

/* ================= screens ================= */
function title() {
  G.mode = 'title'; $('hud').hidden = true; hush(); closePhone(); clearMarks(); stopMusic(); G.sub = null; G.slow = 1; loadOffice(G.L); staff.forEach((s, i) => { s.g.userData.mood = i % 2 ? 'panic' : 'typing'; });
  panel(el('div', { id: 'title' }, el('h1', { innerHTML: 'Senior<br>Moment' }), el('p', { className: 'sub', textContent: 'The office forgot how everything works. You are the last goat who remembers.' }), btn(AI.brain.provider ? 'Start Monday' : 'Clock in', () => { unlock(); AI.brain.provider || G.skipKey ? start() : keyScreen(); }), el('div', { className: 'row' }, btn('Chip\'s brain', () => { unlock(); keyScreen(); }, 'alt'), btn('Build office', () => { unlock(); build(); }, 'alt'))), false);
}
async function keyScreen() {
  const key = el('input', { type: 'password', placeholder: 'Paste an API key', autocomplete: 'off', spellcheck: false }), model = el('input', { placeholder: 'Model' }), msg = el('p', { className: 'note', textContent: 'Works with Claude, OpenRouter and Gemini keys. It goes straight to them, stays in memory, and is gone when you close the tab. Playing uses your credit.' });
  key.oninput = () => { const p = AI.detect(key.value); model.value = p ? AI.PROVIDERS[p].model : ''; msg.className = 'note'; msg.textContent = p ? `That is a ${AI.PROVIDERS[p].label} key.` : key.value ? 'Not a key I recognise yet.' : ''; };
  const tryIt = async (p, k, m) => { document.querySelectorAll('.card .btn').forEach(b => { b.disabled = true; }); msg.className = 'note'; msg.textContent = 'Waking Chip up...'; AI.connect(p, k, m); try { const r = await AI.testBrain(); if (!msg.isConnected) return; AI.refill(staff.map(s => s.name)); start(String(r.say).slice(0, 90)); } catch { if (!msg.isConnected) return; msg.className = 'err'; msg.textContent = AI.brain.lastError + ' Try again, or play without a key.'; AI.connect(null); document.querySelectorAll('.card .btn').forEach(b => { b.disabled = false; }); } };
  const local = el('div');
  panel(el('div', { className: 'card' }, el('h2', { textContent: "Chip needs a brain" }), el('p', { textContent: 'Chip is your pocket AI. Give it a key and everyone in the office can really talk, and Chip follows typed orders.' }), key, model, msg,
    btn('Wake Chip up', () => { const p = AI.detect(key.value); if (!p) { msg.className = 'err'; msg.textContent = 'Paste a key first, or play without one.'; return; } tryIt(p, key.value, model.value); }), local, btn('Play without a key', () => { AI.connect(null); G.skipKey = true; start(); }, 'alt')));
  if (/itch\.(io|zone)$/.test(location.hostname)) return;
  try { const r = await fetch('ollama/api/tags', { signal: AbortSignal.timeout(2500) }); const j = await r.json(); if (r.ok && j.models?.length) j.models.slice(0, 3).forEach(m => local.append(btn(`Use local ${m.name}`, () => tryIt('ollama', '', m.name), 'alt'))); } catch { /* only exists on the dev server */ }
}
function start(line) { Object.assign(G, { day: 0, morale: 5, streak: 0, best: 0, total: 0, tut: true }); nextDay(line); }
function nextDay(line) {
  G.day++; loadOffice(G.L); const [n, txt] = DAYS[Math.min(G.day, DAYS.length) - 1]; G.mode = 'card'; $('hud').hidden = true;
  const keysHelp = coarse ? 'Left thumb runs. Right thumb does everything else.' : 'WASD to run. Click or E to do things. Q sends Chip.';
  panel(el('div', { className: 'card' }, el('h2', { textContent: n }), el('p', { textContent: txt }), G.day === 1 ? el('p', { textContent: `Run to whoever is panicking and scan them. Chip works out the problem. You do the fixing. ${keysHelp}` }) : null, line ? el('p', { className: 'note', textContent: `Chip: "${line}"` }) : null, btn(G.day === 1 ? 'Got it' : 'Clock in', go)));
}
function go() {
  closePanel(); Object.assign(G, { mode: 'play', t: 0, fixed: 0, missed: 0, fast: 99, spawn: 1.5, slow: 1, sub: null }); G.morale = Math.min(5, G.morale + (G.day > 1 ? 1 : 0)); $('hud').hidden = false; lastTarget = 0; hudStatic(); startMusic(); sfx.bell(); toast(G.tut ? 'Someone needs you!' : 'Go go go!'); if (G.tut) spawnTicket('coffee'); AI.refill(staff.map(s => s.name));
}
function endDay(lost) {
  G.mode = 'end'; stopMusic(); closePhone(); hush(); clearMarks(); $('hud').hidden = true; sfx.bell(); if (!lost) staff.forEach(s => { s.g.userData.mood = 'happy'; });
  let best = 0; try { best = +localStorage.getItem('senior-moment-best') || 0; if (G.total > best) localStorage.setItem('senior-moment-best', G.total); } catch {}
  const rank = lost ? 'Promoted' : G.missed === 0 ? 'Legend' : G.missed < 3 ? 'Senior' : 'Survived';
  panel(el('div', { className: 'card' }, el('div', { className: 'stamp', textContent: rank }), el('h2', { textContent: lost ? 'Uh oh.' : '5 o\'clock!' }), el('p', { textContent: lost ? 'Morale hit zero, so they made you a manager. You will never touch a cable again.' : 'Everybody goes home. Nobody knows how you did it.' }),
    el('div', { className: 'stats' }, ...[['Fixed today', G.fixed], ['Gave up waiting', G.missed], ['Fastest fix', G.fast < 99 ? G.fast.toFixed(1) + 's' : 'none'], ['Best run in a row', G.best], ['Fixed this week', G.total], ['Your record', Math.max(best, G.total)]].flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })])),
    lost ? btn('Try the week again', () => start()) : btn('Next day', () => nextDay()), btn('Title screen', title, 'alt')));
}
function pause() {
  if (!playing() || G.sub) return; G.mode = 'pause'; stopMusic(); keys.clear(); lift(); const back = () => { closePanel(); G.sub = null; G.mode = 'play'; startMusic(); }; G.sub = back;
  const m = btn(sound.muted ? 'Sound on' : 'Sound off', () => { mute(!sound.muted); m.textContent = sound.muted ? 'Sound on' : 'Sound off'; }, 'alt');
  panel(el('div', { className: 'card' }, el('h2', { textContent: 'Tea break' }), btn('Back to it', back), m, btn('Title screen', title, 'alt')));
}
function build() { G.mode = 'edit'; closePanel(); actors.visible = ring.visible = false; openBuilder(G.L, G.original, thumbs, L => { actors.visible = true; if (L) { G.L = L; G.skipKey = true; loadOffice(L); start(); } else title(); }); }

/* ================= boot ================= */
G.original = await (await fetch('data/office.json')).json();
let mine = null; try { mine = JSON.parse(localStorage.getItem('senior-moment-office')); } catch {}
G.L = mine && validLayout(mine) && !check(mine) ? copy(mine) : copy(G.original);
title(); view.title = true; moveCamera(9, camera.aspect > 1 ? 2 : 9, G.L.d * 0.5, G.L); requestAnimationFrame(frame);
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.DEV = { G, C, hero, tick, act, options, sendChip, spawnTicket, AI, renderer, get target() { return target; }, get staff() { return staff; }, get held() { return held; } };
