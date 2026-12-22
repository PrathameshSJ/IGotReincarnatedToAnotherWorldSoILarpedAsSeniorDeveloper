// DOM bits: icons, toasts, panels.
import { sfx } from './audio.js';
export const $ = id => document.getElementById(id);
export function el(tag, props = {}, ...kids) { const e = document.createElement(tag); const { style, ...p } = props; Object.assign(e, p); if (style) e.style.cssText = style; e.append(...kids.filter(k => k != null)); return e; }
const P = {
  bang: '<path d="M12 4v10M12 19.4v.2" stroke-width="4.4"/>',
  coffee: '<path d="M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z" fill="#dd6a4d"/><path d="M16 11h1.6a2.6 2.6 0 0 1 0 5.2H16M8 5.6c-.9-1.2.9-1.6 0-3M12 5.6c-.9-1.2.9-1.6 0-3"/>',
  manual: '<path d="M5 5.4C5 4 6 3 7.4 3H19v14H7.4A2.4 2.4 0 0 0 5 19.4Z" fill="#d9634a"/><path d="M5 19.4A1.9 1.9 0 0 0 7 21h12v-4M9.4 7.6H15"/>',
  cable: '<path d="M8.4 3v4M13.6 3v4"/><path d="M6 7h10v3.4a5 5 0 0 1-10 0Z" fill="#5aa6cf"/><path d="M11 15.4V18a3 3 0 0 0 3 3h1.4a3 3 0 0 0 3-3v-3"/>',
  duck: '<path d="M3 13.4c2 1 4 .8 6-.4a4.6 4.6 0 1 1 8-3.4c0 1.700-.700 2.600-.700 3.700 2 .7 3 2 3 3.500 0 2.400-2.500 4-7 4C6.700 20.800 3 18.400 3 13.400Z" fill="#ffd23e"/><path d="m17 8.200 4 .9-3.900 1.600" fill="#f08a2c"/><path d="M13.700 8v.1" stroke-width="3"/>',
  server: '<rect x="4" y="3.500" width="16" height="7.600" rx="2" fill="#8ecad0"/><rect x="4" y="13" width="16" height="7.600" rx="2" fill="#8ecad0"/><path d="M7.600 7.300v.1M7.600 16.800v.1M12 7.300h4.500M12 16.800h4.500"/>',
  printer: '<path d="M7 8.500V3h10v5.500M7 17H4.600V10a1.500 1.500 0 0 1 1.500-1.500h11.800a1.500 1.500 0 0 1 1.500 1.500v7H17"/><path d="M7 14h10v7H7Z" fill="#fff"/>',
  talk: '<path d="M4 6.500C4 5 5 4 6.500 4h11C19 4 20 5 20 6.500v7c0 1.500-1 2.500-2.500 2.500H11l-5 4v-4.100C4.700 15.600 4 14.800 4 13.500Z" fill="#fff4"/><path d="M8.500 10v.1M12 10v.1M15.500 10v.1" stroke-width="3"/>',
  screen: '<rect x="3" y="4" width="18" height="12.500" rx="2.500" fill="#fff4"/><path d="m8.500 8-2.300 2.300 2.300 2.300M13 13h4.500M12 16.500V20M8 20.500h8"/>',
  give: '<path d="M4 9h16v11H4Z M3 9l2-4h14l2 4M12 5v15"/>', walk: '<path d="M12 4v15M6 13l6 6 6-6"/>',
  phone: '<rect x="6.500" y="2.500" width="11" height="19" rx="2.800" fill="#5b4538"/><path d="M9 6h6v10H9Z" fill="#ffe07a" stroke-width="1.600"/><path d="M12 8.700v4.600M9.900 11h4.200" stroke="#d9634a" stroke-width="2.200"/>',
  charm: '<path d="M12 20s-8-4.700-8-10.400A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 8 2.400C20 15.300 12 20 12 20Z" fill="#ff9ab0"/><path d="M9 11v.1M15 11v.1M9.500 14c1.500 1.300 3.500 1.300 5 0"/>',
  ear: '<path d="M7 10a5 5 0 0 1 10 0c0 3.500-3.500 4-3.500 7a3 3 0 0 1-5.500 1.500" fill="#f6d6a6"/><path d="M10 10.500a2 2 0 0 1 4 0c0 1.500-2 1.500-2 3"/>', heart: '<circle cx="8" cy="9" r="4" fill="#f3bd3f"/><circle cx="16" cy="9" r="4" fill="#8ecad0"/><path d="M3 20c0-6 10-6 10 0M11 20c0-6 10-6 10 0"/>',
  samosa: '<path d="M12 4c1 0 9 12 9 14s-18 2-18 0S11 4 12 4Z" fill="#e0a04a"/><path d="M9 14v.1M13 11v.1M14 16v.1"/>', nose: '<path d="M13 4c-1 5-6 7-6 11 0 3 3 3 4 2 1 2 5 1.500 6-1" fill="#f6d6a6"/><path d="M3 8c1.500-1 1.500 1 3 0M3 12c1-1 1.500 1 2.500 0"/>', two: '<path d="M4 5h10v8H9l-3 3v-3H4Z" fill="#fff"/><path d="M17 9h3v8h-2v3l-3-3h-4v-1" fill="#8ecad0"/>',
  smoke: '<path d="M12 21v-9M8 21h8"/><path d="M12 12c-3-2 3-3 0-6s1-3 1-3"/>', hoof: '<path d="M8 4h8l3 14H5Z" fill="#c99a62"/><path d="M12 12v6M5 18h14"/>', drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z" fill="#8ecad0"/><path d="m5 20 14-15" stroke="#dd5b42"/>', cake: '<path d="M4 20v-7h16v7Z" fill="#ff9ab0"/><path d="M4 16c3 2 5-2 8 0s5-2 8 0M12 13V8M12 5v.1"/>',
  dart: '<circle cx="11" cy="13" r="8" fill="#fff"/><circle cx="11" cy="13" r="3" fill="#dd5b42"/><path d="m11 13 9-9M17 4v3h3"/>', page: '<path d="M6 3h9l4 4v14H6Z" fill="#fff3c4"/><path d="M9 11h7M9 15h7"/>', star: '<path d="m12 3 2.700 5.800 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8Z" fill="#f3bd3f"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" fill="#fff"/><circle cx="12" cy="12" r="3" fill="#5b4538"/>',
};
export const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.bang}</svg>`;
export function toast(t) { const x = $('toast'); x.classList.remove('on'); x.textContent = t; void x.offsetWidth; x.classList.add('on'); }
export function floatText(t, x, y) { const f = el('div', { className: 'float', textContent: t, style: `left:${x}px;top:${y}px` }); $('marks').append(f); setTimeout(() => f.remove(), 1500); }
export function panel(node, dim = true) { const p = $('panel'); p.className = dim ? 'dim' : ''; p.replaceChildren(node); p.hidden = false; return node; }
export function closePanel() { $('panel').hidden = true; $('panel').replaceChildren(); document.activeElement?.blur?.(); }
export const btn = (t, fn, cls = '') => el('button', { className: 'btn ' + cls, textContent: t, onclick: () => { sfx.pop(); fn(); } });
