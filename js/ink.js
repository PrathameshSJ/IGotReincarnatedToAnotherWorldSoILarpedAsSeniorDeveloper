// Everything drawn by hand: manga heads, speed lines, brush wipes. Redrawn 12 times a second so the lines "boil" like real animation.
import { CAST } from './models.js';
import { $ } from './ui.js';
import { sfx } from './audio.js';

export const INK = '#1d1520'; const R = (a = 1) => (Math.random() - 0.5) * 2 * a, TAU = Math.PI * 2;
function ring(g, pts, fill, lw = 5) { g.beginPath(); const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.moveTo(...m(pts[n - 1], pts[0])); for (let i = 0; i < n; i++) g.quadraticCurveTo(...pts[i], ...m(pts[i], pts[(i + 1) % n])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } }
const oval = (g, x, y, rx, ry, fill, lw, rot = 0, j = 1.6) => ring(g, Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, u = Math.cos(a) * rx * 1.045 + R(j), v = Math.sin(a) * ry * 1.045 + R(j); return [x + u * Math.cos(rot) - v * Math.sin(rot), y + u * Math.sin(rot) + v * Math.cos(rot)]; }), fill, lw);
const poly = (g, p, fill, lw = 5) => { g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + R(1.2), y + R(1.2))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); } };
const line = (g, x, y, a, b, w = 5, c = INK) => { g.beginPath(); g.moveTo(x + R(), y + R()); g.quadraticCurveTo((x + a) / 2 + R(3), (y + b) / 2 + R(3), a + R(), b + R()); g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = c; g.stroke(); };

