// Local-only reference server. It exposes only the unchanged vanilla page/assets.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.ttf': 'font/ttf' };
http.createServer((req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\//, '') || 'index.html';
  if (name.includes('..') || !/^(index\.html|main\.js|style\.css|images\/[^/]+|fonts\/.+)$/.test(name)) {
    res.writeHead(404).end();
    return;
  }
  const file = path.resolve(name);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(4320, '127.0.0.1');
