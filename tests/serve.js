// serve.js
// A tiny local web server for the tests, with no extra packages.
// It serves this repo under /ga4-ecommerce-tracking-demo/, the same path as GitHub Pages,
// so the shop's relative links behave exactly as they do on the live site.

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PREFIX = '/ga4-ecommerce-tracking-demo/';
const PORT = Number(process.env.PORT || 4173);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.md': 'text/plain; charset=utf-8'
};

http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (!pathname.startsWith(PREFIX)) {
    res.writeHead(404);
    return res.end('Not found');
  }
  let relative = decodeURIComponent(pathname.slice(PREFIX.length));
  if (relative === '' || relative.endsWith('/')) relative += 'index.html';
  const file = path.resolve(ROOT, relative);
  // Never serve anything outside the repo folder.
  if (!file.startsWith(ROOT + path.sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.readFile(file, (error, data) => {
    if (error) {
      res.writeHead(404);
      return res.end('Not found');
    }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(data);
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Serving ${ROOT} at http://127.0.0.1:${PORT}${PREFIX}`);
});
