// One tiny client for every brain. The game never waits on it: anything slow or broken falls back to script.js.
import { CAST, NAMES } from './models.js';
import { KINDS, scriptedTicket, scriptedReply, scriptedOrder } from './script.js';

export const PROVIDERS = {
  claude:     { label: 'Claude', test: k => k.startsWith('sk-ant-'), model: 'claude-haiku-5-5' },
  openrouter: { label: 'OpenRouter', test: k => k.startsWith('sk-or-'), model: 'openrouter/auto', url: 'https://openrouter.ai/api/v1/chat/completions' },
  gemini:     { label: 'Gemini', test: k => /^(AIza|AQ\.)/.test(k), model: 'gemini-flash-lite-latest', spare: ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'] },
  ollama:     { label: 'Local model', test: () => false, model: 'qwen3.5:9b', url: '/ollama/api/chat' },
};
// The key lives only in this variable. itch games can share an origin, so it is never written to storage.
export const brain = { provider: null, key: '', model: '', calls: 0, fails: 0, rest: 0, lastError: '' };
export const detect = key => Object.keys(PROVIDERS).find(p => PROVIDERS[p].test(key.trim())) || null;
export function connect(provider, key = '', model = '') { Object.assign(brain, { provider, key: key.trim(), model: model.trim() || PROVIDERS[provider]?.model || '', calls: 0, fails: 0, rest: 0, lastError: '' }); pool.length = 0; }
export const online = () => !!brain.provider && Date.now() > brain.rest; // rests 30s after three failures in a row

export async function ask(system, user, schema, { max = 400, timeout = 12000 } = {}) {
  if (!online()) throw new Error('offline');
  const P = PROVIDERS[brain.provider]; let url = P.url, headers = { 'content-type': 'application/json' }, body;
  if (brain.provider === 'claude') {
    url = 'https://api.anthropic.com/v1/messages';
    Object.assign(headers, { 'x-api-key': brain.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' });
    body = { model: brain.model, max_tokens: max, thinking: { type: 'disabled' }, system, messages: [{ role: 'user', content: user }], output_config: { format: { type: 'json_schema', schema } } };
  } else if (brain.provider === 'gemini') {
    headers['x-goog-api-key'] = brain.key;
    body = { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { maxOutputTokens: max + 600, responseMimeType: 'application/json', responseJsonSchema: schema } };
  } else if (brain.provider === 'ollama') {
    body = { model: brain.model, stream: false, think: false, keep_alive: '30m', format: schema, options: { num_predict: max, num_ctx: 4096, temperature: 0.9 }, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] };
  } else {
    headers.authorization = 'Bearer ' + brain.key;
    body = { model: brain.model, max_tokens: max, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: system + '\nReply with only JSON matching this schema: ' + JSON.stringify(schema) }, { role: 'user', content: user }] };
  }
  try {
    const signal = AbortSignal.timeout(timeout), models = [brain.model, ...(P.spare || [])]; let r;
    for (const m of models) { // busy or retired model: move straight on to the next one
      if (brain.provider === 'gemini') url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`;
      r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (![404, 429, 500, 503].includes(r.status)) break;
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'That key was refused.' : (j.error?.message || j.error || 'HTTP ' + r.status).toString().slice(0, 140));
    const text = brain.provider === 'claude' ? (j.stop_reason === 'end_turn' ? j.content.find(b => b.type === 'text')?.text : null) : j.candidates ? j.candidates[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('') : j.message?.content ?? j.choices?.[0]?.message?.content;
    if (!text) throw new Error('Empty reply');
    const out = JSON.parse(text.replace(/^```(json)?|```$/g, '').trim());
    brain.calls++; brain.fails = 0; return out;
  } catch (e) { if (++brain.fails >= 3) { brain.rest = Date.now() + 30000; brain.fails = 0; } brain.lastError = e.name === 'TimeoutError' ? 'It took too long to answer.' : e.message; throw e; }
}

const S = (props) => ({ type: 'object', properties: props, required: Object.keys(props), additionalProperties: false });
const str = { type: 'string' };
const clean = (s, n) => typeof s === 'string' && s.trim() ? s.replace(/\s+/g, ' ').replace(/\*/g, '').trim().slice(0, n) : null;
const WORLD = 'Setting: a cosy office run by animals. Everyone let AI do their job for so long that they forgot how anything works. The player is an old goat, the last senior developer who remembers. Tone: warm, dry, silly, family friendly. Plain words a non-programmer understands. No emoji.';

export const testBrain = () => ask(WORLD, 'Greet the old goat on their first morning as Chip, their pocket AI robot. Under 12 words.', S({ say: str }), { max: 80, timeout: 30000 });

/* ---- tickets, written ahead of time in small batches ---- */
const pool = []; let filling = false;
export async function refill(names) {
  if (filling || !online() || pool.length > 5) return;
  filling = true;
  const picks = Array.from({ length: 4 }, (_, i) => ({ who: names[(Math.random() * names.length) | 0], kind: Object.keys(KINDS)[(Math.random() * 7) | 0], i }));
  try {
    const out = await ask(WORLD + ' You write very short help tickets.',
      'Write one ticket per line below, in order.\n' + picks.map(p => `${p.i + 1}. ${p.who} (${CAST[p.who].vibe}). Real cause: ${KINDS[p.kind].brief}`).join('\n') +
      '\nproblem: what the worker cries out, funny, confused, under 14 words, must not name the fix.\ndiagnosis: Chip the robot explains cause and fix, under 11 words.\nthanks: worker after it is fixed, under 8 words.',
      S({ tickets: { type: 'array', items: S({ problem: str, diagnosis: str, thanks: str }) } }), { max: 700, timeout: 40000 });
    (out.tickets || []).forEach((t, i) => { const p = picks[i], problem = clean(t.problem, 110), diagnosis = clean(t.diagnosis, 90), thanks = clean(t.thanks, 70); if (p && problem && diagnosis && thanks) pool.push({ ...scriptedTicket(p.kind), who: p.who, kind: p.kind, thanks, ...(p.kind === 'question' ? {} : { problem, diagnosis }), ai: true }); });
  } catch { /* the scripted bank carries on */ }
  filling = false;
}
export function nextTicket(who, kinds) {
  const i = pool.findIndex(t => t.who === who && kinds.includes(t.kind));
  return i >= 0 ? pool.splice(i, 1)[0] : { who, ...scriptedTicket(kinds[(Math.random() * kinds.length) | 0]) };
}

/* ---- free conversation ---- */
export async function chat(who, history) {
  try {
    const out = await ask(`${WORLD} You are ${who}: ${CAST[who].vibe}. Stay in character and answer what the goat just said in one sentence, under 20 words. Also suggest three very short things the goat could say next, under 5 words each.`,
      history.map(h => `${h.me ? 'Goat' : who}: ${h.t}`).join('\n') + `\n${who}:`, S({ say: str, replies: { type: 'array', items: str } }), { max: 180, timeout: 15000 });
    const say = clean(out.say, 170); if (!say) throw 0;
    return { say, replies: (out.replies || []).map(r => clean(r, 34)).filter(Boolean).slice(0, 3) };
  } catch { return scriptedReply(who); }
}

/* ---- Chip the agent: plain words in, a queue of real jobs out ---- */
export async function order(text, open) {
  if (!open.length) return { say: 'Nobody has a job I can do. Scan someone first!', jobs: [] };
  try {
    const out = await ask(`${WORLD} You are Chip, a small eager robot agent. Turn the goat's order into a queue of jobs. jobs is a list of worker names taken only from the open jobs, most urgent first, at most 2. If the order is vague, choose the most urgent. say: a cheerful reply under 9 words.`,
      'Open jobs:\n' + open.map(t => `${t.who}: ${KINDS[t.kind].brief} (${Math.ceil(t.left)}s left)`).join('\n') + `\nOrder: ${text}`,
      S({ say: str, jobs: { type: 'array', items: { type: 'string', enum: open.map(t => t.who) } } }), { max: 120, timeout: 8000 });
    const jobs = [...new Set(out.jobs)].filter(n => open.some(t => t.who === n)).slice(0, 2);
    if (!jobs.length) throw 0;
    return { say: clean(out.say, 80) || 'On it!', jobs };
  } catch { return scriptedOrder(text, open); }
}
export { NAMES };
