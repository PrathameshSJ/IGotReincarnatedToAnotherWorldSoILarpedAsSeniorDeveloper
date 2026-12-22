// The talking parts: chat panes, the coworker's IDE, ChampakGPT, and how advice travels between them.
import { $, el, icon } from './ui.js';
import { sfx } from './audio.js';
import { CAST } from './models.js';
import * as AI from './ai.js';
import { STATION, HELLO, SMALLTALK, GOPAL, recall, pick, shuffle } from './story.js';
import { BOND, HELLO2 } from './lore.js';
import { has } from './skills.js';
Object.assign(HELLO, HELLO2);

const wait = ms => new Promise(r => setTimeout(r, ms));
const chirp = (t, pitch) => [...t].slice(0, 24).forEach((c, i) => setTimeout(() => sfx.babble(c, pitch), i * 46));

/* ---------- a chat pane: log, quick lines, text box ---------- */
export function pane(placeholder, onSend, cls = '') {
  const log = el('div', { className: 'log' }), chips = el('div', { className: 'chips' }), inp = el('input', { placeholder, maxLength: 220, enterKeyHint: 'send', autocomplete: 'off' }); let busy = false;
  const send = t => { t = t.trim(); if (!t || busy) return; inp.value = ''; onSend(t); };
  const root = el('div', { className: 'pane ' + cls }, log, chips, el('form', { onsubmit: e => { e.preventDefault(); send(inp.value); } }, inp, el('button', { className: 'send', ariaLabel: 'Send', innerHTML: '<svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></svg>' })));
  const down = () => { log.scrollTop = 1e6; requestAnimationFrame(() => { log.scrollTop = 1e6; }); };
  return { root, log, inp, get busy() { return busy; },
    add(t, me, extra) { const d = el('div', { className: me ? 'me' : '' }, el('span', { textContent: t })); if (extra) d.append(extra); log.append(d); down(); return d; },
    think() { busy = true; root.classList.add('busy'); const d = el('div', { className: 'dots', innerHTML: '<i></i><i></i><i></i>' }); log.append(d); down(); return () => { d.remove(); busy = false; root.classList.remove('busy'); }; },
    chips(list) { chips.replaceChildren(...list.map(([t, fn, c]) => el('button', { textContent: t, className: c || '', onclick: () => { if (!busy) { sfx.pop(); fn(); } } }))); down(); } };
}

/* ---------- memory ---------- */
export const newMemory = () => ({ log: [], notes: [], gossip: [], said: [], fixed: [] });
export const keep = (arr, v, n) => { if (v && !arr.includes(v)) { arr.push(v); while (arr.length > n) arr.shift(); } };
const logTo = (m, t, me) => { m.log.push(me ? { me: true, t } : { t }); while (m.log.length > 40) m.log.shift(); };

/* ---------- talking to a coworker, with or without a problem on screen ---------- */
const words = s => new Set((s.toLowerCase().match(/[a-z0-9_]{3,}/g) || []).filter(w => !['the', 'and', 'you', 'your', 'that', 'this', 'with', 'for', 'line', 'put', 'use', 'can', 'did', 'what'].includes(w)));
const overlap = (a, b) => { const x = words(a), y = words(b); let n = 0; x.forEach(w => { if (y.has(w)) n++; }); return y.size ? n / Math.min(4, y.size) : 0; };
const ODD = /\b(human|possess\w*|spirit|who are you|what year|this body|not gopal|my hooves|kevin was right)\b/i;

