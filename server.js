// POST /scan {"text": "..."} for agents that want the guard out of process.
import http from 'node:http';
import fs from 'node:fs';
import { loadModel, analyze } from './engine.js';

const model = loadModel(JSON.parse(fs.readFileSync(new URL('./weights.json', import.meta.url), 'utf8')));
const PORT = process.env.PORT || 8787;

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') { res.writeHead(204).end(); return; }
  if (req.method === 'GET' && req.url === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"ok":true}'); return; }
  if (req.method !== 'POST' || req.url !== '/scan') { res.writeHead(404).end('not found'); return; }
  let body = '';
  req.on('data', (c) => { body += c; if (body.length > 2e6) req.destroy(); });
  req.on('end', () => {
    try {
      const { text = '' } = JSON.parse(body || '{}');
      const r = analyze(model, text);
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ verdict: r.verdict, score: r.p, rules: [...new Set(r.rules.map((x) => x.id))], recovered: r.viewScores.map((v) => ({ view: v.name, score: v.p })) }));
    } catch (e) {
      res.writeHead(400, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: String(e.message) }));
    }
  });
});
server.listen(PORT, () => console.log(`firebreak listening on http://localhost:${PORT}`));
