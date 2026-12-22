// In-browser office builder. Tap to place, tap a placed thing to pick it up again.
import * as THREE from 'three';
import { PIECES } from './models.js';
import { scene, camera, renderer, buildOffice, buildGrid, pathTo, size, view } from './world.js';
import { $, el } from './ui.js';
import { sfx } from './audio.js';

const cell = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 1), new THREE.MeshBasicMaterial({ color: '#4f9d7c', transparent: true, opacity: 0.6 }));
cell.visible = false; scene.add(cell);
let grid, ghost, L, sel = 'desk', rot = 0, undo = [], done, hover = null, note, erase = false;
export const copy = l => ({ w: l.w, d: l.d, ...(l.rooms ? { rooms: l.rooms.map(q => ({ ...q })) } : {}), items: l.items.map(i => ({ ...i })) });
export const validLayout = l => l && Number.isInteger(l.w) && Number.isInteger(l.d) && l.w >= 8 && l.w <= 28 && l.d >= 7 && l.d <= 20 && Array.isArray(l.items) && l.items.length < 500 && (!l.rooms || (Array.isArray(l.rooms) && l.rooms.length < 30 && l.rooms.every(q => typeof q.name === 'string' && [q.x, q.z, q.w, q.d].every(Number.isInteger)))) && l.items.every(i => PIECES[i.t] && [i.x, i.z, i.r].every(Number.isInteger));

export function check(l) {
  const has = t => l.items.some(i => i.t === t), miss = ['start', 'desk', 'coffee', 'books', 'cables', 'ducks', 'server', 'printer', 'dock'].filter(t => !has(t));
  if (miss.length) return 'Still needs: ' + miss.map(t => PIECES[t].label.toLowerCase()).join(', ');
  const s = l.items.find(i => i.t === 'start'), g = buildGrid(l), bad = l.items.find(i => (PIECES[i.t].station || i.t === 'desk' || i.t === 'dock') && !pathTo(l, g, s.x + 0.5, s.z + 0.5, i));
  return bad ? `Nobody can walk to the ${PIECES[bad.t].label.toLowerCase()}` : '';
}
const fits = it => {
  const [w, d] = size(it); if (it.x < 0 || it.z < 0 || it.x + w > L.w || it.z + d > L.d) return false;
  const flat = PIECES[it.t].flat;
  return !L.items.some(o => { if (!!PIECES[o.t].flat !== !!flat && (o.t === 'rug' || it.t === 'rug')) return false; if (flat && (o.t === 'rug') !== (it.t === 'rug')) return false; const [a, b] = size(o); return it.x < o.x + a && it.x + w > o.x && it.z < o.z + b && it.z + d > o.z; });
};
const snap = () => { undo.push(copy(L)); if (undo.length > 60) undo.shift(); };
function redraw() {
  buildOffice(L, true);
  if (grid) { scene.remove(grid); grid.geometry.dispose(); }
  const p = []; for (let x = 0; x <= L.w; x++) p.push(x, 0.03, 0, x, 0.03, L.d); for (let z = 0; z <= L.d; z++) p.push(0, 0.03, z, L.w, 0.03, z);
  grid = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), new THREE.LineBasicMaterial({ color: '#7a4f2a', transparent: true, opacity: 0.35 })); scene.add(grid);
  const m = check(L); note.textContent = m || 'Looks good! Press Play to try it.';
}
function makeGhost() { if (ghost) scene.remove(ghost); ghost = null; if (!erase) { ghost = PIECES[sel].make(); ghost.visible = false; scene.add(ghost); } }
function at(e) {
  const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
  const v = r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); return v && [v.x, v.z];
}
const under = (x, z) => [...L.items].reverse().sort((a, b) => !!PIECES[a.t].flat - !!PIECES[b.t].flat).find(o => { const [a, b] = size(o); return x >= o.x && x < o.x + a && z >= o.z && z < o.z + b; });
function aim(e) {
  const p = at(e); if (!p) return; const it = { t: sel, r: rot }, [w, d] = size(it); it.x = Math.round(p[0] - w / 2); it.z = Math.round(p[1] - d / 2); hover = { p, it };
  const ok = erase ? !!under(...p) : fits(it), u = erase && under(...p), [uw, ud] = u ? size(u) : [w, d], c = u || it; cell.visible = !erase || !!u; cell.scale.set(uw, 1, ud); cell.position.set(c.x + uw / 2, 0.04, c.z + ud / 2); cell.material.color.set(erase || !ok ? '#dd5b42' : '#4f9d7c');
  if (ghost) { ghost.visible = true; ghost.position.set(it.x + w / 2, 0.05, it.z + d / 2); ghost.rotation.y = -rot * Math.PI / 2; }
}
function drop(e) {
  if (e.button > 0 && e.button !== 2) return; aim(e); if (!hover) return; const { p, it } = hover, u = under(...p);
  if (erase || e.button === 2) { if (u) { snap(); L.items.splice(L.items.indexOf(u), 1); sfx.nope(); redraw(); } return; }
  if (fits(it)) { snap(); if (PIECES[it.t].single) L.items = L.items.filter(o => o.t !== it.t); L.items.push(it); sfx.grab(); redraw(); }
  else if (u) { snap(); L.items.splice(L.items.indexOf(u), 1); pick(u.t); rot = u.r; sfx.pop(); redraw(); aim(e); }
  else sfx.nope();
}
let cards = {};
function pick(t) { erase = t === 'erase'; if (!erase) { sel = t; } for (const k in cards) cards[k].classList.toggle('on', k === t); makeGhost(); }
function turn() { rot = (rot + 1) % 4; sfx.pop(); }
function resizeRoom(dw, dd) { const n = { w: L.w + dw, d: L.d + dd }; if (n.w < 8 || n.w > 28 || n.d < 7 || n.d > 20) return; snap(); Object.assign(L, n); L.items = L.items.filter(i => { const [w, d] = size(i); return i.x + w <= L.w && i.z + d <= L.d; }); redraw(); }
const key = e => { if (e.key === 'r' || e.key === 'R') turn(); if ((e.ctrlKey || e.metaKey) && e.key === 'z') back(); };
const back = () => { if (undo.length) { L = undo.pop(); redraw(); } };