export function coworker(s, m, p, hooks) {
  const who = s.name, P = pane(p ? `Tell ${who} something` : `Say something to ${who}`, t => say(t));
  const speak = (t, quiet) => { logTo(m, t); P.add(t); if (!quiet) { chirp(t, CAST[who].pitch); s.g.userData.talking = Math.min(3, t.length * 0.045); } hooks.heard?.(t); };
  function menu(extra = []) {
    if (p && p.state === 'open') {
      const st = p.step, list = []; if (st.clueQ && !p.clue) list.push([st.clueQ, () => ask()]);
      if (p.asked) (p.opts ||= shuffle([st.tell, ...st.wrong.slice(has('second') ? 1 : 0)])).forEach(o => list.push([o, () => advise(o, o === st.tell), 'tell']));
      P.chips(list);
    } else if (extra.length) P.chips(extra.map(t => [t, () => say(t)]));
    else { const b = BOND[who], l = shuffle(SMALLTALK).slice(0, 1); if (b) l.push([...b.right, m.warm ? -1 : -6, 1], [...b.wrong, 12]); P.chips(shuffle(l).map(([t, a, x, w]) => [t, () => { mine(t); if (w && !m.warm) { m.warm = true; hooks.score?.(40, 'Very Gopal'); } reply(a, x); }])); }
  }
  const mine = t => { logTo(m, t, true); P.add(t, true); };
  async function reply(a, x) { const off = P.think(); await wait(500); off(); speak(a); hooks.suspect(x, who); keep(m.said, null); menu(); }
  async function ask() { mine(p.step.clueQ); const off = P.think(); await wait(650); off(); p.clue = true; speak(p.step.clue); hooks.clue?.(); menu(); }
  async function advise(t, ok) {
    if (P.busy || p.state !== 'open') return; mine(t); const off = P.think(); await wait(800); off();
    if (ok) return solved(); if (p.opts) p.opts = p.opts.filter(o => o !== t);
    speak(pick(['Hm. That does not sound like you, Gopal.', 'I tried it. Now it is worse, and it is looking at me.', 'Are you sure? The real Gopal would have known this one.'], 'no')); sfx.nope(); hooks.suspect(p.check ? 22 : 11, who); menu();
  }
  function solved() { speak(pick(p.check ? ['That is right. Writing it down.'] : ['Oh! Let me try that.', 'Typing it now. Slowly. With one finger.', 'Yes. That sounds like something you would say.'], 'yes')); P.chips([]); hooks.solved(); }
  async function say(t) {
    if (P.busy) return; mine(t); keep(m.said, t.length > 110 ? t.slice(0, 110).replace(/\s+\S*$/, '') + '...' : t, 5); const off = P.think(); let r = null;
    try { r = await AI.npc(who, { ...m, log: m.log.slice(0, -1) }, t, p?.state === 'open' ? p : null); } catch { await wait(500); }
    off(); if (!P.root.isConnected) return;
    if (r) {
      keep(m.notes, r.remember, 10); hooks.suspect([-3, 0, 3, 8, 16][r.suspicion + 1], who); if (r.clue) p.clue = true;
      if (r.solved && p.state === 'open') { speak(r.say); P.chips([]); hooks.solved(); return; }
      speak(r.say); if (r.clue) hooks.clue?.(); menu(r.replies); return;
    }
    if (ODD.test(t)) { speak('That is a strange thing to say, Gopal. Very strange.'); hooks.suspect(14, who); return menu(); }
    if (p?.state === 'open') {
      if (overlap(t, p.step.tell) >= 0.5 && overlap(t, p.step.tell) > Math.max(...p.step.wrong.map(w => overlap(t, w)))) return solved();
      if (p.step.clueQ && !p.clue && /\?|change|rename|which|who|when|how|where/i.test(t)) { p.clue = true; speak(p.step.clue); hooks.clue?.(); return menu(); }
      speak(pick(['I nodded, but I did not follow that. Say it simpler?', 'Is that the fix, or are we just talking? Both are fine.'], 'huh')); return menu();
    }
    const hit = SMALLTALK.find(x => overlap(t, x[0]) >= 0.5); speak(hit ? hit[1] : recall(who, { ...m, said: m.said.slice(0, -1) }) || pick(HELLO[who], who)); if (hit) hooks.suspect(hit[2], who); menu();
  }
  m.log.slice(-6).forEach(h => P.add(h.t, h.me));
  if (p && !p.told) { p.told = true; speak(p.step.say); } else if (!p) speak(recall(who, m) || pick(HELLO[who], who));
  menu(); return Object.assign(P, { advise, speak, menu });
}

