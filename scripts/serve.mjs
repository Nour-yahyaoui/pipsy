// Tiny static file server for the built landing page (no dependencies).
// Binds 0.0.0.0 and serves only same-origin relative assets, so it works
// behind the preview proxy and on any static host alike.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(join(dirname(fileURLToPath(import.meta.url)), '..'), 'site', 'dist');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';

    const target = normalize(join(root, pathname));
    if (target !== root && !target.startsWith(root + sep)) {
      response.writeHead(403).end('Forbidden');
      return;
    }

    let body;
    try {
      const info = await stat(target);
      body = await readFile(info.isDirectory() ? join(target, 'index.html') : target);
    } catch {
      const fallback = await readFile(join(root, 'index.html'), 'utf8');
      response.writeHead(200, { 'Content-Type': MIME['.html'] }).end(fallback);
      return;
    }

    response.writeHead(200, {
      'Content-Type': MIME[extname(target).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    response.end(body);
  } catch (error) {
    response.writeHead(500).end(`Server error: ${error.message}`);
  }
});

server.listen(port, host, () => {
  console.log(`Pipsy landing page on http://${host}:${port} (serving site/dist)`);
});