/* a manga head, about 200 units wide, centred on 0,0. mood: shock, angry, smug, cry, ok */
export function head(g, id, mood = 'shock') {
  const c = CAST[id], k = c.kind, F = c.fur, P = c.pale, W = { frog: 112, pig: 106, bear: 106, elephant: 98 }[k] || 100, both = f => { f(1); f(-1); };
  g.save(); g.lineJoin = 'round';
  both(s => {
    if (['bear', 'panda', 'tiger'].includes(k)) { oval(g, 74 * s, -78, 34, 34, k === 'panda' ? INK : F, 6); if (k !== 'panda') oval(g, 76 * s, -76, 17, 17, P, 3); }
    if (k === 'cat' || k === 'fox' || k === 'raccoon') { const h = k === 'fox' ? 168 : 146; poly(g, [[92 * s, -30], [84 * s, -h], [22 * s, -84]], F, 6); poly(g, [[76 * s, -66], [76 * s, -h + 34], [44 * s, -84]], k === 'fox' ? INK : '#f0a6a0', 0); }
    if (k === 'bunny') { oval(g, 42 * s, -140, 25, 74, F, 6, 0.16 * s); oval(g, 42 * s, -136, 11, 54, '#f0a6a0', 0, 0.16 * s); }
    if (k === 'mouse') { oval(g, 92 * s, -78, 54, 54, F, 6); oval(g, 92 * s, -76, 33, 33, '#f0b6b6', 3); }
    if (k === 'elephant') { oval(g, 124 * s, -6, 62, 78, F, 6, 0.16 * s); oval(g, 126 * s, -2, 40, 54, '#ecb9b2', 3, 0.16 * s); }
    if (k === 'pig') poly(g, [[86 * s, -44], [94 * s, -116], [32 * s, -84]], '#e58d84', 6);
    if (k === 'dog') oval(g, 100 * s, -8, 28, 66, '#b57f3f', 6, -0.16 * s);
    if (k === 'goat') { oval(g, 112 * s, 0, 40, 18, F, 6, 0.4 * s); ring(g, [[34 * s, -84], [52 * s, -150], [104 * s, -164], [122 * s, -118], [102 * s, -128], [82 * s, -118], [70 * s, -78]], '#a98b66', 6); }
  });
  if (k === 'chick') [-16, 0, 16].forEach(x => line(g, x / 2, -86, x * 1.5, -124, 9, INK));
  oval(g, 0, 0, W, 92, F, 7);
  if (k === 'penguin') both(s => oval(g, 34 * s, 6, 48, 60, P, 0)); if (k === 'raccoon') both(s => oval(g, 44 * s, -4, 46, 30, '#3d3a42', 0, 0.25 * s)); if (k === 'panda') both(s => oval(g, 44 * s, 0, 32, 40, INK, 0, 0.35 * s));
  if (k === 'tiger') { both(s => { line(g, 98 * s, -8, 66 * s, -4, 9); line(g, 94 * s, 20, 66 * s, 16, 9); }); [-24, 0, 24].forEach(x => line(g, x, -86, x * 0.7, -52, 10)); } if (k === 'cat') [-20, 0, 20].forEach(x => line(g, x, -86, x * 0.7, -60, 7));
  if (k === 'goat') oval(g, 0, -84, 48, 22, '#fff', 5);
  // eyes
  const ey = k === 'frog' ? -84 : -8, ex = k === 'frog' ? 50 : 44, big = mood === 'shock' ? 36 : 28; if (k === 'frog') both(s => oval(g, ex * s, ey, 42, 42, F, 6));
  both(s => {
    const x = ex * s; if (c.acc === 'patch' && s < 0) { oval(g, x, ey, 34, 34, INK, 4); line(g, x - 20, ey - 28, 80, -76, 8); return; }
    if (mood === 'smug') { ring(g, [[x - 26, ey], [x, ey - 12], [x + 26, ey], [x, ey + 14]], '#fff', 5); oval(g, x, ey, 8, 9, INK, 0); line(g, x - 28, ey - 6, x + 28, ey - 6 + 2 * s, 8); }
    else { oval(g, x, ey, big, big * 1.15, '#fff', 6); oval(g, x + R(1.5), ey + R(1.5), mood === 'shock' ? 7 : 15, mood === 'shock' ? 8 : 18, INK, 0); if (mood !== 'shock') oval(g, x + 5, ey - 7, 5, 5, '#fff', 0); }
    if (mood === 'angry') line(g, x + 32 * s, ey - 50, x - 26 * s, ey - 28, 12); if (mood === 'shock') line(g, x - 20, ey - 58 - 6 * s, x + 20, ey - 58 + 6 * s, 7); if (mood === 'cry') { line(g, x - 24, ey - 40 + 8 * s, x + 24, ey - 40 - 8 * s, 7); ring(g, [[x - 9, ey + 30], [x + 9, ey + 30], [x + 13, ey + 92], [x - 13, ey + 92]], '#8fd8ff', 4); }
  });
  if (c.acc === 'boss' && mood !== 'shock') both(s => ring(g, [[(ex - 38) * s, ey - 22], [(ex + 38) * s, ey - 26], [(ex + 30) * s, ey + 20], [(ex - 28) * s, ey + 20]], INK, 5));
  if (k === 'goat' || c.acc === 'glasses') { g.lineWidth = 7; both(s => oval(g, ex * s, ey, 43, 45, null, 8)); line(g, -5, ey, 5, ey, 8); }
  // nose, mouth, trunk
  const open = mood === 'shock' || mood === 'angry' || mood === 'cry', my = 54;
  if (k === 'elephant') { ring(g, [[-24, 20], [24, 20], [28, 74], [44, 104], [22, 128], [-8, 112], [-24, 70]], F, 6); [44, 62, 80].forEach(y => line(g, -14, y, 16, y + 2, 4)); }
  else if (k === 'penguin' || k === 'chick') { poly(g, [[-26, 28], [26, 28], [0, open ? 40 : 58]], '#f0a02c', 6); if (open) poly(g, [[-20, 46], [20, 46], [0, 78]], '#f0a02c', 6); }
  else {
    if (!['frog', 'chick'].includes(k)) oval(g, 0, 48, k === 'pig' ? 34 : 46, k === 'pig' ? 24 : 32, k === 'pig' ? '#e58d84' : P, 4);
    if (k === 'pig') both(s => oval(g, 12 * s, 46, 5, 9, INK, 0)); else if (k !== 'frog') oval(g, 0, 30, 13, 9, k === 'cat' || k === 'bunny' ? '#e0705e' : INK, 0);
    if (open) { oval(g, 0, my + 14, k === 'frog' ? 54 : 26, mood === 'shock' ? 28 : 20, '#8c2a34', 6); oval(g, 0, my + 28, 14, 9, '#f08a86', 0); if (mood === 'angry') poly(g, [[-16, my + 2], [-6, my + 2], [-11, my + 16]], '#fff', 3); } else line(g, -20, my + 6, 24, my, 7);
    if (k === 'goat') poly(g, [[-22, 84], [22, 84], [R(4), 142]], '#fff', 6);
  }
  if (c.acc === 'nightcap') { ring(g, [[-86, -52], [-40, -96], [40, -96], [86, -52], [140, -110], [96, -170], [-20, -150]], '#6f7fc0', 6); oval(g, 146, -104, 20, 20, '#fff', 5); } if (c.acc === 'bandana' || c.acc === 'cap' || c.acc === 'propeller') { g.save(); if (k === 'frog') g.translate(0, -56); ring(g, [[-96, -44], [-70, -104], [0, -124], [70, -104], [96, -44], [0, -62]], '#d9634a', 6); if (c.acc === 'propeller') oval(g, R(4), -132, 50 + R(18), 8, '#5aa6cf', 5); g.restore(); }
  if (c.acc === 'cold') oval(g, 0, 36, 13, 12, '#ff4a3a', 5); if (id === 'Waddles') ring(g, [[-52, -78], [-44, -132], [44, -132], [52, -78]], '#c94f3d', 6);
  // hatching and sweat
  for (let i = 0; i < 5; i++) line(g, 54 + i * 9, 56 - i * 9, 66 + i * 8, 34 - i * 9, 3); if (mood === 'shock') ring(g, [[-96, -66], [-84, -40], [-96, -26], [-108, -40]], '#8fd8ff', 5);
  g.restore();
}
export function rays(g, x, y, r0, r1, n, c) { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * TAU, w = 0.004 + Math.random() * 0.022, q = r0 * (0.75 + Math.random() * 0.7); g.beginPath(); g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.lineTo(x + Math.cos(a - w) * r1, y + Math.sin(a - w) * r1); g.lineTo(x + Math.cos(a + w) * r1, y + Math.sin(a + w) * r1); g.fill(); } }
export function word(g, t, x, y, size, rot, fill = '#fff', edge = INK, max = 1e4) { g.save(); g.translate(x + R(1.5), y + R(1.5)); g.rotate(rot + R(0.006)); g.transform(1, 0, -0.16, 1, 0, 0); g.font = `900 ${size}px Zen, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(t).width; if (w > max) g.scale(max / w, max / w); g.lineJoin = 'round'; g.lineWidth = size * 0.34; g.strokeStyle = edge; g.strokeText(t, 0, 0); g.lineWidth = size * 0.1; g.strokeStyle = '#fff'; if (fill !== '#fff') g.strokeText(t, 0, 0); g.fillStyle = fill; g.fillText(t, 0, 0); g.restore(); }
// ragged brush strokes that cover the screen from k = 0 to 1
function brush(g, W, H, k, c) { const n = 6, h = H / n; g.fillStyle = c; for (let i = 0; i < n; i++) { const q = Math.max(0, Math.min(1, k * 1.9 - i * 0.15)); if (!q) continue; const L = i % 2, e = (W + 260) * q - 130; g.beginPath(); const y0 = i * h - h * 0.32, y1 = (i + 1) * h + h * 0.32; const X = v => (L ? W - v : v); g.moveTo(X(-200), y0); for (let j = 0; j <= 9; j++) g.lineTo(X(e + (j % 2 ? 90 : -30) * Math.random() + R(26)), y0 + (y1 - y0) * j / 9); g.lineTo(X(-200), y1); g.closePath(); g.fill(); } }

const cv = () => $('ink'); let job = null, last = 0;
function size() { const c = cv(), d = Math.min(devicePixelRatio || 1, 1.5); if (c.width !== Math.round(innerWidth * d)) c.width = Math.round(innerWidth * d); if (c.height !== Math.round(innerHeight * d)) c.height = Math.round(innerHeight * d); const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return g; }
function end() { const j = job; job = null; cv().hidden = true; cv().style.pointerEvents = 'none'; j?.done?.(); }
function loop(now) {
  if (!job) return; requestAnimationFrame(loop); if (now - last < 83) return; last = now; const t = (now - job.t0) / 1000, g = size(), W = innerWidth, H = innerHeight; g.clearRect(0, 0, W, H); job.draw(g, W, H, t); if (t > job.len) end();
}
function run(j) { if (job) { const d = job.done; job = null; d?.(); } job = Object.assign(j, { t0: performance.now() }); cv().hidden = false; last = 0; requestAnimationFrame(loop); }

/** Full-screen alert. who = [id, ...] heads; the first one shouts. */
export function alert(title, sub, who, color, cb) {
  sfx.whoosh(); setTimeout(sfx.whack, 260); setTimeout(sfx.alert, 330); cv().style.pointerEvents = 'auto'; cv().onpointerdown = () => { if (job && performance.now() - job.t0 > 700) job.t0 = Math.min(job.t0, performance.now() - 2650); };
  run({ len: 3.05, done: cb, draw(g, W, H, t) {
    if (t < 0.34) { brush(g, W, H, t / 0.34, INK); return; }
    const tall = H > W, cx = W / 2, cy = H * (tall ? 0.42 : 0.5), S = Math.min(W, H); g.fillStyle = color; g.fillRect(0, 0, W, H); rays(g, cx, cy, S * 0.42, W + H, 64, INK); rays(g, cx, cy, S * 0.5, W + H, 26, '#fff');
    g.fillStyle = '#ffffff30'; for (let y = 0; y < H; y += 16) for (let x = (y / 16 % 2) * 8; x < W; x += 16) { const q = Math.abs(y - cy) / H * 9; if (q > 1.2) { g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); } }
    const pop = Math.min(1, (t - 0.34) / 0.18), z = 1 + (1 - pop) * 1.6 + Math.sin(t * 2) * 0.015;
    who.slice(1).forEach((id, i, a) => { const s = i % 2 ? 1 : -1, r = Math.floor(i / 2), e = Math.min(1, Math.max(0, t - 0.5 - i * 0.07) / 0.15); if (!e) return; g.save(); g.translate(cx + s * (tall ? W * (0.33 - r * 0.02) : W * (0.27 + r * 0.14)), cy + (tall ? (r - 0.5) * S * 0.62 : (r % 2 ? S * 0.2 : -S * 0.06)) + (1 - e) * 200); g.rotate(s * 0.14); const q = S / (tall ? 760 : 700); g.scale(q * e, q * e); head(g, id, 'shock'); g.restore(); });
    g.save(); g.translate(cx, cy); g.rotate(-0.05); g.scale(z * S / 430, z * S / 430); head(g, who[0], 'angry'); g.restore();
    const ty = H * (tall ? 0.76 : 0.8), q = Math.min(1, Math.max(0, t - 0.62) / 0.14); if (q > 0) { poly(g, [[-20, ty - S * 0.13], [W + 20, ty - S * 0.19], [W + 20, ty + S * 0.12], [-20, ty + S * 0.17]], INK, 0); word(g, title, cx, ty - S * 0.02, S * 0.17 * (2.2 - 1.2 * q), -0.035, '#ffe14d', '#c9281f', W * 0.92); if (sub && q >= 1) word(g, sub, cx, ty + S * 0.105, S * 0.05, -0.035, '#fff', INK, W * 0.86); }
    if (t > 2.65) { g.globalCompositeOperation = 'destination-out'; brush(g, W, H, (t - 2.65) / 0.36, '#000'); g.globalCompositeOperation = 'source-over'; }
  } });
}
/** A quick diagonal strip across the screen. Never blocks play. */
export function cutin(id, text, mood = 'ok', color = '#f3bd3f') {
  if (job?.done) return; const n = 1.5;
  run({ len: n, draw(g, W, H, t) { const k = t < 0.18 ? t / 0.18 : t > n - 0.2 ? (n - t) / 0.2 : 1, h = Math.min(150, H * 0.2), y = H * 0.36, w = W * Math.max(0, k); g.save(); g.translate(t > 1 ? W - w : 0, 0); poly(g, [[-20, y - h * 0.5], [w + 20, y - h * 0.72], [w - 20, y + h * 0.5], [-20, y + h * 0.66]], color, 7); g.beginPath(); g.rect(0, y - h, w, h * 2); g.clip(); for (let i = 0; i < 16; i++) { const a = y + R(h * 0.55), x = Math.random() * W; line(g, x, a, x + 90 + Math.random() * 220, a - 8, 3, '#fff'); } g.save(); g.translate(Math.min(W * 0.2, 210), y - 4); g.rotate(-0.08); const q = h / 200; g.scale(q, q); head(g, id, mood); g.restore(); word(g, text, W * 0.57, y - 2, Math.min(62, W * 0.075), -0.035, '#fff', INK, W * 0.62); g.restore(); } });
}
export const busy = () => !!job;
