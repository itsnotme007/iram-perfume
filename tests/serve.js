// Minimal static file server for local testing (no dependencies).
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const GZIP_OK = new Set(['.html', '.css', '.js', '.mjs', '.json', '.xml', '.txt', '.md', '.webmanifest']);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
};

function start(port) {
  const server = http.createServer((req, res) => {
    let urlPath;
    try {
      urlPath = decodeURIComponent(req.url.split('?')[0]);
    } catch (e) {
      res.writeHead(400); res.end('Bad request'); return;
    }
    if (urlPath.endsWith('/')) urlPath += 'index.html';
    const filePath = path.normalize(path.join(ROOT, urlPath));
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403); res.end('Forbidden'); return;
    }
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<!DOCTYPE html><h1>404</h1>');
        return;
      }
      const type = TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
      const ext = path.extname(filePath).toLowerCase();
      const base = { 'Content-Type': type, 'Cache-Control': 'no-cache' };
      // mirror GitHub Pages: gzip text assets so Lighthouse numbers match production
      if (GZIP_OK.has(ext) && data.length > 1024 && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))) {
        zlib.gzip(data, (gzErr, z) => {
          if (gzErr) { res.writeHead(200, base); res.end(data); return; }
          res.writeHead(200, Object.assign({}, base, { 'Content-Encoding': 'gzip', 'Vary': 'Accept-Encoding' }));
          res.end(z);
        });
        return;
      }
      res.writeHead(200, base);
      res.end(data);
    });
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

if (require.main === module) {
  // Must match playwright.config.js webServer.url (4173). This file was moved to
  // 4175 then 4176 on a feature branch, which left Playwright polling 4173 and
  // every `npm test` run failing to start the server.
  const port = Number(process.env.PORT) || 4173;
  start(port).then(() => console.log('Serving ' + ROOT + ' at http://127.0.0.1:' + port + '/'));
}

module.exports = { start };