/* ---------- ChampakGPT ---------- */
export function champak(log, p, hooks) {
  const P = pane('Ask ChampakGPT', t => typed(t));
  const put = (t, sure, tell, ok, silent) => {
    if (!silent) { log.push({ t, sure, tell, ok, pid: p?.def.file }); while (log.length > 80) log.shift(); chirp(t, 1.9); }
    const x = el('div', { className: 'under' }); if (sure) x.append(el('small', { textContent: `${sure}% sure` }));
    if (tell && p && hooks.tell) x.append(el('button', { textContent: `Tell ${p.who} this`, onclick: () => { if (p.state === 'open') hooks.tell(tell, ok); } })); P.add(t, false, x.childNodes.length ? x : null);
  };
  const mine = t => { log.push({ me: true, t }); P.add(t, true); };
  function menu() {
    if (!p) return P.chips([['Who am I supposed to be?', () => canned('Who am I supposed to be?', `You are Gopal, senior developer. ${pick(GOPAL.map(g => 'He ' + g), 'g')}. Drop that into a chat and they will relax.`)], ['What should I do now?', () => canned('What should I do now?', hooks.next())], ['Who do I hate?', () => canned('Who do I hate?', 'Badshah, loudly. He stole your login page and your office. You also avoid Jalebi, and hold grudges against Miso and Pogo. Bhola the janitor is your best friend.')], ['What is my story?', () => canned('What is my story?', 'You built the login page in 2009. Badshah put his name on it. You have lived in the store room with Bhola ever since. The printer ate your resignation.')]]);
    if (p.state === 'errand') return P.chips([['What now?', () => canned('What now?', `${STATION[p.def.errand].todo}. Follow the green arrow.`)]]);
    if (p.state !== 'open') return P.chips([]);
    const l = [[p.asked ? 'So what is wrong here?' : 'What is wrong here?', () => scripted('What is wrong here?')]]; if (p.bluffed && !p.doubted) l.unshift(['Are you sure about that?', () => { p.doubted = true; scripted('Are you sure about that?'); }]); else if (p.asked) l.push(['Say it simpler.', () => scripted('Say it simpler.')]); P.chips(l);
  }
  async function canned(q, a) { mine(q); const off = P.think(); await wait(600); off(); put(a, 0); menu(); }
  async function scripted(q) {
    mine(q); const off = P.think(), st = p.step; await wait(900); off(); p.asked = true;
    if (st.clueQ && !p.clue) put(`I can see it break, but not why. Ask ${p.who}: "${st.clueQ}"`, 34);
    else if (st.bluff && !p.doubted) { p.bluffed = true; put(st.bluff + (has('sniff') ? ' (Honestly? I am guessing. Ask me if I am sure.)' : ''), has('sniff') ? 9 : 58, st.bluffTell, false); }
    else put(q.startsWith('Say it') ? `Just say this: "${st.tell}"` : st.ai, 97, st.tell, true);
    menu(); hooks.asked?.();
  }
  async function typed(t) {
    if (P.busy) return; mine(t); const off = P.think(); let r = null; if (p) p.asked = true;
    try { r = await AI.champak(log.slice(0, -1), t, p?.state === 'open' ? p : null, hooks.context?.() || ''); } catch { /* use the written answer */ }
    off(); if (!P.root.isConnected) return;
    if (r) { if (p && /sure|certain|really|wrong/i.test(t)) p.doubted = true; put(r.say, p ? r.sure : 0, r.fix ? r.tell || p.step.tell : null, true); menu(); hooks.asked?.(); }
    else if (p?.state === 'open') { log.pop(); P.log.lastChild.remove(); if (/sure|certain|really|wrong/i.test(t)) p.doubted = true; scripted(t); }
    else { const n = Object.keys(BOND).find(k => t.toLowerCase().includes(k.toLowerCase())); put(n ? `${n}: ${BOND[n].why} Say something like "${BOND[n].right[0]}"` : /what|where|do/i.test(t) ? hooks.next() : `Remember, Gopal ${pick(GOPAL, 'g')}.`, 0); menu(); }
  }
  log.slice(-14).forEach(h => h.me ? P.add(h.t, true) : put(h.t, h.sure, p && h.pid === p.def.file ? h.tell : null, h.ok, true));
  if (p && !p.seen) { p.seen = true; put('I can see the screen through your camera. Want me to look?', 0, null, false, true); } else if (!log.length) put('ChampakGPT here. Installed by a flower. Ask me anything, any time.', 0);
  menu(); return Object.assign(P, { menu });
}