export function openBuilder(layout, original, thumbs, cb) {
  L = copy(layout); done = cb; undo = []; view.overview = true; rot = 0;
  note = el('div', { className: 'say' }); cards = {};
  const bar = el('div', { className: 'bar' });
  const erC = el('button', { className: 'pc', onclick: () => pick('erase') }, el('div', { innerHTML: '<svg viewBox="0 0 24 24" style="height:50px"><path d="m5 14 8-8 6 6-8 8H8Z" fill="#ef9db0"/><path d="m9 10 6 6M4 20h16"/></svg>' }), 'Eraser'); cards.erase = erC; bar.append(erC);
  for (const t in PIECES) { cards[t] = el('button', { className: 'pc', onclick: () => pick(t) }, el('img', { src: thumbs[t], alt: '' }), PIECES[t].label); bar.append(cards[t]); }
  const file = el('input', { type: 'file', accept: '.json', hidden: true, onchange: async () => { try { const l = JSON.parse(await file.files[0].text()); if (!validLayout(l)) throw 0; snap(); L = copy(l); redraw(); } catch { note.textContent = 'That file is not an office.'; } } });
  const b = (t, f, c = '') => el('button', { textContent: t, onclick: f, className: c });
  const tools = el('div', { className: 'tools' }, b('Play', () => { const m = check(L); if (m) { note.textContent = m; sfx.nope(); return; } save(); close(true); }, 'pri'), b('Turn (R)', turn), b('Undo', back), b('Wider', () => resizeRoom(1, 0)), b('Narrower', () => resizeRoom(-1, 0)), b('Deeper', () => resizeRoom(0, 1)), b('Shallower', () => resizeRoom(0, -1)),
    b('Save', async () => { save(); try { const r = await fetch('save-office', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(L) }); if (!r.ok) throw 0; note.textContent = 'Saved into the game (data/office.json).'; } catch { note.textContent = 'Saved in this browser.'; } }),
    b('Download', () => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(L, null, 1)], { type: 'application/json' })), download: 'office.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }), b('Load', () => file.click()), b('Start over', () => { snap(); L = copy(original); redraw(); }), b('Leave', () => close(false)), file);
  $('builder').replaceChildren(tools, note, bar); $('builder').hidden = false; pick('desk'); redraw();
  const c = renderer.domElement; c.addEventListener('pointermove', aim); c.addEventListener('pointerdown', drop); addEventListener('keydown', key);
}
function save() { try { localStorage.setItem('larp-office-1', JSON.stringify(L)); } catch {} }
function close(play) {
  const c = renderer.domElement; c.removeEventListener('pointermove', aim); c.removeEventListener('pointerdown', drop); removeEventListener('keydown', key);
  scene.remove(grid); if (ghost) scene.remove(ghost); ghost = null; cell.visible = false; hover = null; $('builder').hidden = true; view.overview = false; done(play ? copy(L) : null);
}
