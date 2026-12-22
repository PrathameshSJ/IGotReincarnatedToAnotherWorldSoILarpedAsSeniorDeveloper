// Points, the skill tree, and the folder about everybody.
import { SKILLS, BRANCH, BOND, PAGES, LORE } from './lore.js';
import { CAST, NAMES } from './models.js';
import { $, el, icon, btn } from './ui.js';
import { sfx } from './audio.js';
import { head } from './ink.js';

export const P = { score: 0, best: 0, sp: 0, own: [], bag: {}, pages: [] };
export const has = k => P.own.includes(k);
export const reset = () => Object.assign(P, { score: 0, sp: 1, own: [], bag: {}, pages: [] });
export const refill = () => { P.bag = {}; if (has('samosa')) P.bag.samosa = 2; if (has('incense')) P.bag.incense = 1; if (has('cake')) P.bag.cake = 1; };
const can = k => !has(k) && (!SKILLS[k].need || has(SKILLS[k].need)) && P.sp >= SKILLS[k].cost;
export function hud() { $('score').textContent = P.score.toLocaleString('en-IN'); const t = $('treeBtn'); t.classList.toggle('hot', P.sp > 0); t.querySelector('b').textContent = P.sp ? `${P.sp} pt` : 'Skills'; }
export function bagHud(use) { $('bag').replaceChildren(...Object.keys(P.bag).filter(k => P.bag[k] > 0).map((k, i) => el('button', { title: SKILLS[k].name, ariaLabel: SKILLS[k].name, onclick: () => use(k) }, el('span', { innerHTML: icon(SKILLS[k].ic) }), el('em', { textContent: '×' + P.bag[k] }), el('kbd', { textContent: i + 1 })))); }

const where = s => { const a = (-90 + s.br * 120 + (s.item ? 37 : 0)) * Math.PI / 180, r = s.item ? 38 : [0, 18.5, 32.5, 46][s.tier]; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; };
function skills(done, redraw) {
  const web = el('div', { className: 'web' }), info = el('div', { className: 'info' }), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); web.append(svg); let sel = Object.keys(SKILLS).find(can) || 'charm';
  const link = (a, b, on, c) => { const l = document.createElementNS(NS, 'path'), mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.12, my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.12; l.setAttribute('d', `M${a}Q${mx},${my} ${b}`); l.setAttribute('style', `stroke:${on ? c : '#d9c898'};stroke-width:${on ? 1.7 : 1}`); svg.append(l); };
  for (const k in SKILLS) { const s = SKILLS[k]; link(s.need ? where(SKILLS[s.need]) : [50, 50], where(s), has(k), BRANCH[s.br][1]); }
  const c = el('canvas', { width: 220, height: 220 }), g = c.getContext('2d'); g.translate(110, 122); g.scale(0.62, 0.62); head(g, 'hero', P.own.length > 5 ? 'smug' : 'ok'); web.append(c);
  BRANCH.forEach(([n, col], i) => { const a = (-90 + i * 120 - 27) * Math.PI / 180; web.append(el('strong', { textContent: n, style: `left:${50 + Math.cos(a) * 33}%;top:${50 + Math.sin(a) * 33}%;color:${col}` })); });
  const show = k => { sel = k; const s = SKILLS[k]; web.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.k === k)); info.replaceChildren(el('div', {}, el('h3', { textContent: s.name }), el('p', { textContent: s.txt })), has(k) ? el('b', { textContent: 'Learned' }) : btn(can(k) ? `Learn for ${s.cost}` : s.need && !has(s.need) ? `Needs ${SKILLS[s.need].name}` : `Costs ${s.cost}`, () => { if (!can(k)) return sfx.nope(); P.sp -= s.cost; P.own.push(k); if (s.item) P.bag[k] = k === 'samosa' ? 2 : 1; sfx.level(); done(); redraw(); }, can(k) ? '' : 'alt')); };
  for (const k in SKILLS) { const s = SKILLS[k], [x, y] = where(s), b = el('button', { className: `node${s.item ? ' item' : ''}${has(k) ? ' own' : can(k) ? ' can' : ''}`, ariaLabel: s.name, innerHTML: icon(s.ic), style: `left:${x}%;top:${y}%;--c:${BRANCH[s.br][1]}`, onclick: () => { sfx.pop(); show(k); } }); b.dataset.k = k; web.append(b); }
  show(sel); return el('div', { className: 'tree' }, web, info);
}
const FEEL = { '-3': 'Cannot stand', '-2': 'Avoids', '-1': 'Grudge', 0: 'Polite', 1: 'Likes', 2: 'Good friend', 3: 'Best friend' };
const people = faces => el('div', { className: 'folk' }, ...[...NAMES].sort((a, b) => BOND[b].feel - BOND[a].feel).map(n => el('div', {}, el('img', { src: faces[n], alt: '' }), el('div', {}, el('h4', { textContent: n === 'Kevin Jr' ? 'Kevin (the new one)' : n }), el('small', { textContent: `${CAST[n].title}. ${CAST[n].health}` }), el('p', { textContent: BOND[n].why })), el('i', { className: BOND[n].feel > 0 ? 'up' : BOND[n].feel < 0 ? 'down' : '', textContent: FEEL[BOND[n].feel] }))));
const diary = () => el('div', { className: 'folk diary' }, el('p', { textContent: P.pages.length === 6 ? 'You found all of it.' : `Pages of Gopal's diary are lying around the office. Found ${P.pages.length} of 6.` }), ...PAGES.map(([h, t], i) => P.pages.includes(i) ? el('div', {}, el('div', {}, el('h4', { textContent: h }), el('p', { textContent: t }))) : null));
export function folder(faces, changed, tab = 'Skills') {
  const root = el('div', { className: 'card wide' }), draw = t => { tab = t; root.replaceChildren(el('div', { className: 'ftabs' }, ...['Skills', 'People', 'Diary'].map(k => el('button', { className: k === t ? 'on' : '', textContent: k, onclick: () => { sfx.pop(); draw(k); } })), el('span', { textContent: `${P.sp} ${P.sp === 1 ? 'point' : 'points'}` })), t === 'Skills' ? skills(changed, () => draw('Skills')) : t === 'People' ? people(faces) : diary()); }; draw(tab); return root;
}
