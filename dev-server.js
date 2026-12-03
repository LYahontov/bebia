// Локальная проверка без Vercel CLI: node dev-server.js → http://localhost:3000
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.PORT || 3000);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname.startsWith('/api/')) {
    const name = url.pathname.slice(5).replace(/[^a-z-]/g, '');
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString();
    const ct = req.headers['content-type'] || '';
    req.body = !raw ? {} : ct.includes('json') ? JSON.parse(raw) : Object.fromEntries(new URLSearchParams(raw));
    req.query = Object.fromEntries(url.searchParams);
    try {
      const mod = await import(`./api/${name}.js`);
      return mod.default(req, res);
    } catch (e) {
      res.statusCode = 404; return res.end('no such api');
    }
  }
  const file = path.join('public', url.pathname === '/' ? 'index.html' : url.pathname);
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; return res.end('not found'); }
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  });
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
