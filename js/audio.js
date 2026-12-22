// All sound is synthesised: animal babble, jingles, a slow marimba loop for the office and drifting pads for the story.
let ac, master, music, timer, step = 0, next = 0;
export const sound = { muted: false, dream: false };
export function unlock() {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination); music = ac.createGain(); music.gain.value = 0.32; music.connect(master); }
  if (ac.state === 'suspended') ac.resume();
}
export function mute(m) { sound.muted = m; if (master) master.gain.value = m ? 0 : 0.5; }
const hz = n => 440 * 2 ** ((n - 69) / 12);
function note(f, t, d, v = 0.2, type = 'sine', out = master, slide = 0) {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02);
}
function hiss(t, d, v, f = 6000, out = master) {
  if (!ac) return; const n = ac.createBufferSource(), b = ac.createBuffer(1, Math.ceil(ac.sampleRate * d), ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
  const fl = ac.createBiquadFilter(), g = ac.createGain(); fl.type = 'bandpass'; fl.frequency.value = f; g.gain.value = v; n.buffer = b; n.connect(fl).connect(g).connect(out); n.start(t);
}
const seq = (ns, gap, d, v, type) => ac && ns.forEach((n, i) => note(hz(n), ac.currentTime + i * gap, d, v, type));
export const sfx = {
  babble(ch, pitch) { if (!ac || !/[a-z]/i.test(ch)) return; const k = ch.toLowerCase().charCodeAt(0) - 97; note((260 + (k % 13) * 17) * pitch, ac.currentTime, 0.065, 0.13, 'triangle', master, k % 2 ? 1.18 : 0.88); },
  alert: () => { seq([69, 75, 69, 75, 81], 0.1, 0.22, 0.3, 'sawtooth'); if (ac) hiss(ac.currentTime, 0.5, 0.4, 500); }, thunk() { if (ac) { hiss(ac.currentTime, 0.05, 0.6, 900); note(120, ac.currentTime, 0.12, 0.5, 'triangle', master, 0.6); } }, level: () => seq([72, 79, 84, 91, 96], 0.08, 0.35, 0.18, 'triangle'), slip() { if (ac) note(900, ac.currentTime, 0.4, 0.2, 'sine', master, 0.25); },
  pop: () => seq([79, 86], 0.05, 0.12, 0.2, 'sine'), alarm: () => seq([76, 71, 76], 0.09, 0.14, 0.2, 'triangle'), scan: () => seq([84, 88, 91, 96], 0.07, 0.1, 0.1, 'sine'),
  grab: () => seq([67, 74], 0.06, 0.14, 0.22, 'triangle'), fixed: () => seq([72, 76, 79, 84], 0.07, 0.24, 0.22, 'triangle'), miss: () => seq([60, 56, 51], 0.14, 0.3, 0.22, 'sawtooth'),
  whack() { if (!ac) return; const t = ac.currentTime; note(170, t, 0.16, 0.5, 'sine', master, 0.4); hiss(t, 0.09, 0.4, 1400); }, step() { if (ac) hiss(ac.currentTime, 0.035, 0.07, 900); },
  whoosh() { if (ac) { hiss(ac.currentTime, 1.1, 0.35, 700); note(180, ac.currentTime, 1.1, 0.12, 'sine', master, 3.2); } }, thunder() { if (ac) { hiss(ac.currentTime, 1.4, 0.7, 180); note(55, ac.currentTime, 1.1, 0.4, 'triangle', master, 0.5); } }, holy: () => seq([72, 76, 79, 84, 88, 91], 0.11, 1.5, 0.12, 'sine'), key() { if (ac) hiss(ac.currentTime, 0.025, 0.12, 3200); },
  bell: () => seq([84, 79, 84, 88], 0.13, 0.7, 0.16, 'sine'), tick() { if (ac) note(1500, ac.currentTime, 0.03, 0.08, 'square'); }, nope: () => seq([58, 55], 0.09, 0.14, 0.18, 'square'),
};
const CH = [[48, [64, 67, 71, 72]], [45, [64, 67, 69, 72]], [50, [65, 69, 72, 74]], [43, [65, 67, 71, 74]]], PAT = [0, -1, 2, 1, -1, 3, 2, -1, 1, 2, -1, 3, -1, 2, 0, -1];
export function startMusic(dream = false) {
  stopMusic(); if (!ac) return; sound.dream = dream; next = ac.currentTime + 0.1; step = 0;
  timer = setInterval(() => {
    if (document.hidden) { next = ac.currentTime + 0.1; return; }
    while (next < ac.currentTime + 0.15) {
      const [bass, ch] = CH[(step >> 4) % 4], s = step % 16, sp = 60 / (sound.dream ? 58 : 82) / 4, t = next + (s % 2 ? sp * 0.24 : 0);
      if (sound.dream) {
        if (s === 0) [bass - 12, bass, ...ch.slice(0, 3)].forEach((n, i) => note(hz(n), t + i * 0.05, sp * 17, i < 2 ? 0.3 : 0.12, 'sine', music));
        if (s % 6 === 2) note(hz(ch[(step * 7) % 4] + 24), t, 1.6, 0.11, 'sine', music);
        next += sp; step++; continue;
      }
      if (s % 8 === 0 || s === 6 || s === 14) note(hz(bass), t, 0.34, 0.55, 'triangle', music);
      const p = PAT[(s + ((step >> 6) % 2) * 3) % 16]; if (p >= 0) { note(hz(ch[p] + 12), t, 0.22, 0.32, 'sine', music); note(hz(ch[p] + 24), t, 0.07, 0.1, 'sine', music); }
      if (s % 4 === 2) hiss(t, 0.04, 0.24, 7000, music); if (s % 8 === 4) hiss(t, 0.07, 0.34, 2200, music);
      if (s === 0) ch.slice(0, 3).forEach(n => note(hz(n), t, 0.8, 0.09, 'triangle', music));
      next += sp; step++;
    }
  }, 40);
}
export function stopMusic() { clearInterval(timer); }
