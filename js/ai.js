// One small client for every brain. Each caller has a written fallback, so a slow or missing model never blocks the game.
import { CAST } from './models.js';
import { GOPAL } from './story.js';
import { LORE, BOND } from './lore.js';

const GEM = m => `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`;
export const PROVIDERS = {
  gemini:     { label: 'Gemini', test: k => /^(AIza|AQ\.)/.test(k), model: 'gemini-3.1-flash-lite', spare: ['gemini-flash-lite-latest', 'gemini-3.5-flash-lite'] },
  claude:     { label: 'Claude', test: k => k.startsWith('sk-ant-'), model: 'claude-haiku-5-5' },
  openrouter: { label: 'OpenRouter', test: k => k.startsWith('sk-or-'), model: 'openrouter/auto', url: 'https://openrouter.ai/api/v1/chat/completions' },
  dev:        { label: 'Gemini (dev server)', test: () => false, model: 'gemini-3.1-flash-lite', spare: ['gemini-flash-lite-latest', 'gemini-3.5-flash-lite'] },
  custom:     { label: 'My own server', test: () => false, model: '' }, // anything that speaks the OpenAI chat format: Ollama, LM Studio, llama.cpp, a proxy
  ollama:     { label: 'Local model', test: () => false, model: 'qwen3.5:9b', url: 'ollama/api/chat' },
};
// The key lives only in this variable. itch games can share an origin, so it is never written to storage.
export const brain = { provider: null, key: '', model: '', url: '', calls: 0, fails: 0, rest: 0, lastError: '' };
export const chatUrl = u => { u = u.trim().replace(/\/+$/, ''); if (u && !/^https?:/i.test(u)) u = (/^(localhost|127\.|192\.168\.|10\.)/.test(u) ? 'http://' : 'https://') + u; return /\/chat\/completions$/.test(u) ? u : u + (/\/v\d+$/.test(u) ? '' : '/v1') + '/chat/completions'; };
export const detect = key => Object.keys(PROVIDERS).find(p => PROVIDERS[p].test(key.trim())) || null;
export function connect(provider, key = '', model = '', url = '') { Object.assign(brain, { provider, url: url && chatUrl(url), key: key.trim(), model: model.trim() || PROVIDERS[provider]?.model || '', calls: 0, fails: 0, rest: 0, lastError: '' }); }
export const online = () => !!brain.provider && Date.now() > brain.rest; // rests 30s after three failures in a row