/* ---------- the IDE ---------- */
const RX = /(\/\/.*|#(?! ).*|--.*|# .*)|("[^"]*"?|'[^']*'?)|\b(const|let|var|function|async|await|return|if|else|while|for|in|import|from|print|true|false|True|False|None|DELETE|FROM|SELECT|WHERE|RESTORE|COUNT)\b|\b(\d+)\b|(<\/?[a-z0-9]+>)|([A-Za-z_]\w*)(?=\()/g;
function paint(line) { const out = []; let i = 0; for (const m of line.matchAll(RX)) { if (m.index > i) out.push(line.slice(i, m.index)); out.push(el('span', { className: ['c', 's', 'k', 'n', 'k', 'f'][m.slice(1).findIndex(Boolean)], textContent: m[0] })); i = m.index + m[0].length; } out.push(line.slice(i) || (i ? '' : ' ')); return out; }
export function ide(p) {
  const code = el('div', { className: 'code' }), term = el('div', { className: 'term' }), lang = { js: 'JavaScript', py: 'Python', html: 'HTML', sql: 'SQL', form: 'HR form' }[p.def.file.split('.').pop()] || 'Text';
  const root = el('div', { className: 'crt' }, el('div', { className: 'ide' }, el('div', { className: 'tabs' }, el('b', { textContent: p.def.file }), el('i', { textContent: 'notes.txt' }), el('i', { textContent: 'lunch.txt' })), code, term, el('div', { className: 'status' }, el('span', { textContent: `${p.who}'s computer` }), el('span', { textContent: lang }))));
  const line = i => code.children[i].lastChild;
  const draw = () => { code.replaceChildren(...p.lines.map((l, i) => el('div', { className: p.state === 'open' && i === p.step.bad ? 'bad' : '' }, el('u', { textContent: i + 1 }), el('span', {}, ...paint(l))))); };
  const out = (cls, t) => term.replaceChildren(el('small', { textContent: 'TERMINAL' }), el('div', { className: cls, textContent: t }));
  draw(); p.state === 'open' ? out('err', p.step.err) : out('ok', p.def.errand && p.state === 'errand' ? 'Code is fine. Waiting on the real world...' : 'Works!');
  return { root, async fix() { // the coworker types your advice in
    const st = p.step, row = code.children[st.bad]; row.className = 'edit'; const old = p.lines[st.bad], to = st.fix; let same = 0; while (same < old.length && same < to.length && old[same] === to[same]) same++;
    for (let n = old.length; n >= same; n -= 2) { line(st.bad).textContent = old.slice(0, Math.max(same, n)); sfx.key(); await wait(22); }
    for (let n = same; n <= to.length; n++) { line(st.bad).textContent = to.slice(0, n); if (n % 2) sfx.key(); await wait(42); }
    p.lines[st.bad] = to; row.className = 'good'; line(st.bad).replaceChildren(...paint(to)); out('', 'Running...'); await wait(900);
  }, redraw() { draw(); }, out };
}
export const avatar = (src, name) => el('div', { className: 'who' }, el('img', { src, alt: '' }), el('b', { textContent: name }));
