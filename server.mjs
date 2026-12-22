// Dev server: static files, an /ollama proxy (so phones on your wifi can use the local model), and "Save to game" for the builder.
// node server.mjs            -> this computer only
// HOST=0.0.0.0 node server.mjs -> also reachable from your phone
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url)), PORT = +(process.env.PORT || 5173), HOST = process.env.HOST || '127.0.0.1', OLLAMA = process.env.OLLAMA || 'http://127.0.0.1:11434';
const type = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const read = async req => { let n = 0; const c = []; for await (const b of req) { if ((n += b.length) > 1e6) throw new Error('too big'); c.push(b); } return Buffer.concat(c); };
http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try {
    if (req.method === 'POST' && req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') { res.writeHead(403).end(); return; }
    if (['/ollama/api/chat', '/ollama/api/tags'].includes(path)) {
      const r = await fetch(OLLAMA + path.slice(7), req.method === 'POST' ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: await read(req) } : {});
      res.writeHead(r.status, { 'content-type': 'application/json' }).end(Buffer.from(await r.arrayBuffer())); return;
    }
    // optional: GEMINI_API_KEY=... node server.mjs  -> this computer can play with it, and the browser never sees the key
    if (path.startsWith('/gemini')) {
      const key = process.env.GEMINI_API_KEY, local = /^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress), model = path.slice(8);
      if (!key || !local) { res.writeHead(404).end(); return; } if (!model) { res.writeHead(200).end('ok'); return; } if (!/^[\w.-]+$/.test(model) || req.method !== 'POST') { res.writeHead(400).end(); return; }
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: await read(req) });
      res.writeHead(r.status, { 'content-type': 'application/json' }).end(Buffer.from(await r.arrayBuffer())); return;
    }
    if (path === '/save-office' && req.method === 'POST') {
      const L = JSON.parse(await read(req)); if (!Array.isArray(L.items)) throw new Error('bad layout');
      await writeFile(join(root, 'data/office.json'), JSON.stringify(L, null, 1)); res.writeHead(200).end('ok'); return;
    }
    const f = normalize(join(root, path === '/' ? 'index.html' : path)); if (!f.startsWith(root) || f.includes('/.')) throw new Error('no');
    const b = await readFile(f); res.writeHead(200, { 'content-type': type[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b);
  } catch { res.writeHead(path.startsWith('/ollama') ? 502 : 404).end(); }
}).listen(PORT, HOST, () => console.log(`Senior Moment: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`));
