#!/usr/bin/env node
/* serve.js - a tiny local web server, so the game (and Piper voices) run from this folder with no internet.
   Browsers will not load voice files from a double-clicked index.html (file://), so start this first:
       node serve.js --open        then the game opens at http://localhost:8080
       node serve.js --port 3000
   Needs Node only; nothing to install. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { exec } = require('child_process');
const root = __dirname, args = process.argv.slice(2);
const pi = args.indexOf('--port'), port = pi >= 0 ? +args[pi + 1] || 8080 : 8080;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm', '.data': 'application/octet-stream', '.onnx': 'application/octet-stream', '.md': 'text/plain; charset=utf-8' };

http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); return res.end(); }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(root, p));
  if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403); return res.end('Forbidden'); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    const head = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
    if (m) {
      let s = m[1] ? +m[1] : 0, e = m[2] ? +m[2] : st.size - 1;
      if (!m[1] && m[2]) { s = Math.max(0, st.size - +m[2]); e = st.size - 1; }
      e = Math.min(e, st.size - 1);
      if (s > e) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); return res.end(); }
      res.writeHead(206, Object.assign(head, { 'Content-Range': 'bytes ' + s + '-' + e + '/' + st.size, 'Content-Length': e - s + 1 }));
      return fs.createReadStream(file, { start: s, end: e }).pipe(res);
    }
    res.writeHead(200, Object.assign(head, { 'Content-Length': st.size }));
    fs.createReadStream(file).pipe(res);
  });
}).listen(port, '127.0.0.1', () => {
  const url = 'http://localhost:' + port + '/';
  console.log('The Detective is running at ' + url + '  (press Ctrl+C to stop)');
  if (args.includes('--open')) exec((process.platform === 'win32' ? 'start ""' : process.platform === 'darwin' ? 'open' : 'xdg-open') + ' ' + url);
}).on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? 'Port ' + port + ' is busy. Try: node serve.js --port 8081' : e.message); process.exit(1); });
