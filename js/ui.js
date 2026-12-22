// DOM bits: icons, speech, Chip's phone, slips, panels.
import { sfx } from './audio.js';
import { CAST } from './models.js';
import { online } from './ai.js';

export const $ = id => document.getElementById(id);
export function el(tag, props = {}, ...kids) { const e = document.createElement(tag); const { style, ...p } = props; Object.assign(e, p); if (style) e.style.cssText = style; e.append(...kids.filter(k => k != null)); return e; }

const P = {
  bang: '<path d="M12 4v10M12 19.4v.2" stroke-width="4.4"/>', question: '<path d="M7.6 8.4a4.4 4.4 0 1 1 6.6 3.8c-1.5.9-2.2 1.6-2.2 3.2M12 19.6v.1" stroke-width="3.4"/>',
  coffee: '<path d="M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z" fill="#dd6a4d"/><path d="M16 11h1.6a2.6 2.6 0 0 1 0 5.2H16M8 5.6c-.9-1.2.9-1.6 0-3M12 5.6c-.9-1.2.9-1.6 0-3"/>',
  manual: '<path d="M5 5.4C5 4 6 3 7.4 3H19v14H7.4A2.4 2.4 0 0 0 5 19.4Z" fill="#d9634a"/><path d="M5 19.4A1.9 1.9 0 0 0 7 21h12v-4M9.4 7.6H15"/>',
  cable: '<path d="M8.4 3v4M13.6 3v4"/><path d="M6 7h10v3.4a5 5 0 0 1-10 0Z" fill="#5aa6cf"/><path d="M11 15.4V18a3 3 0 0 0 3 3h1.4a3 3 0 0 0 3-3v-3"/>',
  duck: '<path d="M3 13.4c2 1 4 .8 6-.4a4.6 4.6 0 1 1 8-3.4c0 1.700-.700 2.600-.700 3.700 2 .7 3 2 3 3.500 0 2.400-2.500 4-7 4C6.700 20.800 3 18.400 3 13.400Z" fill="#ffd23e"/><path d="m17 8.200 4 .9-3.900 1.600" fill="#f08a2c"/><path d="M13.700 8v.1" stroke-width="3"/>',
  server: '<rect x="4" y="3.500" width="16" height="7.600" rx="2" fill="#8ecad0"/><rect x="4" y="13" width="16" height="7.600" rx="2" fill="#8ecad0"/><path d="M7.600 7.300v.1M7.600 16.800v.1M12 7.300h4.500M12 16.800h4.500"/>',
  printer: '<path d="M7 8.500V3h10v5.500M7 17H4.600V10a1.500 1.500 0 0 1 1.500-1.500h11.800a1.500 1.500 0 0 1 1.500 1.500v7H17"/><path d="M7 14h10v7H7Z" fill="#fff"/>',
  talk: '<path d="M4 6.500C4 5 5 4 6.500 4h11C19 4 20 5 20 6.500v7c0 1.500-1 2.500-2.500 2.500H11l-5 4v-4.100C4.700 15.600 4 14.800 4 13.500Z" fill="#fff4"/><path d="M8.500 10v.1M12 10v.1M15.500 10v.1" stroke-width="3"/>',
  give: '<path d="M4 9h16v11H4Z M3 9l2-4h14l2 4M12 5v15"/>', walk: '<path d="M12 4v15M6 13l6 6 6-6"/>',
  heart: '<path d="M12 20S3.500 14.800 3.500 8.900C3.500 6 5.600 4 8 4c1.800 0 3.200 1 4 2.500C12.800 5 14.200 4 16 4c2.400 0 4.500 2 4.500 4.900C20.500 14.800 12 20 12 20Z"/>',
  chip: '<path d="M12 5V2.600"/><rect x="3.500" y="5" width="17" height="13" rx="4.500" fill="#f7e7c4"/><rect x="6.500" y="8" width="11" height="6.500" rx="2.500" fill="#37504f"/><path d="M10 10.700v.8M14 10.700v.8" stroke="#8ff0d8" stroke-width="2"/><path d="M7.500 21h.1M16.500 21h.1" stroke-width="4"/>',
};
export const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.bang}</svg>`;

/* ---------- animal speech with babble ---------- */
let typing = 0;
export function say(who, text, hold = 3.2, onDone) {
  const box = $('talk'), p = box.querySelector('p'); box.querySelector('.tag').textContent = who === 'hero' ? 'You' : who;
  p.textContent = ''; box.hidden = false; const id = ++typing, chars = [...text]; let i = 0;
  const pitch = who === 'Chip' ? 1.9 : (CAST[who]?.pitch || 1);
  const go = () => { if (id !== typing) return; if (i < chars.length) { p.textContent += chars[i]; if (i % 2 === 0) sfx.babble(chars[i], pitch); i++; setTimeout(go, /[.!?,]/.test(chars[i - 1]) ? 60 : 17); } else { onDone?.(); setTimeout(() => { if (id === typing) box.hidden = true; }, hold * 1000); } };
  go(); return chars.length * 0.019;
}
export function hush() { typing++; $('talk').hidden = true; }

/* ---------- Chip's phone ---------- */
let phoneId = 0;
export function phone(nodes, seconds = 0) {
  $('phoneBody').replaceChildren(...[].concat(nodes)); $('phone').hidden = false; $('brainTag').textContent = online() ? 'brain on' : 'offline brain';
  const id = ++phoneId; if (seconds) setTimeout(() => { if (id === phoneId) $('phone').hidden = true; }, seconds * 1000);
}
export function closePhone() { phoneId++; $('phone').hidden = true; }

export function toast(t) { const x = $('toast'); x.classList.remove('on'); x.textContent = t; void x.offsetWidth; x.classList.add('on'); }
export function floatText(t, x, y) { const f = el('div', { className: 'float', textContent: t, style: `left:${x}px;top:${y}px` }); $('marks').append(f); setTimeout(() => f.remove(), 1100); }
export function panel(node, dim = true) { const p = $('panel'); p.className = dim ? 'dim' : ''; p.replaceChildren(node); p.hidden = false; return node; }
export function closePanel() { $('panel').hidden = true; $('panel').replaceChildren(); document.activeElement?.blur?.(); }
export const btn = (t, fn, cls = '') => el('button', { className: 'btn ' + cls, textContent: t, onclick: () => { sfx.pop(); fn(); } });