function request(model, system, user, schema, max) {
  const P = PROVIDERS[brain.provider], headers = { 'content-type': 'application/json' }; let url = P.url, body;
  if (brain.provider === 'gemini' || brain.provider === 'dev') {
    url = brain.provider === 'dev' ? 'gemini/' + encodeURIComponent(model) : GEM(model); if (brain.key) headers['x-goog-api-key'] = brain.key;
    body = { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { maxOutputTokens: max + 600, responseMimeType: 'application/json', responseJsonSchema: schema } };
  } else if (brain.provider === 'claude') {
    url = 'https://api.anthropic.com/v1/messages'; Object.assign(headers, { 'x-api-key': brain.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' });
    body = { model, max_tokens: max, thinking: { type: 'disabled' }, system, messages: [{ role: 'user', content: user }], output_config: { format: { type: 'json_schema', schema } } };
  } else if (brain.provider === 'ollama') {
    body = { model, stream: false, think: false, keep_alive: '30m', format: schema, options: { num_predict: max, num_ctx: 4096 }, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] };
  } else {
    if (brain.url) url = brain.url; if (brain.key) headers.authorization = 'Bearer ' + brain.key;
    body = { ...(model ? { model } : {}), max_tokens: brain.url ? max + 600 : max, ...(brain.url ? {} : { response_format: { type: 'json_object' } }), messages: [{ role: 'system', content: system + '\nReply with only JSON matching this schema: ' + JSON.stringify(schema) }, { role: 'user', content: user }] };
  }
  return { url, init: { method: 'POST', headers, body: JSON.stringify(body), credentials: 'omit', referrerPolicy: 'no-referrer' } };
}
async function once(model, system, user, schema, max, signal) {
  const { url, init } = request(model, system, user, schema, max), r = await fetch(url, { ...init, signal }), j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error([400, 401, 403].includes(r.status) && !/model/i.test(j.error?.message || '') ? 'That key was refused.' : (j.error?.message || j.error || 'HTTP ' + r.status).toString().slice(0, 140)), { status: r.status });
  const text = j.candidates ? j.candidates[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('') : j.content ? (j.stop_reason === 'end_turn' ? j.content.find(b => b.type === 'text')?.text : null) : j.message?.content ?? j.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty reply'); return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}
// Race: if the first model is slow or busy, a spare one starts too and the first good answer wins.
export function ask(system, user, schema, { max = 300, timeout = 14000 } = {}) {
  if (!online()) return Promise.reject(new Error('offline'));
  const models = [brain.model, ...(PROVIDERS[brain.provider].spare || []).filter(m => m !== brain.model)], ctl = new AbortController();
  return new Promise((res, rej) => {
    let i = 0, live = 0, over = false, timer; const stop = setTimeout(() => end(new Error('It took too long to answer.')), ['ollama', 'custom'].includes(brain.provider) ? 45000 : timeout);
    const end = (err, val) => { if (over) return; over = true; clearTimeout(timer); clearTimeout(stop); ctl.abort(); if (err) { if (++brain.fails >= 3) { brain.rest = Date.now() + 30000; brain.fails = 0; } brain.lastError = err.message; rej(err); } else { brain.calls++; brain.fails = 0; res(val); } };
    const next = () => { clearTimeout(timer); if (over || i >= models.length) return; const m = models[i++]; live++; once(m, system, user, schema, max, ctl.signal).then(v => end(null, v), e => { live--; if ([401, 403].includes(e.status) || (i >= models.length && !live)) end(e); else next(); }); timer = setTimeout(next, 3500); };
    next();
  });
}

const S = props => ({ type: 'object', properties: props, required: Object.keys(props), additionalProperties: false }), str = { type: 'string' }, int = { type: 'integer' }, bool = { type: 'boolean' }, list = { type: 'array', items: str };
export const clean = (s, n = 200) => (typeof s === 'string' && s.trim() ? s.replace(/\s+/g, ' ').replace(/[*_`]{2,}/g, '').trim().slice(0, n) : null);
const WORLD = `Setting: a cosy office run by animals, who let AI do their jobs until they forgot how anything works. Spirits sometimes possess workers. Everyone knows the signs: a possessed worker forgets their job, forgets their own past, or talks strangely. When found out, they get cooked in the big pot (Kevin from accounts was). Gopal is an old goat and the senior developer. Facts about Gopal: he ${GOPAL.join('; he ')}. Gopal's past: ${LORE} The new intern is also called Kevin, and everyone flinches at the name. The washroom floor has been wet since 2011. Tone: warm, dry, funny, family friendly. Plain words a non-programmer understands. No emoji, no markdown.`;
const screen = p => `On the screen, file ${p.file}:\n${p.lines.map((l, i) => `${i + 1}  ${l}`).join('\n')}\nError: ${p.step.err}`;

export const testBrain = () => ask(WORLD, 'You are ChampakGPT, an AI phone app given by a careless flower god to a lost soul now stuck in Gopal\'s body. Greet them in under 14 words.', S({ say: str }), { max: 80, timeout: 25000 });

/* ---- a coworker, with memory ---- */
export async function npc(who, m, text, p) {
  const memory = [m.notes.length && 'You remember about Gopal and your talks: ' + m.notes.join(' | '), m.gossip.length && 'Lately: ' + m.gossip.join(' | '), m.fixed.length && 'Gopal fixed for you: ' + m.fixed.join(', ')].filter(Boolean).join('\n');
  const job = p ? `\nRight now you are stuck. ${screen(p)}\n${p.step.clueQ ? `Private detail you reveal only if asked something like "${p.step.clueQ}": ${p.step.clue}` : ''}\nThe advice that truly fixes it: ${p.step.tell} Set solved to true only if Gopal's newest message gives advice that amounts to that fix, in any wording. If he gives other advice, be doubtful. Set clue to true only if you just revealed the private detail. Never invent the fix yourself.` : '\nThere is no work problem now, so solved and clue are false.';
  const out = await ask(`${WORLD}\nYou are ${who}: ${CAST[who].vibe}. Job: ${CAST[who].title}. Health: ${CAST[who].health} Never mock anybody's health. How Gopal feels about you: ${BOND[who].why} If he treats you very differently from that, find it odd. You are talking to Gopal and do not know he is possessed. Stay in character. Build on what was said before and bring up things you remember when it fits. What Gopal says about his family, feelings, plans and weekend is news to you and true: react to it kindly and never deny it, correct it or make up a different past for him. If he asks what he told you before, answer with exactly that, from the conversation or your memory. Only the listed facts about Gopal can expose him.\n${memory}${job}`,
    `Conversation so far:\n${m.log.slice(-14).map(h => `${h.me ? 'Gopal' : who}: ${h.t}`).join('\n')}\nGopal: ${text}\n\nWrite ${who}'s answer. If Gopal asks what he told you or how he felt, find it in his own lines above or in what you remember, and repeat that, not the general facts about him.\nsay: one or two short sentences, under 32 words.\nreplies: three different short things Gopal could say next, under 8 words each.\nremember: one short fact worth remembering about Gopal or this talk, or an empty string.\nsuspicion: 0 if Gopal sounded like himself, 1 a bit odd, 2 strange, 3 clearly possessed. Ordinary questions and friendly talk are 0. Use -1 if he mentioned something only the real Gopal would.`,
    S({ say: str, replies: list, remember: str, suspicion: int, solved: bool, clue: bool }), { max: 260 });
  const say = clean(out.say, 240); if (!say) throw new Error('Empty reply');
  return { say, replies: (out.replies || []).map(r => clean(r, 60)).filter(Boolean).slice(0, 3), remember: clean(out.remember, 120), suspicion: Math.max(-1, Math.min(3, out.suspicion | 0)), solved: !!p && out.solved === true, clue: !!p && out.clue === true };
}

/* ---- ChampakGPT, the phone ---- */
export async function champak(log, text, p, extra = '') {
  const missing = p?.step.clueQ && !p.clue, job = p ? `The user photographed ${p.who}'s screen. ${screen(p)}\n${p.who} said: ${p.step.say}\n` + (missing ? `You cannot know the cause yet. Tell the user to ask ${p.who}: "${p.step.clueQ}" Set fix to false.` : `The true cause and fix: ${p.step.ai} Advice to pass on: ${p.step.tell}\nExplain it so a non-programmer understands. When you give the fix, set fix to true and put the advice, worded as something Gopal would say to ${p.who}, in tell.`) : 'There is no screen in view. The user may ask you anything at all, about the office, coding, or life outside the game. Really answer it, briefly, then tie it back to staying uncooked if that is natural. Set fix to false.';
  const out = await ask(`${WORLD}\nYou are ChampakGPT, an AI in the phone of a lost soul who woke up in Gopal's body. A flower god installed you. You are helpful, a bit smug, and you want them not to get cooked. You remember the whole chat, across days, and refer back to it. ${extra}\n${job}`,
    `Chat so far:\n${log.slice(-30).map(h => `${h.me ? 'User' : 'You'}: ${h.t}`).join('\n')}\nUser: ${text}\n\nsay: under 45 words, spoken to the lost soul as "you", never to the coworker.\ntell: under 20 words, or empty.\nsure: how sure you are, 0 to 100.`, S({ say: str, tell: str, fix: bool, sure: int }), { max: 260 });
  const say = clean(out.say, 340); if (!say) throw new Error('Empty reply');
  return { say, tell: clean(out.tell, 160), fix: !!p && !missing && out.fix === true, sure: Math.max(1, Math.min(missing ? 40 : 99, out.sure | 0)) };
}

/* ---- coworkers talking to each other ---- */
export async function gossip(a, b, ma, mb) {
  const out = await ask(WORLD, `Write a tiny overheard chat between ${a} (${CAST[a].vibe}) and ${b} (${CAST[b].vibe}). ${a} speaks first and they take turns. 3 or 4 lines, each under 13 words.\nThings on their minds: ${[...ma.notes.slice(-2), ...ma.gossip.slice(-1), ...mb.notes.slice(-2), ...mb.gossip.slice(-1)].join(' | ') || 'lunch, the weather, forgotten skills, small office dramas'}\ntopic: two to four words.`, S({ topic: str, lines: list }), { max: 220, timeout: 20000 });
  const lines = (out.lines || []).map(l => clean(l, 100)?.replace(/^\w+:\s*/, '')).filter(Boolean).slice(0, 4); if (lines.length < 2) throw new Error('Too short'); return [clean(out.topic, 40) || 'nothing much', ...lines];
}
