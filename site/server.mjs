// Локальный запуск сайта: npm start → http://localhost:4666. Перевод идёт в браузере, сервер только раздаёт файлы.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { renderPage } from '../tools/render-page.mjs';
import { renderDictionary } from '../tools/render-dictionary.mjs';

const root = path.join(import.meta.dirname, '..'), port = +process.env.PORT || 4666;
const TYPE = { html: 'text/html', css: 'text/css', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png' };
const file = url => (/^\/(style\.css|icon\.svg|preview\.png|app\.mjs|scene\.mjs|stats\.mjs|dictionary\.mjs|text\.mjs)$/.test(url) ? 'site' + url : /^\/(src\/[a-z]+\.mjs|data\/(dictionary|ru-morph|ru-guess|auto)\.json)$/.test(url) ? url.slice(1) : null);

http.createServer((req, res) => {
  const send = (code, type, body) => { res.writeHead(code, { 'content-type': type + (type === 'image/png' ? '' : '; charset=utf-8'), 'cache-control': 'no-store' }); res.end(body); };
  if (!['localhost', '127.0.0.1'].includes((req.headers.host || '').replace(/:\d+$/, ''))) return send(403, 'text/plain', 'available from this computer only');
  const page = { '/': 'en', '/ru/': 'ru' }[req.url.split('?')[0]];
  if (req.method === 'GET' && page) return send(200, TYPE.html, renderPage(fs.readFileSync(path.join(root, 'site/index.html'), 'utf8'), page));
  const words = { '/dictionary/': 'en', '/ru/dictionary/': 'ru' }[req.url.split('?')[0]];
  if (req.method === 'GET' && words) return send(200, TYPE.html, renderDictionary(words));
  const f = req.method === 'GET' && file(req.url.split('?')[0]), full = f && path.join(root, f);
  if (f && fs.existsSync(full)) return send(200, TYPE[f.split('.').pop()], fs.readFileSync(full));
  if (f === 'data/auto.json') return send(200, TYPE.json, '[]');
  send(404, 'text/plain', 'not found');
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy: the translator may already be running at http://localhost:${port}. To use another port, set PORT.` : e); process.exit(1); })
  .listen(port, '127.0.0.1', () => console.log(`Cthuvian translator: http://localhost:${port}`));
